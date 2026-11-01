// @polsia:user-owned — shrink phone photos in the browser before upload (job photos).

/** Longest edge after downscaling; plenty for a hosted-invoice thumbnail and full view. */
export const JOB_PHOTO_MAX_EDGE = 1600;

/** Scales (width, height) to fit inside a `max` × `max` box, never enlarging. */
export function fitWithin(
  width: number,
  height: number,
  max = JOB_PHOTO_MAX_EDGE,
): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** "IMG_1234.HEIC" → "IMG_1234.jpg" — the upload is always re-encoded as JPEG. */
export function jpegFileName(name: string): string {
  const base = name.replace(/\.[^./\\]+$/, '').trim() || 'job-photo';
  return `${base.slice(0, 200)}.jpg`;
}

async function decode(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Fall through to <img>, which some browsers decode more formats with.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode();
    return Object.assign(image, { width: image.naturalWidth, height: image.naturalHeight });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Decodes a picked photo, downsizes it to JOB_PHOTO_MAX_EDGE and re-encodes it as JPEG.
 * Returns the base64 payload the job-photo API expects. Throws when the browser cannot read it.
 */
export async function prepareJobPhoto(
  file: File,
): Promise<{ fileName: string; mimeType: 'image/jpeg'; data: string }> {
  const source = await decode(file);
  const size = fitWithin(source.width, source.height);
  if (size.width === 0) throw new Error('This photo could not be read.');
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This photo could not be read.');
  context.drawImage(source, 0, 0, size.width, size.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  const data = dataUrl.slice(dataUrl.indexOf(',') + 1);
  if (!data) throw new Error('This photo could not be read.');
  return { fileName: jpegFileName(file.name), mimeType: 'image/jpeg', data };
}
