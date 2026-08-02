"use client";

// PROTOTYPE — throwaway route answering "what should the map + Static/Playback
// controls + filter UI look like?" (Wayfinder ticket #6 on the Strava Runs Map map).
// Three structurally different variants, switchable via ?variant=A|B|C.
// Shared: sample data, year filter, theme, and the playback engine.
// Different per variant: layout, control placement, information hierarchy.

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { sampleRuns, availableYears } from "@/lib/sample-runs";
import { usePlayback } from "./usePlayback";
import { PrototypeSwitcher } from "./PrototypeSwitcher";
import { VariantA } from "./variants/VariantA";
import { VariantB } from "./variants/VariantB";
import { VariantC } from "./variants/VariantC";
import type { Theme } from "@/lib/gruvbox";

const variants = [
  { key: "A", label: "Command deck (floating panel)" },
  { key: "B", label: "Sidebar cockpit" },
  { key: "C", label: "Minimal overlay / drawer" },
];

function MapPrototype() {
  const searchParams = useSearchParams();
  const variant = searchParams.get("variant") ?? "A";

  const [year, setYear] = useState<string>("all");
  const [mode, setMode] = useState<"static" | "playback">("static");
  const [theme, setTheme] = useState<Theme>("dark");

  const filteredRuns = useMemo(
    () => (year === "all" ? sampleRuns : sampleRuns.filter((r) => r.date.startsWith(year))),
    [year]
  );

  const playback = usePlayback(filteredRuns);

  const shared = {
    runs: filteredRuns,
    year,
    setYear,
    years: availableYears,
    mode,
    setMode,
    theme,
    setTheme,
    playback,
  };

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      {variant === "A" && <VariantA {...shared} />}
      {variant === "B" && <VariantB {...shared} />}
      {variant === "C" && <VariantC {...shared} />}
      <PrototypeSwitcher variants={variants} current={variant} />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MapPrototype />
    </Suspense>
  );
}
