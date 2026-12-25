import type { Finish } from "./shades";

/**
 * Realistic recolouring, all in the browser.
 *
 * Polish is opaque, so it hides the nail's own marks but not the light falling
 * on it. From the photo we take, for each nail:
 *  - tone: how well lit the photo and this nail are, slightly darker at the rim
 *  - shading: the broad light and shadow across the nail, without small marks
 *  - reflection: the light bouncing straight off the surface
 * and paint polish x tone x shading + reflection. Maths happens in linear light,
 * because sRGB values can't be multiplied like real light can.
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
  glossy: { contrast: 0.85, shine: 1.7 },
  matte: { contrast: 0.55, shine: 0 },
  chrome: { contrast: 0.7, shine: 1.2 },
  glitter: { contrast: 0.7, shine: 0.9 },
};
const OPACITY = 0.98; // a hint of the real nail stops the result looking pasted on

// Linear brightness of a well-lit photo's bright areas, and of a well-lit bare nail.
const BRIGHT_SCENE = 0.6;
const BRIGHT_NAIL = 0.45;
// How far the photo's light may move the shade away from the bottle colour.
const LIGHT_STRENGTH = 0.6;
const DARKEST_TONE = 0.45;

const MIN_LIGHT = 1e-4; // avoids dividing by zero on pure black
// How much of the bare nail's surface shows in the polish: 0 hides it, 1 keeps it all.
const MARKS_KEPT = 0.2; // ridges and spots
const GRAIN_KEPT = 0.5; // the photo's own fine grain; without it polish looks airbrushed
// Times brighter than its surroundings: where a reflection fades in, and is full.
const REFLECTION_START = 1.04;
const REFLECTION_FULL = 1.4;
const RIM_DARKENING = 0.3;

export type PreparedNails = {
  index: Uint32Array; // byte offset of each nail pixel in the photo
  coverage: Float32Array; // 0 to 1
  tone: Float32Array; // 1 = well lit, lower = dimmer
  shading: Float32Array; // 1 = the lit part of this nail, lower = shadow
  reflection: Float32Array; // linear light added on top
  metal: Float32Array; // chrome's light and dark bands, 1 = the shade itself
  sparkle: Float32Array; // glitter flakes, 0 to 1
};

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function percentile(values: number[], at: number) {
  values.sort((a, b) => a - b);
  return values[Math.floor((values.length - 1) * at)] ?? 0;
}

const luminanceAt = (pixels: Uint8ClampedArray, at: number) =>
  0.2126 * toLinear[pixels[at]] +
  0.7152 * toLinear[pixels[at + 1]] +
  0.0722 * toLinear[pixels[at + 2]];

/** Two box blurs, close to a Gaussian. Outside the area counts as zero. */
function blur(source: Float32Array, width: number, height: number, radius: number) {
  const size = 2 * radius + 1;
  const pass = (from: Float32Array, lines: number, length: number, line: number, step: number) => {
    const to = new Float32Array(from.length);
    for (let l = 0; l < lines; l++) {
      const start = l * line;
      let sum = 0;
      for (let i = 0; i < Math.min(radius, length); i++) sum += from[start + i * step];
      for (let i = 0; i < length; i++) {
        if (i + radius < length) sum += from[start + (i + radius) * step];
        if (i - radius - 1 >= 0) sum -= from[start + (i - radius - 1) * step];
        to[start + i * step] = sum / size;
      }
    }
    return to;
  };
  let result = source;
  for (let i = 0; i < 2; i++) {
    result = pass(result, height, width, width, 1);
    result = pass(result, width, height, 1, width);
  }
  return result;
}

/** The same position always gives the same number, so glitter stays in place. */
function scatter(x: number, y: number, seed: number) {
  let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1103515245);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

/**
 * Brightness of the flake covering this spot. Each grid cell holds one flake that
 * may lie anywhere in it, so neighbouring cells are checked too. That hides the grid.
 */
function flakeAt(x: number, y: number, cellSize: number) {
  let brightest = 0;
  for (let row = Math.floor(y / cellSize) - 1, r = 0; r < 3; r++, row++) {
    for (let column = Math.floor(x / cellSize) - 1, c = 0; c < 3; c++, column++) {
      const awayX = x - (column + scatter(column, row, 1)) * cellSize;
      const awayY = y - (row + scatter(column, row, 2)) * cellSize;
      const radius = cellSize * (0.25 + 0.3 * scatter(column, row, 3));
      const edge = clamp(radius - Math.hypot(awayX, awayY) + 0.5, 0, 1);
      // Most flakes tilt away from the light and only a few flash.
      brightest = Math.max(brightest, edge * (0.12 + 0.88 * scatter(column, row, 4) ** 4));
    }
  }
  return brightest;
}

const bump = (value: number, centre: number, width: number) =>
  Math.exp(-(((value - centre) / width) ** 2));

/**
 * How far each pixel is across the nail, -1 to 1, measured square to the finger.
 * The finger's direction is the nail's longest direction.
 */
function acrossNail(xs: number[], ys: number[]) {
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const midX = mean(xs);
  const midY = mean(ys);
  const spreadX = mean(xs.map((x) => (x - midX) ** 2));
  const spreadY = mean(ys.map((y) => (y - midY) ** 2));
  const both = mean(xs.map((x, i) => (x - midX) * (ys[i] - midY)));
  const along = 0.5 * Math.atan2(2 * both, spreadX - spreadY);
  const across = xs.map((x, i) => (ys[i] - midY) * Math.cos(along) - (x - midX) * Math.sin(along));
  const reach = Math.max(1, across.reduce((most, value) => Math.max(most, Math.abs(value)), 0));
  return across.map((value) => value / reach);
}

type Nail = { pixels: number[]; left: number; top: number; right: number; bottom: number };

/** Groups positions in `index` by nail id (the mask's green channel). */
function groupByNail(index: Uint32Array, mask: ImageData) {
  const nails = new Map<number, Nail>();
  index.forEach((at, n) => {
    const x = (at / 4) % mask.width;
    const y = Math.floor(at / 4 / mask.width);
    let nail = nails.get(mask.data[at + 1]);
    if (!nail) {
      nail = { pixels: [], left: x, top: y, right: x, bottom: y };
      nails.set(mask.data[at + 1], nail);
    }
    nail.pixels.push(n);
    nail.left = Math.min(nail.left, x);
    nail.right = Math.max(nail.right, x);
    nail.bottom = y; // pixels arrive top to bottom
  });
  return [...nails.values()];
}

/** Brightness of the photo's bright areas. A sample is plenty. */
function sceneBrightness(photo: ImageData) {
  const step = 4 * Math.max(1, Math.floor(photo.data.length / 4 / 20000));
  const sample: number[] = [];
  for (let at = 0; at < photo.data.length; at += step) sample.push(luminanceAt(photo.data, at));
  return percentile(sample, 0.98);
}

/** Runs once per photo. Changing colour then only touches nail pixels. */
export function prepareNails(photo: ImageData, mask: ImageData): PreparedNails {
  const offsets: number[] = [];
  for (let i = 0; i < mask.data.length; i += 4) if (mask.data[i] > 0) offsets.push(i);

  const index = Uint32Array.from(offsets);
  const coverage = Float32Array.from(index, (at) => mask.data[at] / 255);
  const luminance = Float32Array.from(index, (at) => luminanceAt(photo.data, at));
  const tone = new Float32Array(index.length);
  const shading = new Float32Array(index.length);
  const reflection = new Float32Array(index.length);
  const metal = new Float32Array(index.length);
  const sparkle = new Float32Array(index.length);

  const nails = groupByNail(index, mask).map((nail) => {
    // Edge pixels may be skin, so don't measure them unless there is nothing else.
    const core = nail.pixels.filter((n) => coverage[n] > 0.78);
    const measured = (core.length ? core : nail.pixels).map((n) => luminance[n]);
    return { ...nail, typical: Math.max(MIN_LIGHT, percentile(measured, 0.5)) };
  });

  // Dark nails alone don't prove a dim photo (skin tone, old polish), so the
  // brighter of the two clues wins. Each nail is then compared with the brightest.
  const brightest = Math.max(0, ...nails.map((nail) => nail.typical));
  const scene = Math.min(
    1,
    Math.max(sceneBrightness(photo) / BRIGHT_SCENE, brightest / BRIGHT_NAIL),
  );

  for (const nail of nails) {
    const width = nail.right - nail.left + 1;
    const height = nail.bottom - nail.top + 1;
    const nailSize = Math.min(width, height);
    const cell = (n: number) => {
      const pixel = index[n] / 4;
      return (
        (Math.floor(pixel / photo.width) - nail.top) * width + (pixel % photo.width) - nail.left
      );
    };

    const weight = new Float32Array(width * height);
    const light = new Float32Array(width * height);
    const cappedLight = new Float32Array(width * height);
    for (const n of nail.pixels) {
      const at = cell(n);
      weight[at] = coverage[n];
      light[at] = coverage[n] * luminance[n];
      // Reflections and dark marks mustn't leak into the broad shading.
      cappedLight[at] = coverage[n] * clamp(luminance[n], nail.typical * 0.3, nail.typical * 1.4);
    }

    const wide = Math.max(1, Math.round(nailSize * 0.1));
    const fine = Math.max(1, Math.round(nailSize * 0.025));
    const wideWeight = blur(weight, width, height, wide);
    const wideLight = blur(cappedLight, width, height, wide);
    const fineWeight = blur(weight, width, height, fine);
    const fineLight = blur(light, width, height, fine);

    const broad = nail.pixels.map((n) => wideLight[cell(n)] / Math.max(1e-6, wideWeight[cell(n)]));
    const lit = Math.max(MIN_LIGHT, percentile([...broad], 0.7));
    const exposure = clamp(
      (scene * (nail.typical / brightest)) ** LIGHT_STRENGTH,
      DARKEST_TONE,
      1,
    );

    const xs = nail.pixels.map((n) => (index[n] / 4) % photo.width);
    const ys = nail.pixels.map((n) => Math.floor(index[n] / 4 / photo.width));
    const across = acrossNail(xs, ys);
    // Chrome's bright band sits on the side the photo's light comes from.
    let lightSide = 0;
    let lightSum = 0;
    broad.forEach((value, i) => {
      lightSide += value * across[i];
      lightSum += value;
    });
    const band = clamp((lightSide / Math.max(MIN_LIGHT, lightSum)) * 4, -0.4, 0.4);
    const farSide = band > 0 ? -0.72 : 0.72;
    const flakeSize = Math.max(2, nailSize * 0.035);

    nail.pixels.forEach((n, i) => {
      const at = cell(n);
      metal[n] =
        0.3 + 1.2 * bump(across[i], band, 0.24) + 0.55 * bump(across[i], farSide, 0.16);
      sparkle[n] = flakeAt(xs[i], ys[i], flakeSize);
      const smooth = fineLight[at] / Math.max(1e-6, fineWeight[at]);
      const marks = clamp(smooth / Math.max(1e-6, broad[i]), 0.2, 1) ** MARKS_KEPT;
      const grain = clamp(luminance[n] / Math.max(1e-6, smooth), 0.7, 1.4) ** GRAIN_KEPT;
      shading[n] = clamp((broad[i] / lit) * marks, 0.15, 1) * grain;
      // Blurred coverage is about a half at the rim and 1 further in.
      const rim = 1 - clamp((wideWeight[at] - 0.5) * 2, 0, 1);
      tone[n] = exposure * (1 - RIM_DARKENING * rim ** 1.5);
      // Fading in gradually avoids blotchy edges. Fading out at the rim drops the
      // pale nail tip and skin, which are bright but aren't reflections.
      const excess = smooth / Math.max(1e-6, broad[i]) - REFLECTION_START;
      const fade = clamp(excess / (REFLECTION_FULL - REFLECTION_START), 0, 1);
      reflection[n] = Math.max(0, smooth - broad[i]) * fade * (1 - rim) * grain;
    });
  }

  return { index, coverage, tone, shading, reflection, metal, sparkle };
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
    const light = nails.tone[n] * nails.shading[n] ** contrast;
    const highlight = shine * nails.reflection[n];
    const alpha = nails.coverage[n] * OPACITY;
    for (let c = 0; c < 3; c++) {
      let colour = polish[c] * light;
      if (finish === "chrome") {
        // Metal reflects in its own colour, and turns white where it is brightest.
        const metal = nails.metal[n];
        colour = (0.14 + 0.86 * polish[c]) * light * metal + 0.5 * light * Math.max(0, metal - 1);
      } else if (finish === "glitter") {
        const flake = nails.sparkle[n];
        colour = light * (polish[c] * (0.8 + 0.6 * flake) + 0.75 * flake * flake);
      }
      const painted = Math.min(1, colour + highlight);
      const original = toLinear[photo.data[at + c]];
      out.data[at + c] = encode(original + (painted - original) * alpha);
    }
  }
  return out;
}
