import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { getValidAccessToken, listAthleteActivities, isTrackedRunType, toActivityRow } from "@/lib/strava";

// Manual, optional history backfill (per the destination — not automatic on login).
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  try {
    const accessToken = await getValidAccessToken(session.user.id);

    let imported = 0;
    let page = 1;
    const perPage = 100;
    while (true) {
      const batch = await listAthleteActivities(accessToken, { page, perPage });
      if (batch.length === 0) break;

      for (const activity of batch) {
        if (!isTrackedRunType(activity)) continue;
        const row = toActivityRow(activity, session.user.id);
        await db
          .insert(activities)
          .values(row)
          .onConflictDoUpdate({
            target: [activities.userId, activities.stravaActivityId],
            set: row,
          });
        imported++;
      }

      if (batch.length < perPage) break;
      page++;
    }

    return NextResponse.json({ imported });
  } catch (error) {
    console.error("Strava import failed:", error);
    return NextResponse.json({ error: "import failed" }, { status: 502 });
  }
}
