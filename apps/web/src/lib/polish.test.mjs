// Run with `npm test`. Uses Node's own test runner, so nothing extra to install.
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyPolish, prepareNails } from "./polish.ts";

// Node has no ImageData; this is all the code needs from it.
globalThis.ImageData ??= class {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
};

const WIDTH = 200;
const HEIGHT = 100;
const RED = "#d3202a";
const BLACK = "#16161d";

function image(colourAt) {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) data.set([...colourAt(x, y), 255], (y * WIDTH + x) * 4);
  return new ImageData(data, WIDTH, HEIGHT);
}

// Two nails, 50 x 60 pixels: x 20-69 and x 120-169, y 20-79.
const nailAt = (x, y) => {
  if (y < 20 || y >= 80) return 0;
  return x >= 20 && x < 70 ? 1 : x >= 120 && x < 170 ? 2 : 0;
};
const mask = image((x, y) => (nailAt(x, y) ? [255, nailAt(x, y), 0] : [0, 0, 0]));
const grey = (v) => [v, v, v];
const pixel = (img, x, y) => [...img.data.slice((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3)];
const paint = (photo, hex = RED, finish = "glossy") =>
  applyPolish(photo, prepareNails(photo, mask), hex, finish);

test("TC-idea-1-001 polish is darker in a dim photo and keeps its hue", () => {
  const bright = pixel(paint(image(() => grey(200))), 45, 50);
  const dim = pixel(paint(image(() => grey(100))), 45, 50);
  assert.ok(dim[0] < bright[0] - 20, `${dim} should be darker than ${bright}`);
  assert.ok(dim[0] > 2.5 * dim[1] && dim[0] > 2.5 * dim[2]);
  assert.ok(bright.every((v, c) => Math.abs(v - [211, 32, 42][c]) < 20), `${bright}`);
});

test("TC-idea-1-002 a shaded nail is darker than a lit one", () => {
  const result = paint(image((x) => grey(x < 100 ? 200 : 120)));
  assert.ok(pixel(result, 145, 50)[0] < pixel(result, 45, 50)[0] - 20);
});

test("TC-idea-1-003 the shade is still recognisable in an almost black photo", () => {
  const [r, g, b] = pixel(paint(image(() => grey(8))), 45, 50);
  assert.ok(r > 120 && r > 3 * g && r > 3 * b, `${[r, g, b]}`);
});

test("TC-idea-1-006 glossy keeps a neutral reflection on dark polish, matte doesn't", () => {
  const photo = image((x, y) => grey(nailAt(x, y) && x >= 42 && x < 47 ? 245 : 150));
  const glossy = paint(photo, BLACK);
  const streak = pixel(glossy, 44, 50);
  assert.ok(streak[0] > pixel(glossy, 60, 50)[0] + 60, `${streak}`);
  assert.ok(Math.max(...streak) - Math.min(...streak) < 15, `${streak}`);
  const matte = paint(photo, BLACK, "matte");
  // A little of the bare nail shows through, so a trace is expected.
  assert.ok(pixel(matte, 44, 50)[0] < pixel(matte, 60, 50)[0] + 30);
});

test("TC-idea-1-007 small marks are mostly hidden, broad shadow stays", () => {
  const spot = image((x, y) => grey(Math.hypot(x - 45, y - 50) < 3 ? 90 : 180));
  const spotted = paint(spot);
  assert.ok(pixel(spotted, 30, 50)[0] - pixel(spotted, 45, 50)[0] < 40);
  const shadow = paint(image((x) => grey(x < 45 ? 110 : 180)));
  assert.ok(pixel(shadow, 58, 50)[0] - pixel(shadow, 32, 50)[0] > 30);
});

test("TC-idea-1-008 polish is slightly darker at the rim", () => {
  const result = paint(image(() => grey(200)));
  const drop = pixel(result, 45, 50)[0] - pixel(result, 20, 50)[0];
  assert.ok(drop > 5 && drop < 60, `${drop}`);
});

test("TC-idea-1-009 only nail pixels change, and the photo isn't modified", () => {
  const photo = image((x, y) => [x, y, 90]);
  const before = photo.data.slice();
  const result = paint(photo);
  assert.deepEqual(photo.data, before);
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++)
      if (!nailAt(x, y)) assert.deepEqual(pixel(result, x, y), pixel(photo, x, y));
});

test("TC-idea-1-009 a photo with no nails comes back unchanged", () => {
  const photo = image(() => grey(120));
  const nails = prepareNails(photo, image(() => [0, 0, 0]));
  assert.deepEqual(applyPolish(photo, nails, RED, "glossy").data, photo.data);
});

const red = (img, x, y) => pixel(img, x, y)[0];
const across = (img) => Array.from({ length: 40 }, (_, i) => red(img, 25 + i, 50));
const range = (values) => Math.max(...values) - Math.min(...values);

test("TC-idea-2-006 chrome has much stronger light and dark than glossy", () => {
  const photo = image(() => grey(200));
  const chrome = across(paint(photo, "#5b6b7c", "chrome"));
  const glossy = across(paint(photo, "#5b6b7c", "glossy"));
  assert.ok(range(chrome) > range(glossy) + 60, `${range(chrome)} vs ${range(glossy)}`);
});

test("TC-idea-2-007 glitter stays in place when the shade changes, inside nails only", () => {
  const photo = image(() => grey(200));
  const nails = prepareNails(photo, mask);
  const looks = [RED, "#0c6a78"].map((hex) => applyPolish(photo, nails, hex, "glitter"));
  const total = (img, at) => img.data[at] + img.data[at + 1] + img.data[at + 2];
  const flash = [...nails.index].filter((_, n) => nails.sparkle[n] > 0.6);
  const plain = [...nails.index].filter((_, n) => nails.sparkle[n] < 0.05);
  assert.ok(flash.length > 20 && plain.length > flash.length);
  for (const look of looks) {
    const mean = (list) => list.reduce((sum, at) => sum + total(look, at), 0) / list.length;
    assert.ok(mean(flash) > mean(plain) + 100, `${mean(flash)} vs ${mean(plain)}`);
    for (let x = 0; x < WIDTH; x++) assert.deepEqual(pixel(look, x, 5), pixel(photo, x, 5));
  }
  assert.deepEqual(prepareNails(photo, mask).sparkle, nails.sparkle);
});

test("TC-idea-2-006 every finish looks different", () => {
  const photo = image((x, y) => grey(nailAt(x, y) && x >= 42 && x < 47 ? 245 : 150));
  const looks = ["glossy", "matte", "chrome", "glitter"].map((finish) => paint(photo, RED, finish));
  looks.forEach((a, i) =>
    looks.slice(i + 1).forEach((b) => {
      let difference = 0;
      for (let at = 0; at < a.data.length; at++) difference += Math.abs(a.data[at] - b.data[at]);
      assert.ok(difference / (2 * 50 * 60 * 3) > 2, `${difference}`);
    }),
  );
});
