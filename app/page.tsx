import { auth } from "@/auth";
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

  return <RunsMap userName={session.user.name} />;
}
