"use client";

// Sidebar-cockpit layout, chosen from three prototype variants
// (see branch prototype/map-ui and Wayfinder ticket #6 on the map).
// Fixed dashboard sidebar holds mode, year filter, and playback transport;
// the map fills the remaining space.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MapCanvas } from "@/components/MapCanvas";
import { usePlayback } from "@/hooks/usePlayback";
import type { Run } from "@/lib/types";
import { gruvbox, type Palette, type Theme } from "@/lib/gruvbox";
import { signOutAction } from "@/app/actions";

const SIDEBAR_WIDTH = 280;

export default function RunsMap({
  runs: allRuns,
  userName,
}: {
  runs: Run[];
  userName?: string | null;
}) {
  const router = useRouter();
  const [year, setYear] = useState<string>("all");
  const [mode, setMode] = useState<"static" | "playback">("static");
  const [theme, setTheme] = useState<Theme>("dark");
  const [importState, setImportState] = useState<
    { status: "idle" } | { status: "loading" } | { status: "done"; imported: number } | { status: "error" }
  >({ status: "idle" });

  async function importHistory() {
    setImportState({ status: "loading" });
    try {
      const res = await fetch("/api/strava/import", { method: "POST" });
      if (!res.ok) throw new Error("import failed");
      const { imported } = await res.json();
      setImportState({ status: "done", imported });
      router.refresh(); // re-fetch the server-rendered run list so new imports show up
    } catch {
      setImportState({ status: "error" });
    }
  }

  const availableYears = useMemo(
    () => Array.from(new Set(allRuns.map((r) => r.date.slice(0, 4)))).sort(),
    [allRuns]
  );
  const runs = useMemo(
    () => (year === "all" ? allRuns : allRuns.filter((r) => r.date.startsWith(year))),
    [allRuns, year]
  );
  const playback = usePlayback(runs);
  const p = gruvbox[theme];

  return (
    <div style={{ position: "fixed", inset: 0, display: "flex", background: p.bg }}>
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

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12 }}>
          <span style={{ color: p.muted }}>{userName ?? "Signed in"}</span>
          <form action={signOutAction}>
            <button
              type="submit"
              style={{
                background: "transparent",
                border: "none",
                color: p.muted,
                cursor: "pointer",
                textDecoration: "underline",
                fontSize: 12,
                padding: 0,
              }}
            >
              Sign out
            </button>
          </form>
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
            <button onClick={() => setYear("all")} style={rowStyle(year === "all", p)}>
              All years
            </button>
            {availableYears.map((y) => (
              <button key={y} onClick={() => setYear(y)} style={rowStyle(year === y, p)}>
                {y}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 12, color: p.muted }}>{runs.length} runs shown</div>

        <div>
          <button
            onClick={importHistory}
            disabled={importState.status === "loading"}
            style={{
              width: "100%",
              padding: "8px 12px",
              borderRadius: 8,
              border: "none",
              cursor: importState.status === "loading" ? "default" : "pointer",
              background: p.bg2,
              color: p.fg1,
              fontSize: 12,
              opacity: importState.status === "loading" ? 0.6 : 1,
            }}
          >
            {importState.status === "loading" ? "Importing…" : "Import my history"}
          </button>
          {importState.status === "done" && (
            <div style={{ fontSize: 11, color: p.muted, marginTop: 4 }}>
              Imported {importState.imported} run{importState.imported === 1 ? "" : "s"}.
            </div>
          )}
          {importState.status === "error" && (
            <div style={{ fontSize: 11, color: p.red, marginTop: 4 }}>Import failed — try again.</div>
          )}
        </div>
      </div>

      <div style={{ position: "relative", flex: 1 }}>
        <MapCanvas
          runs={runs}
          allRuns={allRuns}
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
