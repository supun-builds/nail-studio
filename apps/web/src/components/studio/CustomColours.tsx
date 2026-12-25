"use client";

import { useRef, useState, type FormEvent } from "react";
import { checkNewColour, parseHex, typingError } from "@/lib/customColours";
import type { Shade } from "@/lib/shades";

type Props = {
  allShades: Shade[]; // defaults and custom, to spot duplicates
  customShades: Shade[];
  selectedHex: string;
  onSelect: (hex: string) => void;
  onAdd: (hex: string) => boolean; // false when the browser couldn't save it
  onRemove: (hex: string) => void;
};

export function CustomColours({
  allShades,
  customShades,
  selectedHex,
  onSelect,
  onAdd,
  onRemove,
}: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const preview = parseHex(text);

  function type(value: string) {
    setText(value);
    setError(typingError(value));
    setNotice("");
  }

  function add(event: FormEvent) {
    event.preventDefault();
    const result = checkNewColour(text, allShades, customShades.length);
    if (result.error !== undefined) {
      setError(result.error);
      input.current?.focus();
      return;
    }
    const saved = onAdd(result.hex);
    setText("");
    setError(null);
    setNotice(saved ? "" : "Added, but this browser won't remember it after you refresh.");
  }

  return (
    <>
      <form onSubmit={add} noValidate className="flex flex-col gap-3">
        <label htmlFor="own-hex" className="text-sm font-medium">
          Your own colour
        </label>
        <div className="flex items-center gap-3">
          {/* The preview is also a colour picker, for people who don't know HEX codes. */}
          <span
            className={`relative size-11 shrink-0 rounded-full border-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${
              preview ? "border-white shadow-md" : "border-dashed border-muted"
            }`}
            style={{ backgroundColor: preview ?? "transparent" }}
          >
            <input
              type="color"
              aria-label="Pick a colour by eye"
              title="Pick a colour by eye"
              value={preview ?? selectedHex}
              onChange={(event) => type(event.target.value.toUpperCase())}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </span>
          <input
            ref={input}
            id="own-hex"
            type="text"
            value={text}
            placeholder="#9B1230"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={error !== null}
            aria-describedby={error ? "own-hex-error" : undefined}
            onChange={(event) => type(event.target.value)}
            className="h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 uppercase placeholder:text-muted aria-invalid:border-red-700"
          />
        </div>
        {error && (
          <p id="own-hex-error" role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="rounded-full border border-line px-4 py-2.5 text-sm font-medium hover:border-ink"
        >
          Add Colour
        </button>
        <p role="status" className="text-sm text-muted empty:hidden">
          {notice}
        </p>
      </form>

      <section aria-labelledby="custom-colours" className="flex flex-col gap-3">
        <h3 id="custom-colours" className="text-sm font-medium">
          My Custom Colours
        </h3>
        {customShades.length === 0 ? (
          <p className="text-sm text-muted">Colours you add will appear here.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2">
            {customShades.map((shade) => (
              <li
                key={shade.hex}
                className={`flex items-center rounded-full border bg-white ${
                  shade.hex === selectedHex ? "border-ink ring-1 ring-ink" : "border-line"
                }`}
              >
                <button
                  type="button"
                  aria-label={`${shade.name}, ${shade.hex.toUpperCase()}`}
                  aria-pressed={shade.hex === selectedHex}
                  onClick={() => onSelect(shade.hex)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full py-1.5 pl-1.5 text-xs font-medium"
                >
                  <span
                    className="size-6 shrink-0 rounded-full border border-line"
                    style={{ backgroundColor: shade.hex }}
                  />
                  {shade.hex.toUpperCase()}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${shade.name}, ${shade.hex.toUpperCase()}`}
                  title="Remove"
                  onClick={() => {
                    onRemove(shade.hex);
                    setNotice("");
                    input.current?.focus({ preventScroll: true }); // this button is about to go
                  }}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-lg leading-none text-muted hover:text-ink"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
