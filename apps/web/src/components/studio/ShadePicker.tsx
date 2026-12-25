import type { Shade } from "@/lib/shades";

type Props = {
  shades: Shade[];
  selectedHex: string;
  onSelect: (hex: string) => void;
};

export function ShadePicker({ shades, selectedHex, onSelect }: Props) {
  return (
    <ul aria-label="Nail Studio colours" className="grid grid-cols-6 gap-3">
      {shades.map((shade) => {
        const selected = shade.hex === selectedHex;
        return (
          <li key={shade.hex}>
            <button
              type="button"
              aria-label={shade.name}
              aria-pressed={selected}
              title={shade.name}
              onClick={() => onSelect(shade.hex)}
              style={{ backgroundColor: shade.hex }}
              className={`aspect-square w-full rounded-full transition-transform motion-reduce:transition-none ${
                selected
                  ? "ring-2 ring-ink ring-offset-3 ring-offset-panel"
                  : "hover:scale-110"
              }`}
            />
          </li>
        );
      })}
    </ul>
  );
}
