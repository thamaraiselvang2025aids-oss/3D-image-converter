import uuid
from pathlib import Path
from typing import Tuple
import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

from app.config import settings
from app.core.errors import ValidationError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MIN_DIMENSION = 64
MAX_DIMENSION = 8192


def validate_upload_file(filename: str, content_type: str | None, file_bytes: bytes) -> Tuple[str, str, int, int, list[str]]:
    """
    Validate uploaded image extension, MIME type, file size, readability, and quality.
    Returns (image_id, safe_extension, width, height, warnings).
    """
    if not filename:
        raise ValidationError("No filename provided.")

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            f"Unsupported file extension '{ext}'. Allowed formats: JPG, JPEG, PNG, WEBP."
        )

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise ValidationError(
            f"Unsupported MIME type '{content_type}'. Allowed types: image/jpeg, image/png, image/webp."
        )

    file_size = len(file_bytes)
    if file_size == 0:
        raise ValidationError("Uploaded file is empty.")

    if file_size > settings.max_upload_bytes:
        raise ValidationError(
            f"File size ({file_size / (1024 * 1024):.2f} MB) exceeds the {settings.MAX_UPLOAD_MB} MB limit."
        )

    # Decode with OpenCV to verify image readability and check quality
    np_arr = np.frombuffer(file_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_UNCHANGED)
    if img is None:
        raise ValidationError("Could not decode image. The file may be corrupted or not a valid image.")

    height, width = img.shape[:2]
    if width < MIN_DIMENSION or height < MIN_DIMENSION:
        raise ValidationError(
            f"Image dimensions ({width}x{height}) are too small. Minimum required is {MIN_DIMENSION}x{MIN_DIMENSION}px."
        )
    if width > MAX_DIMENSION or height > MAX_DIMENSION:
        raise ValidationError(
            f"Image dimensions ({width}x{height}) exceed maximum allowed ({MAX_DIMENSION}x{MAX_DIMENSION}px)."
        )

    # Verify with Pillow as well
    try:
        from io import BytesIO
        with Image.open(BytesIO(file_bytes)) as pil_img:
            pil_img.verify()
    except (UnidentifiedImageError, Exception) as exc:
        raise ValidationError(f"Invalid image data: {exc}")

    warnings: list[str] = []

    if width < 256 or height < 256:
        warnings.append(
            f"Low resolution ({width}x{height}px). Images at least 512x512px generally produce better 3D geometry."
        )

    # Convert to grayscale for brightness & blur heuristics
    if len(img.shape) == 3 and img.shape[2] == 4:
        bgr = cv2.cvtColor(img, cv2.COLOR_BGRA2BGR)
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    elif len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    else:
        gray = img

    mean_brightness = float(np.mean(gray))
    if mean_brightness < 35.0:
        warnings.append(
            "Image appears very dark. Low lighting can obscure object contours and reduce reconstruction quality."
        )
    elif mean_brightness > 235.0:
        warnings.append(
            "Image appears overexposed. Highlights may hide surface details."
        )

    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    if laplacian_var < 60.0:
        warnings.append(
            "Image appears blurry or low-contrast. Sharp, well-focused images improve 3D reconstruction."
        )

    image_id = uuid.uuid4().hex
    return image_id, ext, width, height, warnings
