import type { Finish } from "./shades";

/**
 * Realistic recolouring, all in the browser.
 *
 * For each nail we measure how bright every pixel is compared with that nail's
 * typical brightness. That ratio is the light falling on the nail: above 1 is a
 * highlight, below 1 is shadow. We paint the polish and then put the same light
 * back on top. Maths happens in linear light, because sRGB values can't be
 * multiplied like real light can.
 */

const toLinear = Float32Array.from({ length: 256 }, (_, v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const toSrgb = Uint8ClampedArray.from({ length: 4097 }, (_, i) => {
  const c = i / 4096;
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
});
const encode = (c: number) => toSrgb[Math.min(4096, Math.max(0, Math.round(c * 4096)))];

const FINISHES: Record<Finish, { contrast: number; shine: number }> = {
  glossy: { contrast: 0.85, shine: 0.3 },
  matte: { contrast: 0.55, shine: 0 },
};
const OPACITY = 0.96; // a hint of the real nail stops the result looking pasted on

export type PreparedNails = {
  index: Uint32Array; // byte offset of each nail pixel in the photo
  coverage: Float32Array; // 0 to 1
  light: Float32Array; // 1 = this nail's typical brightness
};

/** Runs once per photo. Changing colour then only touches nail pixels. */
export function prepareNails(photo: ImageData, mask: ImageData): PreparedNails {
  const offsets: number[] = [];
  for (let i = 0; i < mask.data.length; i += 4) if (mask.data[i] > 0) offsets.push(i);

  const index = Uint32Array.from(offsets);
  const luminance = new Float32Array(index.length);
  const perNail = new Map<number, number[]>();
  index.forEach((at, n) => {
    const p = photo.data;
    luminance[n] =
      0.2126 * toLinear[p[at]] + 0.7152 * toLinear[p[at + 1]] + 0.0722 * toLinear[p[at + 2]];
    if (mask.data[at] < 200) return; // edge pixels may be skin, so don't measure them
    const nail = mask.data[at + 1];
    if (!perNail.has(nail)) perNail.set(nail, []);
    perNail.get(nail)!.push(luminance[n]);
  });

  const typical = new Map<number, number>();
  perNail.forEach((values, nail) => {
    values.sort((a, b) => a - b);
    typical.set(nail, Math.max(0.01, values[values.length >> 1]));
  });

  return {
    index,
    coverage: Float32Array.from(index, (at) => mask.data[at] / 255),
    light: Float32Array.from(index, (at, n) => {
      const base = typical.get(mask.data[at + 1]);
      return base ? luminance[n] / base : 1;
    }),
  };
}

/** Returns a new image. The original photo is never modified. */
export function applyPolish(
  photo: ImageData,
  nails: PreparedNails,
  hex: string,
  finish: Finish,
): ImageData {
  const out = new ImageData(new Uint8ClampedArray(photo.data), photo.width, photo.height);
  const polish = [1, 3, 5].map((i) => toLinear[parseInt(hex.slice(i, i + 2), 16)]);
  const { contrast, shine } = FINISHES[finish];

  for (let n = 0; n < nails.index.length; n++) {
    const at = nails.index[n];
    const light = Math.min(2.5, Math.max(0.15, nails.light[n]));
    const shade = light ** contrast;
    const highlight = shine * Math.max(0, light - 1.15) ** 1.5;
    const alpha = nails.coverage[n] * OPACITY;
    for (let c = 0; c < 3; c++) {
      const painted = Math.min(1, polish[c] * shade + highlight);
      const original = toLinear[photo.data[at + c]];
      out.data[at + c] = encode(original + (painted - original) * alpha);
    }
  }
  return out;
}
