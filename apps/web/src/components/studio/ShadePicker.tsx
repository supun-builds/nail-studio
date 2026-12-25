"use client";

import type { Shade } from "@/lib/shades";

type Props = {
  shades: Shade[];
  selected: number;
  onSelect: (index: number) => void;
  onOwnColour: (hex: string) => void;
};

export function ShadePicker({ shades, selected, onSelect, onOwnColour }: Props) {
  return (
    <section aria-label="All colours" className="flex flex-col gap-6">
      <ul className="grid grid-cols-6 gap-3">
        {shades.map((shade, index) => (
          <li key={shade.name}>
            <button
              type="button"
              aria-label={shade.name}
              aria-pressed={index === selected}
              title={shade.name}
              onClick={() => onSelect(index)}
              style={{ backgroundColor: shade.hex }}
              className={`aspect-square w-full rounded-full transition-transform motion-reduce:transition-none ${
                index === selected
                  ? "ring-2 ring-ink ring-offset-3 ring-offset-panel"
                  : "hover:scale-110"
              }`}
            />
          </li>
        ))}
      </ul>

      <label className="flex items-center justify-between gap-4 text-sm font-medium">
        Your own colour
        <input
          type="color"
          value={shades[selected].hex}
          onChange={(event) => onOwnColour(event.target.value)}
          className="h-10 w-16 cursor-pointer rounded-lg border border-line bg-white p-1"
        />
      </label>
    </section>
  );
}
