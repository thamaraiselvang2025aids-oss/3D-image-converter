# Transform2Shape

**From Pixels to Possibilities.**

Transform2Shape is an AI-powered image-to-3D model generation platform. It combines a React + Three.js product landing page, an interactive 3D Studio workspace, SQLite generation history, and a FastAPI backend integrating **U²-Net (`rembg`)**, **TripoSR**, **Stable Fast 3D (SF3D)**, **OpenCV**, and **Trimesh**.

---

## Architecture Overview

- **`frontend/`**: React 18, TypeScript, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Framer Motion, Lucide React
- **`backend/`**: Python, FastAPI, Pydantic v2, SQLAlchemy (SQLite), OpenCV, rembg (`u2net`), Trimesh, PyTorch, TripoSR & Stable Fast 3D (SF3D) service isolation
- **`docs/`**: Technical notes, TripoSR setup, and limitations documentation

### System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React + TypeScript + Three.js)"]
        UI["Landing / Studio / Creations Pages"]
        Viewer["ModelViewer (React Three Fiber + Drei)"]
        Poll["useJobPolling & API Client"]
    end

    subgraph API["FastAPI Backend (Single-Origin Server)"]
        Routes["API Routes: /api/upload, /api/generate, /api/status, /api/models, /api/export, /api/capabilities"]
        JM["Background Job Manager (job_manager.py)"]
        Val["Image Validation (image_validation.py)"]
        Pre["OpenCV Preprocess + U2-Net rembg"]
        Sel{"select_reconstruction_backend()"}
        Tripo["TripoSRService (CUDA / CPU + marching cubes)"]
        SF3D["SF3DService (bfloat16 CUDA + UV texture baker)"]
        Mesh["Mesh Validation & Normalization (Trimesh)"]
        Exp["Export Service (GLB / OBJ / STL)"]
    end

    subgraph Data["Persistence & Local Storage"]
        DB[("SQLite (transform2shape.db)")]
        Store["storage/uploads & storage/outputs"]
    end

    UI --> Poll --> Routes
    Routes --> Val --> Store
    Routes --> JM
    JM --> Pre --> Sel
    Sel -->|"auto fallback / triposr"| Tripo
    Sel -->|"sf3d available"| SF3D
    Tripo --> Mesh
    SF3D --> Mesh
    Mesh --> Store
    Mesh --> DB
    Routes --> Exp --> Viewer
```

### End-to-End Reconstruction Pipeline

```mermaid
flowchart LR
    A["1. Upload Image (/api/upload)"] --> B["2. OpenCV Preprocess"]
    B --> C["3. U2-Net Background Removal (rembg)"]
    C --> D["4. 3D Reconstruction (SF3D or TripoSR)"]
    D --> E["5. Mesh Validation & Normalization (Trimesh)"]
    E --> F["6. SQLite Persistence & 3D Preview"]
    F --> G["7. Export (/api/export: GLB / OBJ / STL)"]
```

1. **Upload & Validation (`/api/upload`):** Validates image format, size (`MAX_UPLOAD_MB`), and dimensions, then stores the original file in `backend/storage/uploads/` and records an `UploadedImage` row in SQLite.
2. **Job Queueing (`/api/generate`):** Creates a `GenerationJob` (`QUEUED`) and dispatches `run_generation_job` asynchronously while the frontend polls `/api/status/{job_id}`.
3. **Preprocessing (`PREPROCESSING`):** `opencv_preprocess.py` normalizes the image; if background removal is enabled, `background_removal.py` runs `rembg` (`u2net`) to produce a transparent RGBA PNG.
4. **AI 3D Reconstruction (`GENERATING`):** `select_reconstruction_backend()` routes to `SF3DService` (`stabilityai/stable-fast-3d`) when available or `TripoSRService` (`stabilityai/TripoSR` with `draft` / `standard` / `high` presets) to produce a raw `.glb` mesh.
5. **Post-processing & Validation (`POSTPROCESSING`):** `mesh_stats.py` loads the mesh in `Trimesh`, normalizes geometry, checks finite vertices, non-empty surface, watertightness, and face winding, and saves `model.glb` in `backend/storage/outputs/{model_id}/`.
6. **Preview & Export (`/api/models/{id}`, `/api/export/{id}/{format}`):** The Three.js `ModelViewer` renders the normalized `.glb`, and `export_service.py` serves on-demand downloads in **GLB**, **OBJ**, or **STL**.

---

## ML Models & AI Stack

Transform2Shape uses a modular multi-model pipeline where every stage is isolated, hardware-aware, and reported live via `GET /api/capabilities`:

| Stage | Model / Engine | Role | Highlights |
| :--- | :--- | :--- | :--- |
| **1. Background Removal** | **U²-Net** (`rembg` + `onnxruntime`) | Foreground segmentation | EXIF-aware RGBA cutout generation; reuses a thread-safe ONNX session and fails explicitly rather than passing unsegmented backgrounds when enabled. |
| **2. 3D Reconstruction (Active)** | **TripoSR** (`stabilityai/TripoSR`) | Single-image → 3D mesh | Runs on NVIDIA CUDA (with automatic CPU fallback) and supports `draft` (128), `standard` (256), and `high` (320) marching-cubes presets, plus a `scikit-image` fallback when `torchmcubes` is absent. |
| **3. 3D Reconstruction (Textured Upgrade)** | **Stable Fast 3D** (`stabilityai/stable-fast-3d`) | Single-image → UV-textured GLB | Integrated in `backend/app/services/sf3d_service.py` with `bfloat16` CUDA autocast, 1024px texture baking, and `uv_unwrapper`. Automatically selected when `RECONSTRUCTION_BACKEND=auto` and native extensions are installed; otherwise falls back to TripoSR. |
| **4. Geometry & Export** | **OpenCV + Trimesh** | Preprocessing, validation & export | Image normalization, mesh integrity checks (finite vertices, non-empty surface, watertightness, face winding), and export to **GLB**, **OBJ**, and **STL**. |

### Backend Selection (`RECONSTRUCTION_BACKEND`)

Configure `RECONSTRUCTION_BACKEND` in `backend/.env` or `backend/app/config.py`:
- **`auto`** *(default)*: Uses **Stable Fast 3D (SF3D)** if its native extensions (`texture_baker`, `uv_unwrapper`) and dependencies are installed; otherwise routes jobs to **TripoSR**.
- **`triposr`**: Forces **TripoSR**.
- **`sf3d`**: Forces **Stable Fast 3D** (and reports exact missing dependencies if unavailable).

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

Install the TripoSR runtime dependencies (official `TripoSR` and `SF3D` sources are already included under `backend/third_party/`):

```powershell
python -m pip install -r requirements-triposr.txt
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
