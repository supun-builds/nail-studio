/**
 * Where bottles stand on the circle. `turn` counts in bottles, not degrees:
 * turn 3 puts bottle 3 at the front, 3.5 is halfway to bottle 4. It may go below
 * zero or past the last bottle, because the circle has no end.
 */

export const DRAG_THRESHOLD = 6; // pixels; less than this is a click

export type Place = {
  x: number; // -1 left to 1 right
  depth: number; // -1 back to 1 front
  scale: number; // 1 = the selected bottle at the front
};

const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** The bottle nearest the front. */
export const frontIndex = (turn: number, count: number) => wrap(Math.round(turn), count);

/** The closest turn that shows `index`, so bottles always take the short way round. */
export function turnTo(turn: number, index: number, count: number) {
  const ahead = wrap(index - turn, count);
  return turn + (ahead > count / 2 ? ahead - count : ahead);
}

export function placeBottle(index: number, turn: number, count: number): Place {
  const offset = turnTo(turn, index, count) - turn;
  const even = (offset / count) * 2 * Math.PI;
  // Seen from the front, evenly spaced bottles hide each other at the far left and
  // right. Easing them away from the sides keeps every bottle visible and clickable.
  const angle = even - 0.17 * Math.sin(2 * even) * Math.sin(even) ** 2;
  const depth = Math.cos(angle);
  // Eases from 0 one step away to 1 at the front, so the selected bottle grows smoothly.
  const near = Math.max(0, 1 - Math.abs(offset));
  const focus = near * near * (3 - 2 * near);
  return { x: Math.sin(angle), depth, scale: 0.36 + 0.11 * (depth + 1) + 0.42 * focus };
}

export const isDrag = (distance: number) => Math.abs(distance) >= DRAG_THRESHOLD;
