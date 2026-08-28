/**
 * Client-safe constants + a fast pre-check for image uploads. This is only
 * the first line of defense (instant feedback in the admin form) — the
 * server always re-validates by sniffing the actual file signature, since
 * an extension or a spoofed Content-Type header can't be trusted. See
 * image-validation.server.ts for that check.
 */

export const MAX_IMAGE_SIZE_BYTES = 1024 * 1024; // 1MB
export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageExtension = (typeof ALLOWED_IMAGE_EXTENSIONS)[number];
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export function getFileExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

/** Cheap client-side check for immediate UX feedback before upload. */
export function validateImageFileFast(file: {
  name: string;
  size: number;
  type: string;
}): string | null {
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "File exceeds the 1MB size limit.";
  }
  const ext = getFileExtension(file.name);
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as AllowedImageExtension)) {
    return "Unsupported file extension. Use .jpg, .jpeg, .png, or .webp.";
  }
  if (file.type && !ALLOWED_IMAGE_MIME_TYPES.includes(file.type as AllowedImageMimeType)) {
    return "Unsupported file type.";
  }
  return null;
}
