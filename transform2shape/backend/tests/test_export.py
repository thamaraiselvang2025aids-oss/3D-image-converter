import asyncio
import httpx
from app.core.job_manager import run_generation_job
from app.db.database import init_db
from app.main import app


def test_demo_generation_export_and_delete():
    async def _run():
        init_db()
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            gen_res = await client.post(
                "/api/generate",
                json={
                    "demo_mode": True,
                    "demo_sample_id": "sculptural_vessel",
                    "quality_preset": "standard",
                    "remove_background": False,
                },
            )
            assert gen_res.status_code == 200
            job_id = gen_res.json()["job_id"]

            run_generation_job(job_id)

            status_res = await client.get(f"/api/status/{job_id}")
            assert status_res.status_code == 200
            status_data = status_res.json()
            assert status_data["status"] == "COMPLETED"
            model_id = status_data["model_id"]
            assert model_id is not None

            meta_res = await client.get(f"/api/models/{model_id}")
            assert meta_res.status_code == 200
            meta = meta_res.json()
            assert meta["is_demo"] is True
            assert meta["polygon_count"] > 0
            assert meta["vertex_count"] > 0

            for fmt in ("glb", "obj", "stl"):
                exp_res = await client.get(f"/api/export/{model_id}/{fmt}")
                assert exp_res.status_code == 200
                assert len(exp_res.content) > 0

            bad_exp = await client.get(f"/api/export/{model_id}/fbx")
            assert bad_exp.status_code == 422

            del_res = await client.delete(f"/api/models/{model_id}")
            assert del_res.status_code == 200
            assert del_res.json()["deleted"] is True

    asyncio.run(_run())
