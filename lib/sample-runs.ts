// PROTOTYPE DATA — fake runs standing in for real Strava activities.
// Not persisted anywhere; just enough shape (id, date, lng/lat polyline) to render.

export type SampleRun = {
  id: string;
  date: string; // ISO date
  name: string;
  distanceKm: number;
  points: [number, number][]; // [lng, lat]
};

// Dublin-ish center; each run is a wobbly loop so routes look distinct on the map.
const CENTER: [number, number] = [-6.2603, 53.3498];

function loop(
  seed: number,
  radiusKm: number,
  pointCount: number,
  centerOffset: [number, number] = [0, 0]
): [number, number][] {
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.32 * Math.cos((CENTER[1] * Math.PI) / 180);
  const pts: [number, number][] = [];
  for (let i = 0; i <= pointCount; i++) {
    const t = (i / pointCount) * Math.PI * 2;
    const wobble = 1 + 0.25 * Math.sin(seed + t * 3) + 0.1 * Math.sin(seed * 2 + t * 7);
    const r = radiusKm * wobble;
    const lng = CENTER[0] + centerOffset[0] + (r * Math.cos(t)) / kmPerDegLng;
    const lat = CENTER[1] + centerOffset[1] + (r * Math.sin(t)) / kmPerDegLat;
    pts.push([lng, lat]);
  }
  return pts;
}

export const sampleRuns: SampleRun[] = [
  { id: "r1", date: "2025-05-03", name: "Easy loop", distanceKm: 5.2, points: loop(1, 1.1, 40) },
  { id: "r2", date: "2025-06-14", name: "Long Sunday run", distanceKm: 12.8, points: loop(2, 2.4, 60, [0.01, -0.005]) },
  { id: "r3", date: "2025-07-02", name: "Lunch 5k", distanceKm: 5.0, points: loop(3, 0.9, 30, [-0.008, 0.006]) },
  { id: "r4", date: "2025-08-21", name: "Hill repeats", distanceKm: 8.4, points: loop(4, 1.6, 50, [0.015, 0.01]) },
  { id: "r5", date: "2025-10-05", name: "Trail loop", distanceKm: 10.1, points: loop(5, 2.0, 55, [-0.02, -0.012]) },
  { id: "r6", date: "2025-11-19", name: "Rainy recovery jog", distanceKm: 4.6, points: loop(6, 0.8, 28, [0.006, -0.018]) },
  { id: "r7", date: "2026-01-08", name: "New year 10k", distanceKm: 10.0, points: loop(7, 1.9, 48, [-0.012, 0.014]) },
  { id: "r8", date: "2026-03-15", name: "Tempo run", distanceKm: 7.3, points: loop(8, 1.3, 42, [0.02, 0.002]) },
  { id: "r9", date: "2026-05-02", name: "Long build", distanceKm: 15.6, points: loop(9, 2.8, 70, [-0.025, 0.008]) },
  { id: "r10", date: "2026-06-27", name: "Track intervals", distanceKm: 6.1, points: loop(10, 1.0, 36, [0.01, 0.02]) },
  { id: "r11", date: "2026-07-20", name: "Evening jog", distanceKm: 5.5, points: loop(11, 1.2, 38, [-0.005, -0.02]) },
].sort((a, b) => a.date.localeCompare(b.date));

export const availableYears = Array.from(
  new Set(sampleRuns.map((r) => r.date.slice(0, 4)))
).sort();
