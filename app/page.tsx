import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { activities } from "@/db/schema";
import type { Run } from "@/lib/types";
import { signInStravaAction } from "@/app/actions";
import RunsMap from "@/components/RunsMap";

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    return (
      <main
        style={{
          display: "flex",
          height: "100vh",
          alignItems: "center",
          justifyContent: "center",
          background: "#282828",
        }}
      >
        <form action={signInStravaAction}>
          <button
            type="submit"
            style={{
              padding: "12px 24px",
              fontSize: 16,
              borderRadius: 8,
              border: "none",
              background: "#fe8019",
              color: "#282828",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Sign in with Strava
          </button>
        </form>
      </main>
    );
  }

  const rows = await db
    .select()
    .from(activities)
    .where(eq(activities.userId, session.user.id))
    .orderBy(activities.startedAt);

  const runs: Run[] = rows.map((row) => ({
    id: row.id,
    date: row.startedAt.toISOString().slice(0, 10),
    name: row.name,
    distanceKm: Number(row.distanceMeters) / 1000,
    points: row.points,
  }));

  return <RunsMap runs={runs} userName={session.user.name} />;
}
