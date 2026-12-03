// Generates the base routes for demo mode (lib/demo-routes.json).
//
// Each route is a hand-picked set of Berlin waypoints, snapped to real paths with
// the Mapbox walking directions API, then resampled to an even spacing so playback
// moves at a steady pace. The runs themselves are built from these routes at
// runtime (lib/demo.ts), so this only needs re-running to change the routes.
//
// Usage: node scripts/generate-demo-routes.mjs  (reads NEXT_PUBLIC_MAPBOX_TOKEN from .env.local)

import { writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envFile = resolve(root, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
if (!token) {
  console.error("NEXT_PUBLIC_MAPBOX_TOKEN is not set (.env.local).");
  process.exit(1);
}

const SPACING_M = 40;

// [lng, lat] waypoints; loops end where they start.
const ROUTES = [
  {
    name: "Tiergarten loop",
    waypoints: [[13.3777, 52.5163], [13.3501, 52.5145], [13.3366, 52.5141], [13.3420, 52.5175], [13.365, 52.5186], [13.3777, 52.5163]],
  },
  {
    name: "Tempelhofer Feld",
    waypoints: [[13.392, 52.4765], [13.404, 52.4805], [13.417, 52.474], [13.404, 52.4665], [13.392, 52.4765]],
  },
  {
    name: "Landwehrkanal",
    waypoints: [[13.3916, 52.4977], [13.4118, 52.4955], [13.431, 52.49], [13.4183, 52.4945], [13.3916, 52.4977]],
  },
  {
    name: "Spree to Treptower Park",
    waypoints: [[13.4458, 52.5019], [13.47, 52.488], [13.4835, 52.4855], [13.47, 52.4905], [13.4458, 52.5019]],
  },
  {
    name: "Volkspark Friedrichshain",
    waypoints: [[13.433, 52.528], [13.441, 52.53], [13.444, 52.525], [13.435, 52.5235], [13.433, 52.528]],
  },
  {
    name: "Mauerpark",
    waypoints: [[13.403, 52.543], [13.413, 52.545], [13.42, 52.538], [13.405, 52.536], [13.403, 52.543]],
  },
  {
    name: "Museum Island and Reichstag",
    waypoints: [[13.398, 52.518], [13.402, 52.5225], [13.388, 52.52], [13.376, 52.5186], [13.389, 52.5165], [13.398, 52.518]],
  },
  {
    name: "Long run to Charlottenburg",
    waypoints: [[13.3777, 52.5163], [13.35, 52.52], [13.32, 52.523], [13.296, 52.521], [13.315, 52.517], [13.33, 52.514], [13.3777, 52.5163]],
  },
  {
    name: "Plänterwald",
    waypoints: [[13.47, 52.488], [13.485, 52.48], [13.475, 52.475], [13.462, 52.482], [13.47, 52.488]],
  },
  {
    name: "Hasenheide",
    waypoints: [[13.413, 52.485], [13.422, 52.484], [13.418, 52.48], [13.411, 52.4815], [13.413, 52.485]],
  },
  {
    name: "Gleisdreieck and Viktoriapark",
    waypoints: [[13.382, 52.488], [13.3745, 52.4975], [13.365, 52.5], [13.372, 52.492], [13.382, 52.488]],
  },
  {
    name: "Kreuzberg half",
    waypoints: [[13.3916, 52.4977], [13.404, 52.4805], [13.417, 52.474], [13.47, 52.488], [13.4458, 52.5019], [13.4183, 52.4956], [13.3916, 52.4977]],
  },
];

const haversine = ([lng1, lat1], [lng2, lat2]) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

const resample = (coords, spacing) => {
  const out = [coords[0]];
  let carry = 0;
  for (let i = 1; i < coords.length; i++) {
    const a = coords[i - 1];
    const b = coords[i];
    const seg = haversine(a, b);
    let d = spacing - carry;
    while (d <= seg) {
      const t = d / seg;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      d += spacing;
    }
    carry = seg - (d - spacing);
  }
  out.push(coords.at(-1));
  return out.map(([lng, lat]) => [Number(lng.toFixed(5)), Number(lat.toFixed(5))]);
};

const length = (coords) => coords.slice(1).reduce((sum, p, i) => sum + haversine(coords[i], p), 0);

const fetchRoute = async ({ name, waypoints }) => {
  const path = waypoints.map(([lng, lat]) => `${lng},${lat}`).join(";");
  const url = `https://api.mapbox.com/directions/v5/mapbox/walking/${path}?geometries=geojson&overview=full&access_token=${token}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: Mapbox returned ${res.status}`);
  const body = await res.json();
  const coords = body.routes?.[0]?.geometry?.coordinates;
  if (!coords?.length) throw new Error(`${name}: no route found`);
  const points = resample(coords, SPACING_M);
  return { name, distanceKm: Number((length(points) / 1000).toFixed(2)), points };
};

const routes = [];
for (const route of ROUTES) {
  const result = await fetchRoute(route);
  console.log(`${result.name}: ${result.distanceKm} km, ${result.points.length} points`);
  routes.push(result);
}

writeFileSync(resolve(root, "lib/demo-routes.json"), `${JSON.stringify(routes)}\n`);
console.log(`Wrote ${routes.length} routes to lib/demo-routes.json`);
