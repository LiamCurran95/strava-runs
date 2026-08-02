import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Pooled connection for runtime queries (serverless-safe); migrations use
// the direct/unpooled URL via drizzle.config.ts instead.
const pool = new Pool({ connectionString: process.env.POSTGRES_URL });
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
