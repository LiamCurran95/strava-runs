"use client";

// Draws the filtered runs as Mapbox polylines, either all-at-once (static)
// or progressively revealed (playback).

import { useEffect, useMemo, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Run } from "@/lib/types";
import { recencyColor, type Theme } from "@/lib/gruvbox";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

export function MapCanvas({
  runs,
  allRuns,
  mode,
  theme,
  playbackRunIndex,
  playbackPointIndex,
}: {
  runs: Run[];
  // Full (unfiltered) run set — recency color is scaled against this so a
  // run's color doesn't shift when the year filter narrows `runs`.
  allRuns: Run[];
  mode: "static" | "playback";
  theme: Theme;
  playbackRunIndex: number;
  playbackPointIndex: number;
}) {
  const { minDate, maxDate } = useMemo(() => {
    const dates = allRuns.map((r) => new Date(r.date).getTime());
    return { minDate: Math.min(...dates), maxDate: Math.max(...dates) };
  }, [allRuns]);

  function dateFraction(iso: string) {
    const t = new Date(iso).getTime();
    return maxDate === minDate ? 1 : (t - minDate) / (maxDate - minDate);
  }

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const loadedRef = useRef(false);

  // Init map once.
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style:
        theme === "dark"
          ? "mapbox://styles/mapbox/dark-v11"
          : "mapbox://styles/mapbox/light-v11",
      center: [-6.2603, 53.3498],
      zoom: 12,
    });
    mapRef.current = map;
    map.on("load", () => {
      loadedRef.current = true;
      map.addSource("runs", { type: "geojson", data: emptyFC() });
      map.addLayer({
        id: "runs-line",
        type: "line",
        source: "runs",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": ["get", "color"],
          "line-width": 3,
          "line-opacity": 0.9,
        },
      });
      map.addSource("tip", { type: "geojson", data: emptyFC() });
      map.addLayer({
        id: "tip-point",
        type: "circle",
        source: "tip",
        paint: {
          "circle-radius": 5,
          "circle-color": ["get", "color"],
          "circle-stroke-width": 2,
          "circle-stroke-color": theme === "dark" ? "#282828" : "#fbf1c7",
        },
      });
      render();
      fitToRuns();
    });
    return () => {
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  function render() {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    const lineFeatures = [];

    for (let i = 0; i < runs.length; i++) {
      const run = runs[i];
      let points = run.points;
      if (mode === "playback") {
        if (i > playbackRunIndex) continue;
        if (i === playbackRunIndex) points = run.points.slice(0, playbackPointIndex + 1);
      }
      if (points.length < 2) continue;
      lineFeatures.push({
        type: "Feature" as const,
        properties: { color: recencyColor(dateFraction(run.date), theme) },
        geometry: { type: "LineString" as const, coordinates: points },
      });
    }

    const source = map.getSource("runs") as mapboxgl.GeoJSONSource | undefined;
    source?.setData({ type: "FeatureCollection", features: lineFeatures });

    const tipSource = map.getSource("tip") as mapboxgl.GeoJSONSource | undefined;
    if (mode === "playback" && runs[playbackRunIndex]) {
      const run = runs[playbackRunIndex];
      const tip = run.points[Math.min(playbackPointIndex, run.points.length - 1)];
      tipSource?.setData({
        type: "FeatureCollection",
        features: tip
          ? [
              {
                type: "Feature",
                properties: { color: recencyColor(dateFraction(run.date), theme) },
                geometry: { type: "Point", coordinates: tip },
              },
            ]
          : [],
      });
    } else {
      tipSource?.setData(emptyFC());
    }
  }

  function fitToRuns() {
    const map = mapRef.current;
    if (!map || !loadedRef.current || runs.length === 0) return;
    const bounds = new mapboxgl.LngLatBounds();
    runs.forEach((r) => r.points.forEach((p) => bounds.extend(p)));
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 60, duration: 400, maxZoom: 15 });
    }
  }

  // Re-render line/tip data on every change (including playback ticks).
  useEffect(() => {
    render();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runs, mode, playbackRunIndex, playbackPointIndex]);

  // Fit bounds only when the run set itself changes (e.g. year filter) —
  // not on every playback tick, or the view would jitter as routes are drawn.
  useEffect(() => {
    fitToRuns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runs]);

  return <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />;
}

function emptyFC() {
  return { type: "FeatureCollection" as const, features: [] };
}
