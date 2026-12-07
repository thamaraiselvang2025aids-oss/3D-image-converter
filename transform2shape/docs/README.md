# Transform2Shape Technical Documentation

## Known Limitations & MVP Mitigations

1. **Hidden Geometry**: Single-image 3D reconstruction cannot observe occluded back sides; TripoSR estimates unseen geometry. The UI provides capture guidance and keeps the job architecture ready for future multi-view reconstruction.
2. **Image Quality**: Blurry, dark, or low-resolution inputs degrade reconstruction. `image_validation.py` uses OpenCV to check dimensions, mean luminance, and Laplacian blur variance, returning actionable warnings.
3. **Background Interference**: Cluttered backgrounds confuse reconstruction. Users can toggle `rembg` background removal and inspect a before/after preview without altering their original upload.
4. **Physical Dimensions**: Single-image reconstruction cannot infer real-world scale without a reference object. Transform2Shape normalizes meshes and reports `normalized` bounding box dimensions.
5. **3D Print Readiness**: Generated meshes are checked for watertightness and face winding via Trimesh and never falsely guaranteed as print-ready.
6. **Materials & Export**: GLB is the preferred export format because it preserves vertex colors/materials. STL is geometry-only.
