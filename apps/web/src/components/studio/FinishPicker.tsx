import type { Finish } from "@/lib/shades";

const FINISHES: { value: Finish; label: string }[] = [
  { value: "glossy", label: "Glossy" },
  { value: "matte", label: "Matte" },
  { value: "chrome", label: "Chrome" },
  { value: "glitter", label: "Glitter" },
];

type Props = { finish: Finish; onFinish: (finish: Finish) => void };

export function FinishPicker({ finish, onFinish }: Props) {
  return (
    <fieldset className="w-full max-w-md">
      <legend className="sr-only">Finish</legend>
      <div className="grid grid-cols-4 gap-1 rounded-full border border-white bg-white/50 p-1.5">
        {FINISHES.map(({ value, label }) => (
          <label
            key={value}
            className="cursor-pointer rounded-full py-2 text-center text-sm font-medium has-checked:bg-plum has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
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
  );
}
