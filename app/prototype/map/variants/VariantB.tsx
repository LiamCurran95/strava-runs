"use client";

// Variant B — "Sidebar cockpit": a fixed dashboard-style sidebar holds every
// control (mode, year list, playback transport) always visible; the map fills
// the remaining space. Opposite structure to A — nothing floats over the map.

import { MapCanvas } from "../MapCanvas";
import type { VariantProps } from "../types";
import { gruvbox, type Palette } from "@/lib/gruvbox";

const SIDEBAR_WIDTH = 280;

export function VariantB(props: VariantProps) {
  const { runs, year, setYear, years, mode, setMode, theme, setTheme, playback } = props;
  const p = gruvbox[theme];

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", background: p.bg }}>
      <div
        style={{
          width: SIDEBAR_WIDTH,
          flexShrink: 0,
          background: p.bg1,
          color: p.fg,
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 20,
          fontFamily: "system-ui, sans-serif",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 16 }}>Strava Runs</strong>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            style={{
              border: "none",
              background: p.bg2,
              color: p.fg,
              borderRadius: 6,
              width: 30,
              height: 30,
              cursor: "pointer",
            }}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀" : "🌙"}
          </button>
        </div>

        <div>
          <div style={{ fontSize: 12, color: p.muted, marginBottom: 6 }}>VIEW</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(["static", "playback"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  textAlign: "left",
                  padding: "8px 12px",
                  borderRadius: 8,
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
        </div>

        {mode === "playback" && (
          <div>
            <div style={{ fontSize: 12, color: p.muted, marginBottom: 6 }}>PLAYBACK</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <button
                onClick={playback.toggle}
                style={{
                  border: "none",
                  borderRadius: 8,
                  width: 34,
                  height: 34,
                  background: p.orange,
                  color: p.bg,
                  cursor: "pointer",
                }}
              >
                {playback.playing ? "⏸" : "▶"}
              </button>
              <select
                value={playback.speed}
                onChange={(e) => playback.setSpeed(Number(e.target.value))}
                style={{
                  flex: 1,
                  background: p.bg2,
                  color: p.fg,
                  border: "none",
                  borderRadius: 6,
                  padding: "6px",
                }}
              >
                {[0.5, 1, 2, 4].map((s) => (
                  <option key={s} value={s}>
                    {s}× speed
                  </option>
                ))}
              </select>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={playback.progress}
              onChange={(e) => playback.scrubTo(Number(e.target.value))}
              style={{ width: "100%", accentColor: p.orange }}
            />
          </div>
        )}

        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: p.muted, marginBottom: 6 }}>YEAR</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <button
              onClick={() => setYear("all")}
              style={rowStyle(year === "all", p)}
            >
              All years
            </button>
            {years.map((y) => (
              <button key={y} onClick={() => setYear(y)} style={rowStyle(year === y, p)}>
                {y}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12, color: p.muted }}>{runs.length} runs shown</div>
      </div>

      <div style={{ position: "relative", flex: 1 }}>
        <MapCanvas
          runs={runs}
          mode={mode}
          theme={theme}
          playbackRunIndex={playback.runIndex}
          playbackPointIndex={playback.pointIndex}
        />
      </div>
    </div>
  );
}

function rowStyle(active: boolean, p: Palette): React.CSSProperties {
  return {
    textAlign: "left",
    padding: "6px 10px",
    borderRadius: 6,
    border: "none",
    cursor: "pointer",
    background: active ? p.blue : "transparent",
    color: active ? p.bg : p.fg1,
    fontSize: 13,
  };
}
