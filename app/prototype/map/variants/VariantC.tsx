"use client";

// Variant C — "Minimal overlay": map is the whole page, almost no chrome by
// default. A single FAB drives playback; everything else (mode, year filter,
// speed) lives in a drawer that slides up on demand. Opposite philosophy to
// A/B, where controls are always visible.

import { useState } from "react";
import { MapCanvas } from "../MapCanvas";
import type { VariantProps } from "../types";
import { gruvbox, type Palette } from "@/lib/gruvbox";

export function VariantC(props: VariantProps) {
  const { runs, year, setYear, years, mode, setMode, theme, setTheme, playback } = props;
  const p = gruvbox[theme];
  const [drawerOpen, setDrawerOpen] = useState(false);

  function onFabClick() {
    if (mode === "static") {
      setMode("playback");
      playback.play();
    } else {
      playback.toggle();
    }
  }

  return (
    <div style={{ position: "absolute", inset: 0, background: p.bg }}>
      <MapCanvas
        runs={runs}
        mode={mode}
        theme={theme}
        playbackRunIndex={playback.runIndex}
        playbackPointIndex={playback.pointIndex}
      />

      {/* Top-right minimal icon cluster */}
      <div style={{ position: "absolute", top: 16, right: 16, display: "flex", flexDirection: "column", gap: 8 }}>
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          style={iconBtnStyle(p)}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "☀" : "🌙"}
        </button>
        <button
          onClick={() => setDrawerOpen((o) => !o)}
          style={iconBtnStyle(p, drawerOpen)}
          aria-label="Toggle filters"
        >
          ⚙
        </button>
      </div>

      {/* Primary FAB — bottom right */}
      <button
        onClick={onFabClick}
        style={{
          position: "absolute",
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: "none",
          background: p.orange,
          color: p.bg,
          fontSize: 20,
          cursor: "pointer",
          boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
        }}
        aria-label={mode === "playback" && playback.playing ? "Pause" : "Play"}
      >
        {mode === "playback" && playback.playing ? "⏸" : "▶"}
      </button>

      {mode === "playback" && (
        <div
          style={{
            position: "absolute",
            bottom: 92,
            left: 24,
            right: 96,
          }}
        >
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

      {/* Drawer */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          background: `${p.bg1}f5`,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: "16px 20px 24px",
          transform: drawerOpen ? "translateY(0)" : "translateY(100%)",
          transition: "transform 220ms ease",
          boxShadow: "0 -4px 24px rgba(0,0,0,0.35)",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {(["static", "playback"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1,
                padding: "8px 12px",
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
          {mode === "playback" && (
            <select
              value={playback.speed}
              onChange={(e) => playback.setSpeed(Number(e.target.value))}
              style={{ background: p.bg2, color: p.fg, border: "none", borderRadius: 8, padding: "0 8px" }}
            >
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
          <button onClick={() => setYear("all")} style={chipStyle(year === "all", p)}>
            All
          </button>
          {years.map((y) => (
            <button key={y} onClick={() => setYear(y)} style={chipStyle(year === y, p)}>
              {y}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function iconBtnStyle(p: Palette, active = false): React.CSSProperties {
  return {
    border: "none",
    borderRadius: "50%",
    width: 36,
    height: 36,
    background: active ? p.orange : `${p.bg1}dd`,
    color: active ? p.bg : p.fg,
    cursor: "pointer",
    fontSize: 15,
  };
}

function chipStyle(active: boolean, p: Palette): React.CSSProperties {
  return {
    padding: "6px 14px",
    borderRadius: 999,
    border: "none",
    cursor: "pointer",
    background: active ? p.orange : p.bg2,
    color: active ? p.bg : p.fg1,
    fontSize: 13,
    whiteSpace: "nowrap",
    flexShrink: 0,
  };
}
