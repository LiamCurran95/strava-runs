import type { AdapterAccountType } from "next-auth/adapters";
import {
  bigint,
  decimal,
  integer,
  jsonb,
  primaryKey,
  pgTable,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// --- NextAuth (Auth.js) required tables — schema matches @auth/drizzle-adapter's
// own Postgres reference schema exactly (table/column names are load-bearing). ---

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({ columns: [account.provider, account.providerAccountId] }),
  ]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

// --- App table (Wayfinder ticket #8: DB schema + polyline fidelity) ---

export const activities = pgTable(
  "activity",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stravaActivityId: bigint("stravaActivityId", { mode: "bigint" }).notNull(),
    type: text("type").notNull(), // "Run" | "TrailRun"
    name: text("name").notNull(),
    startedAt: timestamp("startedAt", { mode: "date" }).notNull(),
    distanceMeters: decimal("distanceMeters").notNull(),
    movingTimeSeconds: integer("movingTimeSeconds").notNull(),
    points: jsonb("points").$type<[number, number][]>().notNull(),
    source: text("source").$type<"summary" | "stream">().notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (activity) => [
    unique().on(activity.userId, activity.stravaActivityId),
  ]
);
