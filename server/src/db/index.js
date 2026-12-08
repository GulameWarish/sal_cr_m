import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ssl: { rejectUnauthorized: true }
});

export const db = drizzle({ client: pool });

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.code ?? "UNKNOWN_DB_ERROR");
});
