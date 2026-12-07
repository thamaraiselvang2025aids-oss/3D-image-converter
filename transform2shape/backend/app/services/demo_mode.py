from pathlib import Path
import numpy as np
import trimesh

from app.config import settings


DEMO_SAMPLES = {
    "sculptural_vessel": {
        "name": "Demo Sample - Sculptural Vessel",
        "category": "Decorative Sculpture",
        "filename": "sculptural_vessel.glb",
    },
    "minimalist_stool": {
        "name": "Demo Sample - Minimalist Stool",
        "category": "Furniture",
        "filename": "minimalist_stool.glb",
    },
    "torus_knot": {
        "name": "Demo Sample - Geometric Knot",
        "category": "Abstract Object",
        "filename": "torus_knot.glb",
    },
    "mechanical_gear": {
        "name": "Demo Sample - Mechanical Ring",
        "category": "Mechanical Object",
        "filename": "mechanical_gear.glb",
    },
}


def _apply_gradient_vertex_colors(mesh: trimesh.Trimesh, color_a: list[int], color_b: list[int]) -> trimesh.Trimesh:
    z_vals = mesh.vertices[:, 1]
    z_min, z_max = float(np.min(z_vals)), float(np.max(z_vals))
    span = max(z_max - z_min, 1e-6)
    t = ((z_vals - z_min) / span)[:, None]
    c_a = np.array(color_a, dtype=np.float32)
    c_b = np.array(color_b, dtype=np.float32)
    rgb = (c_a * (1.0 - t) + c_b * t).astype(np.uint8)
    alpha = np.full((len(rgb), 1), 255, dtype=np.uint8)
    mesh.visual.vertex_colors = np.hstack([rgb, alpha])
    return mesh


def _build_demo_mesh(sample_id: str) -> trimesh.Trimesh:
    if sample_id == "minimalist_stool":
        seat = trimesh.creation.cylinder(radius=0.75, height=0.14, sections=48)
        seat.apply_translation([0, 0.55, 0])
        seat.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
        # Build Y-up stool
        seat_y = trimesh.creation.cylinder(radius=0.72, height=0.14, sections=48)
        seat_y.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
        seat_y.apply_translation([0, 0.52, 0])

        legs = []
        for angle in [0, np.pi / 2, np.pi, 3 * np.pi / 2]:
            leg = trimesh.creation.cylinder(radius=0.075, height=1.05, sections=20)
            leg.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
            r = 0.44
            leg.apply_translation([r * np.cos(angle), -0.02, r * np.sin(angle)])
            legs.append(leg)
        mesh = trimesh.util.concatenate([seat_y] + legs)
        return _apply_gradient_vertex_colors(mesh, [99, 102, 241], [34, 211, 238])

    if sample_id == "torus_knot":
        # Smooth sculpted torus with subtle wave deformation
        mesh = trimesh.creation.torus(major_radius=0.65, minor_radius=0.22, major_sections=64, minor_sections=32)
        v = mesh.vertices.copy()
        angle = np.arctan2(v[:, 1], v[:, 0])
        v[:, 2] += 0.16 * np.sin(3.0 * angle)
        mesh.vertices = v
        mesh.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 3, [1, 0.3, 0]))
        return _apply_gradient_vertex_colors(mesh, [139, 92, 246], [56, 189, 248])

    if sample_id == "mechanical_gear":
        ring = trimesh.creation.annulus(r_min=0.42, r_max=0.78, height=0.26, sections=48)
        hub = trimesh.creation.cylinder(radius=0.28, height=0.38, sections=32)
        spokes = []
        for i in range(6):
            ang = i * np.pi / 3.0
            tooth = trimesh.creation.box(extents=[0.18, 0.16, 0.24])
            tooth.apply_translation([0.84 * np.cos(ang), 0.84 * np.sin(ang), 0])
            tooth.apply_transform(trimesh.transformations.rotation_matrix(ang, [0, 0, 1]))
            spokes.append(tooth)
        mesh = trimesh.util.concatenate([ring, hub] + spokes)
        mesh.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2.5, [1, 0.2, 0]))
        return _apply_gradient_vertex_colors(mesh, [148, 163, 184], [56, 189, 248])

    # Default: sculptural_vessel (lathe-style profile)
    angles = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    heights = np.linspace(-0.8, 0.8, 28)
    vertices = []
    faces = []
    for hi, y in enumerate(heights):
        t = (y + 0.8) / 1.6
        radius = 0.28 + 0.32 * np.sin(np.pi * t) + 0.08 * np.cos(3.0 * np.pi * t)
        for a in angles:
            vertices.append([radius * np.cos(a), y, radius * np.sin(a)])
    n_a = len(angles)
    for hi in range(len(heights) - 1):
        for ai in range(n_a):
            ai_next = (ai + 1) % n_a
            v0 = hi * n_a + ai
            v1 = hi * n_a + ai_next
            v2 = (hi + 1) * n_a + ai
            v3 = (hi + 1) * n_a + ai_next
            faces.append([v0, v2, v1])
            faces.append([v1, v2, v3])
    mesh = trimesh.Trimesh(vertices=np.array(vertices), faces=np.array(faces), process=True)
    return _apply_gradient_vertex_colors(mesh, [124, 58, 237], [34, 211, 238])


def get_or_create_demo_model(sample_id: str | None = None) -> tuple[Path, str]:
    """
    Generate or load a clearly labelled Demo Mode sample GLB.
    Never used as a fake AI reconstruction result.
    """
    key = sample_id if sample_id in DEMO_SAMPLES else "sculptural_vessel"
    meta = DEMO_SAMPLES[key]
    target_path = settings.DEMO_MODELS_DIR / meta["filename"]

    if not target_path.exists():
        mesh = _build_demo_mesh(key)
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(mesh.export(file_type="glb"))

    return target_path, meta["name"]
