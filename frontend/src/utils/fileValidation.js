// Keep frontend limits aligned with the FastAPI backend (5 MB, JPEG/PNG/WebP).
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];

/**
 * Validate an image File for type and size before previewing or uploading.
 * Returns { ok: true } or { ok: false, error: string }.
 */
export function validateImageFile(file) {
  if (!file) {
    return { ok: false, error: "No file was provided." };
  }

  const lowerName = (file.name || "").toLowerCase();
  const hasValidMime = ALLOWED_MIME_TYPES.includes(file.type);
  const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) =>
    lowerName.endsWith(ext)
  );

  // Check both MIME type and filename extension in case the OS omits file.type.
  if (!hasValidMime && !hasValidExtension) {
    return {
      ok: false,
      error: `Unsupported file type (${file.type || file.name || "unknown"}). Please choose a JPEG, PNG, or WebP image.`,
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: "That file appears to be empty. Please choose a valid image.",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return {
      ok: false,
      error: `File is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`,
    };
  }

  return { ok: true };
}

/**
 * Format byte counts into a compact human-readable string (KB or MB).
 */
export function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
