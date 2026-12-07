# Transform2Shape

**From Pixels to Possibilities.**

Transform2Shape is an AI-powered image-to-3D model generation platform MVP. It combines a commercial-grade React + Three.js product landing page, an interactive 3D Studio workspace, SQLite generation history, and a FastAPI backend integrating **TripoSR**, **OpenCV**, **rembg**, and **Trimesh**.

---

## Architecture Overview

- **`frontend/`**: React 18, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Framer Motion, Lucide React
- **`backend/`**: Python, FastAPI, Pydantic v2, SQLAlchemy (SQLite), OpenCV, rembg, Trimesh, PyTorch, TripoSR service isolation
- **`docs/`**: Technical notes, TripoSR setup, and limitations documentation

### Core Workflow

```
UPLOAD IMAGE → PREPROCESS IMAGE (OpenCV + optional rembg) → AI RECONSTRUCTION (TripoSR) → MESH VALIDATION (Trimesh) → INTERACTIVE 3D PREVIEW → EXPORT (GLB / OBJ / STL)
```

Background removal uses the `u2net` model through `rembg` and saves the foreground as a transparent RGBA PNG. It requires both `rembg` and `onnxruntime` from `backend/requirements.txt`; when enabled, missing dependencies or inference failures are reported rather than silently passing the unsegmented image to TripoSR.

---

## Quick Start

### 1. Backend Setup

```powershell
cd transform2shape/backend
py -3.10 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

For NVIDIA GPU inference, install a PyTorch build that matches your CUDA runtime. For example, on the Python 3.10 / CUDA 12.1 setup:

```powershell
python -m pip install --upgrade --force-reinstall torch==2.4.1 --index-url https://download.pytorch.org/whl/cu121
```

Install the TripoSR runtime dependencies and clone its official source:

```powershell
python -m pip install -r requirements-triposr.txt
git clone https://github.com/VAST-AI-Research/TripoSR.git third_party\TripoSR
```

The API uses the official TripoSR source and downloads `stabilityai/TripoSR` weights from Hugging Face on first inference. It uses `torchmcubes` when installed; otherwise, mesh extraction uses the scikit-image CPU fallback. The fallback avoids requiring a local C++/CUDA extension toolchain, but is slower.

Copy the development environment file and verify `DEVICE=cuda`:

```powershell
copy .env.example .env
```

Build the frontend before starting the API so FastAPI can serve both on one localhost origin; see Frontend Setup below.

### 2. Frontend Setup

```powershell
cd transform2shape/frontend
copy .env.example .env
npm install
npm run build
```

The backend serves the built frontend and API on one origin. Start it after building the frontend:

```powershell
cd ..\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. The Vite development server (`npm run dev`) remains available at `http://127.0.0.1:5173`; its `/api` and `/docs` requests are proxied to the backend.

---

## TripoSR AI Model Setup (Real AI Reconstruction)

TripoSR (`stabilityai/TripoSR`) is integrated in `backend/app/services/triposr_service.py`.

The Studio uses real TripoSR inference by default; Demo Mode is an explicit opt-in and is never enabled automatically. To enable real AI inference:

1. Follow the backend setup above, including the CUDA-enabled PyTorch install and official source checkout.
2. Leave `DEVICE=cuda` in `backend/.env`; the capabilities endpoint reports whether this PyTorch environment can use the GPU.
3. On first inference, TripoSR downloads model weights from Hugging Face. Ensure network access or pre-cache the weights.
4. The default resolution is approximately 6 GB VRAM per the upstream TripoSR documentation. On a 6 GB card, choose **Draft** and close other GPU-heavy applications if memory is tight.
5. **Licensing**: Review the official TripoSR code and model-weight terms before commercial deployment.

### Reconstruction Quality vs. Accuracy

The Studio reports mesh-integrity checks (finite vertices, non-empty surface, watertightness, and face winding). These are not a 3D accuracy score. A true accuracy metric requires paired input images and ground-truth 3D meshes; a single image cannot verify occluded surfaces or physical scale.

### GPU & CPU Configuration

Set `DEVICE` in `backend/.env`:
- `DEVICE=cuda` (recommended): Uses NVIDIA CUDA GPU when available (6+ GB VRAM recommended for `standard`/`high` presets).
- `DEVICE=cpu`: Automatically used as a fallback if CUDA is unavailable, with a clear performance warning in `/api/capabilities` and the Studio UI.

---

## Demo Mode (Testing Without TripoSR Weights)

If TripoSR source/weights are not installed or your machine lacks sufficient VRAM, Transform2Shape provides a clearly labelled **Demo Mode** (`DEMO_MODE_FALLBACK=true` in `backend/.env`).

- Demo Mode generates real, procedural `.glb` meshes via Trimesh (`sculptural_vessel`, `minimalist_stool`, `torus_knot`, `mechanical_gear`) and runs them through the exact same mesh validation, SQLite persistence, Three.js viewer, and GLB/OBJ/STL export pipeline.
- Demo assets are always clearly badged as **`DEMO SAMPLE · NOT AI-GENERATED`** and are never presented as AI reconstruction results.

---

## Running Tests

Backend tests (`pytest`):

```powershell
cd transform2shape/backend
python -m pytest -v
```

Frontend production build & typecheck:

```powershell
cd transform2shape/frontend
npm run build
```
