from pathlib import Path
import cv2
import numpy as np


def preprocess_image_opencv(input_path: Path, output_path: Path, max_side: int = 1024) -> Path:
    """
    Load original image via OpenCV, normalize orientation/channels, resize if larger than max_side,
    and save to output_path without modifying the original image.
    """
    img = cv2.imread(str(input_path), cv2.IMREAD_UNCHANGED)
    if img is None:
        raise ValueError(f"Failed to read image at {input_path}")

    h, w = img.shape[:2]
    scale = min(1.0, max_side / float(max(h, w)))
    if scale < 1.0:
        new_w = max(1, int(round(w * scale)))
        new_h = max(1, int(round(h * scale)))
        img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)

    # Ensure 3 or 4 channels
    if len(img.shape) == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    # Save as PNG to preserve alpha if present and avoid lossy recompression
    cv2.imwrite(str(output_path), img)
    return output_path
