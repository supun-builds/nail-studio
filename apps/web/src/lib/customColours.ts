import type { Shade } from "./shades";

/** More than this and the bottles in the circle start hiding each other. */
export const MAX_CUSTOM_COLOURS = 12;

/** "9B1230" or " #9b1230 " becomes "#9b1230". Anything else is null. */
export function parseHex(text: string): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(text.trim());
  return match && `#${match[1].toLowerCase()}`;
}

/** What is already wrong while someone is still typing. Being unfinished isn't wrong yet. */
export function typingError(text: string): string | null {
  const digits = text.trim().replace(/^#/, "");
  if (/[^0-9a-f]/i.test(digits)) return "Use only the numbers 0–9 and the letters A–F.";
  if (digits.length > 6) return "That's too long. Use 6 characters, like #9B1230.";
  return null;
}

export type NewColour = { hex: string; error?: undefined } | { hex?: undefined; error: string };

/** Checks a colour someone wants to add. `shades` is every shade they can already pick. */
export function checkNewColour(text: string, shades: Shade[], customCount: number): NewColour {
  if (!text.trim()) return { error: "Enter a HEX code, like #9B1230." };
  const hex = parseHex(text);
  if (!hex) {
    return { error: typingError(text) ?? "That's too short. Use 6 characters, like #9B1230." };
  }
  const same = shades.find((shade) => shade.hex.toLowerCase() === hex);
  if (same) return { error: `You already have this colour. It's "${same.name}".` };
  if (customCount >= MAX_CUSTOM_COLOURS) {
    return { error: `You can keep ${MAX_CUSTOM_COLOURS} colours. Remove one to add another.` };
  }
  return { hex };
}

/** Reads saved colours. Storage can hold anything, so only valid colours get through. */
export function readSaved(saved: string | null): string[] {
  let values: unknown;
  try {
    values = JSON.parse(saved ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(values)) return [];
  const colours = values.flatMap((value) =>
    typeof value === "string" ? (parseHex(value) ?? []) : [],
  );
  return [...new Set(colours)].slice(0, MAX_CUSTOM_COLOURS);
}

export const toShades = (colours: string[]): Shade[] =>
  colours.map((hex, index) => ({ name: `My colour ${index + 1}`, hex }));
