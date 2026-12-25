"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { frontIndex, isDrag, placeBottle, turnTo } from "@/lib/carousel";
import type { Shade } from "@/lib/shades";
import { Bottle, BottleGradients } from "./Bottle";

type Props = {
  shades: Shade[];
  selected: number;
  onSelect: (index: number) => void;
};

const TURN_MS = 550;
const WHEEL_STEP = 80; // pixels of scrolling for one bottle
const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

const arrow =
  "absolute bottom-0 z-200 grid size-11 place-items-center rounded-full bg-white/85 text-2xl leading-none shadow-md hover:bg-white";

/**
 * The bottle at the front is always the selected shade. Clicks, arrows, keys and
 * scrolling change the selection and the circle turns to follow it. Dragging does
 * the reverse: the circle follows the finger and the selection follows the circle.
 */
export function BottleCarousel({ shades, selected, onSelect }: Props) {
  const count = shades.length;
  const [turn, setTurn] = useState(selected);
  const [dragging, setDragging] = useState(false);
  const turnNow = useRef(selected);
  const stage = useRef<HTMLDivElement>(null);
  const bottles = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef({ x: 0, turn: 0, down: false, moved: false });
  const wheel = useRef(0);

  function moveTo(value: number) {
    turnNow.current = value;
    setTurn(value);
  }

  useEffect(() => {
    if (dragging) return;
    const from = turnNow.current;
    const to = turnTo(from, selected, count);
    if (from === to) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start: number | undefined;
    let frame = requestAnimationFrame(function step(time) {
      start ??= time;
      const progress = still ? 1 : Math.min(1, (time - start) / TURN_MS);
      // Resting on the plain index keeps `turn` small however long someone spins.
      moveTo(progress === 1 ? selected : from + (to - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, count, dragging]);

  const stepBy = (steps: number) => (selected + steps + count) % count;

  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (event.ctrlKey) return; // browser zoom
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? delta * 30 : delta;
    wheel.current = wheel.current * pixels < 0 ? pixels : wheel.current + pixels;
    if (Math.abs(wheel.current) < WHEEL_STEP) return;
    onSelect(stepBy(Math.sign(wheel.current)));
    wheel.current = 0;
  });

  // React's own onWheel can't stop the page from scrolling.
  useEffect(() => {
    const element = stage.current;
    const listener = (event: WheelEvent) => onWheel(event);
    element?.addEventListener("wheel", listener, { passive: false });
    return () => element?.removeEventListener("wheel", listener);
  }, []);

  function endDrag() {
    drag.current.down = false;
    setDragging(false);
  }

  const glow = shades[selected].hex;

  return (
    <div
      ref={stage}
      className={`@container relative aspect-5/4 w-full max-w-xl touch-pan-y select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        drag.current = { x: event.clientX, turn: turnNow.current, down: true, moved: false };
      }}
      onPointerMove={(event) => {
        const { x, turn: startTurn, down, moved } = drag.current;
        const distance = event.clientX - x;
        if (!down || (!moved && !isDrag(distance))) return;
        if (!moved) {
          drag.current.moved = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        }
        const next = startTurn - distance / (event.currentTarget.clientWidth * 0.16);
        moveTo(next);
        const front = frontIndex(next, count);
        if (front !== selected) onSelect(front);
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        if (!drag.current.moved) drag.current.down = false;
      }}
      onClickCapture={(event) => {
        // The click a mouse sends after dragging. Keyboard clicks have detail 0.
        if (drag.current.moved && event.detail > 0) event.stopPropagation();
      }}
    >
      <BottleGradients />
      <div
        aria-hidden="true"
        className="absolute top-[45%] left-[10%] h-[43%] w-[80%] rounded-[50%] border-2 border-white shadow-[0_0_18px_white]"
      />
      <div
        aria-hidden="true"
        className="absolute top-[74%] left-1/2 h-[24%] w-[46%] -translate-x-1/2 rounded-[50%] opacity-45 blur-2xl transition-colors duration-500 motion-reduce:transition-none"
        style={{ backgroundColor: glow }}
      />

      <div
        role="radiogroup"
        aria-label="Polish shades"
        onKeyDown={(event) => {
          const steps = KEY_STEPS[event.key];
          if (!steps) return;
          event.preventDefault();
          const next = stepBy(steps);
          onSelect(next);
          bottles.current[next]?.focus({ preventScroll: true });
        }}
      >
        {shades.map((shade, index) => {
          const { x, depth, scale } = placeBottle(index, turn, count);
          const front = index === selected;
          return (
            <button
              key={shade.name}
              ref={(element) => {
                bottles.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={front}
              aria-label={shade.name}
              tabIndex={front ? 0 : -1}
              onClick={() => onSelect(index)}
              className="absolute w-[22cqw] origin-bottom rounded-2xl"
              style={{
                left: `${50 + x * 40}%`,
                top: `${66.5 + depth * 21.5}%`,
                zIndex: Math.round((depth + 1) * 50),
                transform: `translate(-50%, -100%) scale(${scale})`,
              }}
            >
              <Bottle shade={shade} labelled={front} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label="Previous shade"
        onClick={() => onSelect(stepBy(-1))}
        className={`${arrow} left-0`}
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next shade"
        onClick={() => onSelect(stepBy(1))}
        className={`${arrow} right-0`}
      >
        ›
      </button>
    </div>
  );
}
