import type { Shade } from "@/lib/shades";

/** Shared by every bottle. Render once, next to the bottles. */
export function BottleGradients() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        <linearGradient id="bottle-cap">
          <stop offset="0" stopColor="#0f0b0f" />
          <stop offset="0.22" stopColor="#6d626b" />
          <stop offset="0.36" stopColor="#2a2329" />
          <stop offset="0.8" stopColor="#171217" />
          <stop offset="1" stopColor="#4b424a" />
        </linearGradient>
        <linearGradient id="bottle-glass" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="bottle-shade">
          <stop offset="0" stopColor="#000" stopOpacity="0.3" />
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Dark or white text, whichever is easier to read on the shade. */
function labelColour(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25 ? "#2a1230" : "#fff";
}

export function Bottle({ shade, labelled }: { shade: Shade; labelled: boolean }) {
  return (
    <svg viewBox="0 0 100 200" aria-hidden="true" className="block w-full">
      <rect x="25" y="2" width="50" height="92" rx="6" fill="url(#bottle-cap)" />
      <rect x="25" y="2" width="50" height="4" rx="2" fill="#fff" opacity="0.25" />
      <rect x="29" y="92" width="42" height="12" fill={shade.hex} />
      <rect x="29" y="92" width="42" height="12" fill="#000" opacity="0.35" />
      <rect x="3" y="100" width="94" height="98" rx="14" fill="url(#bottle-glass)" />
      <rect x="9" y="106" width="82" height="82" rx="11" fill={shade.hex} />
      <rect x="9" y="106" width="82" height="82" rx="11" fill="url(#bottle-shade)" />
      <rect x="15" y="112" width="6" height="66" rx="3" fill="#fff" opacity="0.5" />
      <rect x="84" y="116" width="2.5" height="56" rx="1.25" fill="#fff" opacity="0.3" />
      <rect
        x="3.5"
        y="100.5"
        width="93"
        height="97"
        rx="13.5"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.8"
      />
      {labelled && (
        <g fill={labelColour(shade.hex)} textAnchor="middle" fontWeight="600">
          <text x="52" y="147" fontSize="10.5">
            {shade.name}
          </text>
          <text x="52" y="161" fontSize="9">
            {shade.hex.toUpperCase()}
          </text>
        </g>
      )}
    </svg>
  );
}
