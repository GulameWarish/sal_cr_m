import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";

// Database connectivity is intentionally optional during feature development.
// No network connection is opened until DATABASE_URL is supplied.
export const databaseConfigured = Boolean(env.DATABASE_URL);

export const pool = databaseConfigured
  ? new Pool({
      connectionString: env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: { rejectUnauthorized: true }
    })
  : null;

export const db = pool ? drizzle({ client: pool }) : null;

pool?.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.code ?? "UNKNOWN_DB_ERROR");
});
