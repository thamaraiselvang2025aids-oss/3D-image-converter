import asyncio
from io import BytesIO
import httpx
from PIL import Image
from app.db.database import init_db
from app.main import app


def _make_png_bytes(width: int = 256, height: int = 256, color=(140, 160, 200)) -> bytes:
    img = Image.new("RGB", (width, height), color=color)
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_reject_invalid_extension():
    async def _run():
        init_db()
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            res = await client.post(
                "/api/upload",
                files={"file": ("malware.exe", b"not an image", "application/octet-stream")},
            )
            assert res.status_code == 422
            assert res.json()["error"] == "VALIDATION_ERROR"

    asyncio.run(_run())


def test_reject_tiny_image():
    async def _run():
        init_db()
        tiny_bytes = _make_png_bytes(32, 32)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            res = await client.post(
                "/api/upload",
                files={"file": ("tiny.png", tiny_bytes, "image/png")},
            )
            assert res.status_code == 422

    asyncio.run(_run())


def test_accept_valid_image_with_warnings():
    async def _run():
        init_db()
        dark_bytes = _make_png_bytes(128, 128, color=(5, 5, 5))
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            res = await client.post(
                "/api/upload",
                files={"file": ("dark.png", dark_bytes, "image/png")},
            )
            assert res.status_code == 200
            data = res.json()
            assert data["width"] == 128
            assert data["height"] == 128
            assert len(data["warnings"]) >= 1

    asyncio.run(_run())
