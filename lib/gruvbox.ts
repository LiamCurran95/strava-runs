// PROTOTYPE — Gruvbox-toned palette, dark + light.

export type Palette = {
  bg: string;
  bg1: string;
  bg2: string;
  fg: string;
  fg1: string;
  muted: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  purple: string;
  aqua: string;
  orange: string;
};

export const gruvbox: Record<"dark" | "light", Palette> = {
  dark: {
    bg: "#282828",
    bg1: "#3c3836",
    bg2: "#504945",
    fg: "#ebdbb2",
    fg1: "#d5c4a1",
    muted: "#928374",
    red: "#fb4934",
    green: "#b8bb26",
    yellow: "#fabd2f",
    blue: "#83a598",
    purple: "#d3869b",
    aqua: "#8ec07c",
    orange: "#fe8019",
  },
  light: {
    bg: "#fbf1c7",
    bg1: "#ebdbb2",
    bg2: "#d5c4a1",
    fg: "#3c3836",
    fg1: "#504945",
    muted: "#7c6f64",
    red: "#9d0006",
    green: "#79740e",
    yellow: "#b57614",
    blue: "#076678",
    purple: "#8f3f71",
    aqua: "#427b58",
    orange: "#af3a03",
  },
} as const;

export type Theme = "dark" | "light";

// Interpolate between muted (old) and orange->red (recent) for recency coloring.
export function recencyColor(fraction: number, theme: Theme) {
  const p = gruvbox[theme];
  const stops: [number, string][] = [
    [0, p.muted],
    [0.5, p.blue],
    [0.8, p.yellow],
    [1, p.orange],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [f0, c0] = stops[i];
    const [f1, c1] = stops[i + 1];
    if (fraction >= f0 && fraction <= f1) {
      return mix(c0, c1, (fraction - f0) / (f1 - f0));
    }
  }
  return p.orange;
}

function mix(hexA: string, hexB: string, t: number) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
