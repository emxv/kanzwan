import "server-only";
import { fileTypeFromBuffer } from "file-type";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  getFileExtension,
  type AllowedImageExtension,
  type AllowedImageMimeType,
} from "./image-validation";

export type ImageValidationResult =
  | { valid: true; buffer: Buffer; mime: AllowedImageMimeType }
  | { valid: false; error: string };

/**
 * Source-of-truth validation: checks size, extension, AND the file's actual
 * magic bytes (not just its extension or the browser-supplied Content-Type,
 * either of which can be spoofed).
 */
export async function validateImageFileServer(file: File): Promise<ImageValidationResult> {
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: "File exceeds the 1MB size limit." };
  }

  const ext = getFileExtension(file.name);
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as AllowedImageExtension)) {
    return { valid: false, error: "Unsupported file extension. Use .jpg, .jpeg, .png, or .webp." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_IMAGE_MIME_TYPES.includes(detected.mime as AllowedImageMimeType)) {
    return {
      valid: false,
      error: "File content does not match an allowed image type (checked by file signature, not just its extension).",
    };
  }

  return { valid: true, buffer, mime: detected.mime as AllowedImageMimeType };
}
