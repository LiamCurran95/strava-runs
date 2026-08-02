import type { SampleRun } from "@/lib/sample-runs";
import type { Theme } from "@/lib/gruvbox";
import type { PlaybackState } from "./usePlayback";

export type VariantProps = {
  runs: SampleRun[];
  year: string;
  setYear: (y: string) => void;
  years: string[];
  mode: "static" | "playback";
  setMode: (m: "static" | "playback") => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  playback: PlaybackState;
};
