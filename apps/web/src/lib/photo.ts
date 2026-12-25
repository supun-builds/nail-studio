import { MAX_UPLOAD_BYTES, type Segmentation } from "./segmentation";

const MAX_SIDE = 1600;

function canvasOf(source: ImageBitmap | HTMLImageElement, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.fillStyle = "#fff"; // transparent PNGs would otherwise turn black as JPEG
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

/**
 * Makes a smaller working copy in the browser. Uploads stay quick on mobile
 * data, and the copy has no EXIF data, so photo location is never sent.
 */
async function prepare(file: File) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser can't open that file. Use a JPEG, PNG or WebP photo.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = canvasOf(
    bitmap,
    Math.round(bitmap.width * scale),
    Math.round(bitmap.height * scale),
  );
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  if (!blob || blob.size > MAX_UPLOAD_BYTES) throw new Error("That photo is too large.");
  return { canvas, blob };
}

export type AnalysedPhoto = {
  pixels: ImageData;
  mask: ImageData;
  nailCount: number;
};

export async function analysePhoto(file: File): Promise<AnalysedPhoto> {
  const { canvas, blob } = await prepare(file);

  const body = new FormData();
  body.append("image", blob, "hand.jpg");
  let response: Response;
  try {
    response = await fetch("/api/segment", { method: "POST", body });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(result?.error ?? "Something went wrong while finding your nails. Try again.");
  }

  const { mask, nails, width, height } = result as Segmentation;
  if (width !== canvas.width || height !== canvas.height) {
    throw new Error("The nail mask doesn't match your photo. Try again.");
  }
  const image = new Image();
  image.src = mask;
  await image.decode();

  const read = (c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(0, 0, width, height);
  return {
    pixels: read(canvas),
    mask: read(canvasOf(image, width, height)),
    nailCount: nails.length,
  };
}
