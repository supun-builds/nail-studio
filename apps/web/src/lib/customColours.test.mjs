import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkNewColour,
  MAX_CUSTOM_COLOURS,
  parseHex,
  readSaved,
  toShades,
  typingError,
} from "./customColours.ts";
import { SHADES } from "./shades.ts";

test("HEX codes are accepted with or without #, in any case", () => {
  for (const text of ["#9B1230", "9b1230", "  #9b1230 "]) assert.equal(parseHex(text), "#9b1230");
  for (const text of ["", "#", "#9B1", "#9B12300", "#GG1230", "red", "##9b1230", "#9b 230"])
    assert.equal(parseHex(text), null, text);
});

test("typing shows an error only for something already wrong", () => {
  for (const text of ["", "#", "#9B", "9B1230"]) assert.equal(typingError(text), null, text);
  assert.match(typingError("#9BZ"), /A–F/);
  assert.match(typingError("#9B12301"), /too long/);
});

test("a new colour is checked with a helpful message", () => {
  const check = (text, shades = SHADES, count = 0) => checkNewColour(text, shades, count);
  assert.deepEqual(check("#00C2A8"), { hex: "#00c2a8" });
  assert.match(check("").error, /Enter a HEX code/);
  assert.match(check("#9B1").error, /too short/);
  assert.match(check("#XYZ123").error, /A–F/);
  assert.match(check("#00C2A8", SHADES, MAX_CUSTOM_COLOURS).error, /Remove one/);
});

test("duplicates are found in any case, in default and custom colours", () => {
  const shades = [...SHADES, ...toShades(["#00c2a8"])];
  assert.match(checkNewColour("#D3202A", shades, 1).error, /Post Box/);
  assert.match(checkNewColour("d3202a", shades, 1).error, /Post Box/);
  assert.match(checkNewColour("#00C2a8", shades, 1).error, /My colour 1/);
});

test("damaged or edited storage never breaks the app", () => {
  for (const saved of [null, "", "not json", "{}", "null", "5", '"#9b1230"'])
    assert.deepEqual(readSaved(saved), [], String(saved));
  assert.deepEqual(readSaved('["#00C2A8", 7, null, "url(x)", "#00c2a8", "#123456"]'), [
    "#00c2a8",
    "#123456",
  ]);
  const many = Array.from({ length: 50 }, (_, i) => `#0000${String(i + 10)}`);
  assert.equal(readSaved(JSON.stringify(many)).length, MAX_CUSTOM_COLOURS);
});

test("custom colours get their own names and leave the defaults alone", () => {
  const before = structuredClone(SHADES);
  assert.deepEqual(toShades(["#00c2a8", "#123456"]), [
    { name: "My colour 1", hex: "#00c2a8" },
    { name: "My colour 2", hex: "#123456" },
  ]);
  assert.deepEqual(SHADES, before);
});
