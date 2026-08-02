import NextAuth, { type DefaultSession } from "next-auth";
import type { OAuthConfig } from "next-auth/providers";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { accounts, sessions, users, verificationTokens } from "@/db/schema";

// Strava isn't a built-in NextAuth provider — the token exchange and profile
// shape are custom, and per Wayfinder ticket #2's research, activity:read_all
// scope is required to see private activities/privacy-zone data.
type StravaProfile = {
  id: number;
  firstname: string;
  lastname: string;
  profile: string | null;
};

function stravaProvider(): OAuthConfig<StravaProfile> {
  return {
    id: "strava",
    name: "Strava",
    type: "oauth",
    authorization: {
      url: "https://www.strava.com/oauth/authorize",
      params: {
        scope: "read,activity:read_all",
        approval_prompt: "auto",
        response_type: "code",
      },
    },
    token: "https://www.strava.com/oauth/token",
    client: {
      // Strava's token endpoint expects client_id/client_secret in the POST
      // body, not the default HTTP Basic Auth header — without this, token
      // exchange fails with a non-2xx response from Strava.
      token_endpoint_auth_method: "client_secret_post",
    },
    userinfo: {
      url: "https://www.strava.com/api/v3/athlete",
      async request({ tokens }: { tokens: { access_token?: string } }) {
        const res = await fetch("https://www.strava.com/api/v3/athlete", {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        return res.json();
      },
    },
    profile(profile) {
      return {
        id: profile.id.toString(),
        name: `${profile.firstname} ${profile.lastname}`.trim(),
        email: null,
        image: profile.profile ?? null,
      };
    },
    clientId: process.env.STRAVA_CLIENT_ID,
    clientSecret: process.env.STRAVA_CLIENT_SECRET,
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "database" },
  providers: [stravaProvider()],
  trustHost: true,
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
});

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}
