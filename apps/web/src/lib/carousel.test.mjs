import assert from "node:assert/strict";
import { test } from "node:test";
import { frontIndex, isDrag, placeBottle, turnTo } from "./carousel.ts";

const COUNT = 12;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("TC-idea-2-001 turning past the end wraps round with no jump", () => {
  assert.equal(frontIndex(12, COUNT), 0);
  assert.equal(frontIndex(-1, COUNT), 11);
  assert.equal(frontIndex(-25, COUNT), 11);
  for (let index = 0; index < COUNT; index++) {
    const before = placeBottle(index, 11.999, COUNT);
    const after = placeBottle(index, 12.001, COUNT);
    assert.ok(Math.abs(before.x - after.x) < 0.01 && Math.abs(before.scale - after.scale) < 0.01);
    close(placeBottle(index, 0.3, COUNT).x, placeBottle(index, 12.3, COUNT).x);
  }
});

test("TC-idea-2-002 the nearest bottle settles at the front", () => {
  assert.equal(frontIndex(2.4, COUNT), 2);
  assert.equal(frontIndex(2.6, COUNT), 3);
  assert.equal(frontIndex(11.7, COUNT), 0);
  close(turnTo(11.7, 0, COUNT), 12);
});

test("TC-idea-2-003 a bottle is reached by the shortest way", () => {
  close(turnTo(11, 0, COUNT), 12);
  close(turnTo(0, 11, COUNT), -1);
  close(turnTo(-24, 1, COUNT), -23);
  close(turnTo(0, 12, 13), -1); // your own colour, the 13th bottle
  for (let index = 0; index < COUNT; index++)
    assert.ok(Math.abs(turnTo(5.2, index, COUNT) - 5.2) <= COUNT / 2);
});

test("TC-idea-2-004 the front bottle is largest and the back one smallest", () => {
  const places = Array.from({ length: COUNT }, (_, index) => placeBottle(index, 4, COUNT));
  close(places[4].scale, 1);
  close(places[4].x, 0);
  const others = places.filter((_, index) => index !== 4);
  assert.ok(others.every((place) => place.scale < 0.7 && place.depth < places[4].depth));
  assert.equal(Math.min(...places.map((place) => place.scale)), places[10].scale);
  assert.ok(places[5].x > 0 && places[3].x < 0);
});

test("TC-idea-2-005 a drag is not mistaken for a click", () => {
  assert.equal(isDrag(0), false);
  assert.equal(isDrag(-3), false);
  assert.equal(isDrag(-20), true);
  assert.equal(isDrag(20), true);
});
