"use client";

import { SHADES, type Finish, type Shade } from "@/lib/shades";

type Props = {
  shade: Shade;
  finish: Finish;
  onShade: (shade: Shade) => void;
  onFinish: (finish: Finish) => void;
};

const FINISHES: { value: Finish; label: string }[] = [
  { value: "glossy", label: "Glossy" },
  { value: "matte", label: "Matte" },
];

export function ShadePicker({ shade, finish, onShade, onFinish }: Props) {
  return (
    <section aria-label="Polish" className="flex flex-col gap-6">
      <div aria-live="polite">
        <h2 className="text-3xl font-bold tracking-tight">{shade.name}</h2>
        <p className="text-muted">{shade.hex.toUpperCase()}</p>
      </div>

      {/* Swatches are shaped like the sample tips on a salon colour ring. */}
      <ul className="grid grid-cols-6 gap-x-2 gap-y-3">
        {SHADES.map((option) => {
          const selected = option.hex === shade.hex;
          return (
            <li key={option.hex}>
              <button
                aria-label={option.name}
                aria-pressed={selected}
                title={option.name}
                onClick={() => onShade(option)}
                style={{ backgroundColor: option.hex }}
                className={`h-16 w-full rounded-t-full rounded-b-lg transition-transform motion-reduce:transition-none ${
                  selected
                    ? "-translate-y-1 ring-2 ring-ink ring-offset-3 ring-offset-panel"
                    : "hover:-translate-y-1"
                }`}
              />
            </li>
          );
        })}
      </ul>

      <label className="flex items-center justify-between gap-4 text-sm font-medium">
        Your own colour
        <input
          type="color"
          value={shade.hex}
          onChange={(event) => onShade({ name: "Your colour", hex: event.target.value })}
          className="h-10 w-16 cursor-pointer rounded border border-line bg-white p-1"
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Finish</legend>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-table p-1">
          {FINISHES.map(({ value, label }) => (
            <label
              key={value}
              className="cursor-pointer rounded-full py-2 text-center text-sm font-medium has-checked:bg-white has-focus-visible:outline-2 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name="finish"
                className="sr-only"
                checked={finish === value}
                onChange={() => onFinish(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}
