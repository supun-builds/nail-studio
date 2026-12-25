export type Finish = "glossy" | "matte" | "chrome" | "glitter";
export type Shade = { name: string; hex: string };

// Placeholder shades. Phase 5 replaces this file with GET /api/colours.
export const SHADES: Shade[] = [
  { name: "Pomegranate", hex: "#9b1230" },
  { name: "Post Box", hex: "#d3202a" },
  { name: "King Coconut", hex: "#ef7d2d" },
  { name: "Guava", hex: "#ee7f86" },
  { name: "Araliya", hex: "#f3d3cf" },
  { name: "Cinnamon", hex: "#a5603f" },
  { name: "Mangosteen", hex: "#4c1236" },
  { name: "Manel", hex: "#7a6fc0" },
  { name: "Peacock", hex: "#0c6a78" },
  { name: "Tea Leaf", hex: "#35573a" },
  { name: "Monsoon", hex: "#5b6b7c" },
  { name: "Midnight", hex: "#16161d" },
];
