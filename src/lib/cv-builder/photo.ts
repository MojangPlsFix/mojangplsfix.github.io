import type { BuilderPhoto } from "./schema";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const SUPPORTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type PhotoValidationError = "type" | "size";

export function validatePhotoFile(file: Pick<File, "type" | "size">): PhotoValidationError | null {
  if (!SUPPORTED_PHOTO_TYPES.includes(file.type as (typeof SUPPORTED_PHOTO_TYPES)[number])) return "type";
  if (file.size > MAX_PHOTO_BYTES) return "size";
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Photo conversion failed.")), { once: true });
    reader.addEventListener("error", () => reject(reader.error ?? new Error("Photo conversion failed.")), { once: true });
    reader.readAsDataURL(blob);
  });
}

async function decodeImage(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  if ("createImageBitmap" in window) {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = objectUrl;
    await image.decode();
    return { source: image, width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function resizePhoto(file: File, maximumDimension = 600): Promise<BuilderPhoto> {
  const error = validatePhotoFile(file);
  if (error) throw new Error(error);

  const decoded = await decodeImage(file);
  try {
    const scale = Math.min(1, maximumDimension / Math.max(decoded.width, decoded.height));
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(decoded.source, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => value ? resolve(value) : reject(new Error("canvas")), "image/webp", 0.84);
    });
    return { dataUrl: await blobToDataUrl(blob), mimeType: "image/webp", width, height };
  } finally {
    decoded.close?.();
  }
}
