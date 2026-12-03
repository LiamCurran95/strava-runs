// Palette after the 1970s NASA graphics standards manual: white paper or black
// night, black rules, one red. Runs fade from grey (oldest) to red (most recent).

export type Palette = {
  bg: string; // page and sidebar
  panel: string; // raised blocks: notes, the spec table
  ink: string; // text and rules
  muted: string; // labels and captions
  faint: string; // hairlines
  red: string; // the one accent
  onInk: string; // text on an ink-filled button
  old: string; // colour of the oldest runs
};

export type Theme = "dark" | "light";

export const NASA_RED = "#fc3d21";

export const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

export const palettes: Record<Theme, Palette> = {
  light: {
    bg: "#ffffff",
    panel: "#f1f1ef",
    ink: "#000000",
    muted: "#6b6b6b",
    faint: "#d6d6d3",
    red: NASA_RED,
    onInk: "#ffffff",
    old: "#9a9a9a",
  },
  dark: {
    bg: "#000000",
    panel: "#141414",
    ink: "#ffffff",
    muted: "#8c8c8c",
    faint: "#333333",
    red: NASA_RED,
    onInk: "#000000",
    old: "#5c5c5c",
  },
} as const;

export function recencyColor(fraction: number, theme: Theme) {
  const p = palettes[theme];
  const eased = fraction ** 2.2;

  return mix(p.old, p.red, eased);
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
