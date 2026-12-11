import asyncio
import io
import uuid
from pathlib import Path

import httpx
import pytest
import trimesh
from PIL import Image

from app.core import job_manager
from app.core.job_manager import run_generation_job
from app.db.database import init_db
from app.main import app


def _make_png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (128, 128), (150, 140, 180)).save(buf, format="PNG")
    return buf.getvalue()


def test_email_auth_and_per_user_session_isolation(monkeypatch: pytest.MonkeyPatch):
    def fake_reconstruct(
        *,
        processed_image_path: Path,
        raw_output_path: Path,
        quality_preset: str = "standard",
    ) -> Path:
        raw_output_path.parent.mkdir(parents=True, exist_ok=True)
        mesh = trimesh.creation.box(extents=[1.0, 1.0, 1.0])
        raw_output_path.write_bytes(mesh.export(file_type="glb"))
        return raw_output_path

    monkeypatch.setattr(job_manager, "select_reconstruction_backend", lambda: "triposr")
    monkeypatch.setattr(job_manager.triposr_service, "reconstruct", fake_reconstruct)

    suffix = uuid.uuid4().hex[:8]
    email_a = f"user1_{suffix}@gmail.com"
    email_b = f"user2_{suffix}@gmail.com"
    png_bytes = _make_png()

    async def _run():
        init_db()
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            # 1. Invalid email rejected
            bad_reg = await client.post(
                "/api/auth/register",
                json={"name": "Bad", "email": "not-an-email", "password": "password123"},
            )
            assert bad_reg.status_code == 422

            # 2. User A registers with any valid email
            reg_a = await client.post(
                "/api/auth/register",
                json={"name": "User One", "email": email_a, "password": "password123"},
            )
            assert reg_a.status_code == 200
            data_a = reg_a.json()
            assert data_a["user"]["email"] == email_a
            token_a = data_a["token"]
            assert token_a

            # 3. User A uploads and generates a model
            up_a = await client.post(
                "/api/upload",
                headers={"Authorization": f"Bearer {token_a}"},
                files={"file": ("user_a_item.png", png_bytes, "image/png")},
            )
            assert up_a.status_code == 200
            img_a = up_a.json()["image_id"]

            gen_a = await client.post(
                "/api/generate",
                headers={"Authorization": f"Bearer {token_a}"},
                json={
                    "image_id": img_a,
                    "demo_mode": False,
                    "quality_preset": "standard",
                    "remove_background": False,
                },
            )
            assert gen_a.status_code == 200
            job_a = gen_a.json()["job_id"]
            run_generation_job(job_a)

            status_a = await client.get(
                f"/api/status/{job_a}",
                headers={"Authorization": f"Bearer {token_a}"},
            )
            assert status_a.status_code == 200
            model_a = status_a.json()["model_id"]
            assert model_a is not None

            hist_a = await client.get(
                "/api/models/history",
                headers={"Authorization": f"Bearer {token_a}"},
            )
            assert hist_a.status_code == 200
            assert [item["id"] for item in hist_a.json()["items"]] == [model_a]

            # 4. User A logs out -> old token invalidated
            out_a = await client.post(
                "/api/auth/logout",
                headers={"Authorization": f"Bearer {token_a}"},
            )
            assert out_a.status_code == 200
            assert out_a.json()["logged_out"] is True

            me_after_logout = await client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {token_a}"},
            )
            assert me_after_logout.status_code == 401

            anon_hist = await client.get("/api/models/history")
            assert anon_hist.status_code == 200
            assert anon_hist.json()["items"] == []

            # 5. User B registers and must not see User A's data
            reg_b = await client.post(
                "/api/auth/register",
                json={"name": "User Two", "email": email_b, "password": "password456"},
            )
            assert reg_b.status_code == 200
            data_b = reg_b.json()
            assert data_b["user"]["email"] == email_b
            token_b = data_b["token"]
            assert token_b != token_a

            hist_b = await client.get(
                "/api/models/history",
                headers={"Authorization": f"Bearer {token_b}"},
            )
            assert hist_b.status_code == 200
            assert hist_b.json()["items"] == []

            forbidden_meta = await client.get(
                f"/api/models/{model_a}",
                headers={"Authorization": f"Bearer {token_b}"},
            )
            assert forbidden_meta.status_code == 404

            forbidden_export = await client.get(
                f"/api/export/{model_a}/glb",
                headers={"Authorization": f"Bearer {token_b}"},
            )
            assert forbidden_export.status_code == 404

            # 6. User A logs in again and retrieves their previous data
            login_a = await client.post(
                "/api/auth/login",
                json={"email": email_a, "password": "password123"},
            )
            assert login_a.status_code == 200
            token_a2 = login_a.json()["token"]
            assert login_a.json()["user"]["email"] == email_a

            hist_a2 = await client.get(
                "/api/models/history",
                headers={"Authorization": f"Bearer {token_a2}"},
            )
            assert hist_a2.status_code == 200
            assert [item["id"] for item in hist_a2.json()["items"]] == [model_a]

            # Cleanup created model
            del_a = await client.delete(
                f"/api/models/{model_a}",
                headers={"Authorization": f"Bearer {token_a2}"},
            )
            assert del_a.status_code == 200

    asyncio.run(_run())
