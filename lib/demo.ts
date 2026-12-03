// Demo mode: a made-up runner's history in Berlin, so the map can be tried
// without signing in to Strava. Runs are built from the bundled base routes
// (lib/demo-routes.json, see scripts/generate-demo-routes.mjs) with a seeded
// random generator, so every visitor sees the same history.

import type { Run } from "@/lib/types";
import demoRoutes from "@/lib/demo-routes.json";

type BaseRoute = { name: string; distanceKm: number; points: [number, number][] };

const routes = demoRoutes as BaseRoute[];

export const DEMO_USER_NAME = "Demo runner";

const FIRST_DAY = Date.UTC(2023, 2, 4);
const LAST_DAY = Date.UTC(2026, 10, 29);
const DAY = 86_400_000;

// Short loops come up most often; the long runs are rare.
const ROUTE_WEIGHTS: Record<string, number> = {
  "Tiergarten loop": 6,
  "Tempelhofer Feld": 7,
  Landwehrkanal: 6,
  "Spree to Treptower Park": 4,
  "Volkspark Friedrichshain": 4,
  Mauerpark: 3,
  "Museum Island and Reichstag": 3,
  "Long run to Charlottenburg": 1.5,
  Plänterwald: 2,
  Hasenheide: 4,
  "Gleisdreieck and Viktoriapark": 3,
  "Kreuzberg half": 1,
};

const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const pickRoute = (random: () => number) => {
  const total = routes.reduce((sum, r) => sum + (ROUTE_WEIGHTS[r.name] ?? 1), 0);
  let roll = random() * total;
  for (const route of routes) {
    roll -= ROUTE_WEIGHTS[route.name] ?? 1;
    if (roll <= 0) return route;
  }
  return routes[0];
};

const timeOfDay = (random: () => number) => {
  const roll = random();
  if (roll < 0.45) return "Morning run";
  if (roll < 0.6) return "Lunch run";
  return "Evening run";
};

// A few metres of GPS-like wobble, so repeated routes don't sit exactly on top of each other.
const jitter = (points: [number, number][], random: () => number): [number, number][] => {
  const offsetLng = (random() - 0.5) * 0.00012;
  const offsetLat = (random() - 0.5) * 0.00008;
  return points.map(([lng, lat]) => [
    Number((lng + offsetLng + (random() - 0.5) * 0.00004).toFixed(5)),
    Number((lat + offsetLat + (random() - 0.5) * 0.000025).toFixed(5)),
  ]);
};

const buildDemoRuns = (): Run[] => {
  const random = mulberry32(95);
  const runs: Run[] = [];
  let day = FIRST_DAY;

  while (day <= LAST_DAY) {
    const route = pickRoute(random);
    const laps = route.distanceKm < 3.5 && random() < 0.5 ? 2 : 1;
    const reversed = random() < 0.35;
    const lap = reversed ? [...route.points].reverse() : route.points;
    const points = jitter(Array.from({ length: laps }, () => lap).flat(), random);
    const date = new Date(day).toISOString().slice(0, 10);
    const isLong = route.distanceKm > 10;

    runs.push({
      id: `demo-${runs.length + 1}`,
      date,
      name: isLong ? `Long run · ${route.name}` : `${timeOfDay(random)} · ${route.name}`,
      distanceKm: Number((route.distanceKm * laps).toFixed(2)),
      points,
    });

    // Runs get more frequent as the years go on: roughly weekly at first, three a week by the end.
    const progress = (day - FIRST_DAY) / (LAST_DAY - FIRST_DAY);
    const gapDays = Math.max(1, Math.round((7 - progress * 4.5) * (0.6 + random() * 0.8)));
    day += gapDays * DAY;
  }

  return runs;
};

export const demoRuns: Run[] = buildDemoRuns();
