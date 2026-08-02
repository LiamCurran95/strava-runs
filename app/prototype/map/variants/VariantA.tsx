"use client";

// Variant A — "Command deck": map fills the screen, all chrome floats over it.
// Year filter as pill-tabs across the top, mode + playback controls in a single
// floating glass panel bottom-center. Always-visible controls, minimal hierarchy.

import { MapCanvas } from "../MapCanvas";
import type { VariantProps } from "../types";
import { gruvbox } from "@/lib/gruvbox";

export function VariantA(props: VariantProps) {
  const { runs, year, setYear, years, mode, setMode, theme, setTheme, playback } = props;
  const p = gruvbox[theme];

  return (
    <div style={{ position: "absolute", inset: 0, background: p.bg }}>
      <MapCanvas
        runs={runs}
        mode={mode}
        theme={theme}
        playbackRunIndex={playback.runIndex}
        playbackPointIndex={playback.pointIndex}
      />

      {/* Year filter — top pill tabs */}
      <div
        style={{
          position: "absolute",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 6,
          background: `${p.bg1}dd`,
          padding: 6,
          borderRadius: 999,
          boxShadow: "0 2px 12px rgba(0,0,0,0.3)",
        }}
      >
        {["all", ...years].map((y) => (
          <button
            key={y}
            onClick={() => setYear(y)}
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              border: "none",
              cursor: "pointer",
              background: year === y ? p.orange : "transparent",
              color: year === y ? p.bg : p.fg1,
              fontWeight: year === y ? 700 : 400,
              fontFamily: "system-ui, sans-serif",
              fontSize: 13,
            }}
          >
            {y === "all" ? "All" : y}
          </button>
        ))}
      </div>

      {/* Theme toggle — top right */}
      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        style={{
          position: "absolute",
          top: 16,
          right: 16,
          border: "none",
          borderRadius: "50%",
          width: 40,
          height: 40,
          background: `${p.bg1}dd`,
          color: p.fg,
          cursor: "pointer",
          fontSize: 16,
        }}
        aria-label="Toggle theme"
      >
        {theme === "dark" ? "☀" : "🌙"}
      </button>

      {/* Mode + playback — bottom floating panel (cleared above the prototype switcher bar) */}
      <div
        style={{
          position: "absolute",
          bottom: 72,
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
          background: `${p.bg1}ee`,
          padding: "14px 20px",
          borderRadius: 16,
          boxShadow: "0 4px 24px rgba(0,0,0,0.35)",
          minWidth: 340,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          {(["static", "playback"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1,
                padding: "8px 16px",
                borderRadius: 10,
                border: "none",
                cursor: "pointer",
                background: mode === m ? p.aqua : p.bg2,
                color: mode === m ? p.bg : p.fg1,
                fontWeight: 600,
                textTransform: "capitalize",
              }}
            >
              {m}
            </button>
          ))}
        </div>

        {mode === "playback" && (
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              onClick={playback.toggle}
              style={{
                border: "none",
                borderRadius: 8,
                width: 36,
                height: 36,
                background: p.orange,
                color: p.bg,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              {playback.playing ? "⏸" : "▶"}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={playback.progress}
              onChange={(e) => playback.scrubTo(Number(e.target.value))}
              style={{ flex: 1, accentColor: p.orange }}
            />
            <select
              value={playback.speed}
              onChange={(e) => playback.setSpeed(Number(e.target.value))}
              style={{
                background: p.bg2,
                color: p.fg,
                border: "none",
                borderRadius: 6,
                padding: "4px 6px",
              }}
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
