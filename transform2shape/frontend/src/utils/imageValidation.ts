const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp"];
const MAX_MB = 10;

export function validateClientImageFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return "Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP.";
  }
  if (file.type && !ALLOWED_MIMES.includes(file.type.toLowerCase())) {
    return "Unsupported MIME type. Please upload a valid JPG, PNG, or WEBP image.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    return `File exceeds ${MAX_MB} MB limit.`;
  }
  return null;
}
