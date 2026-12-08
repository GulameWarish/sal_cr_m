import "dotenv/config";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is blank. Neon is intentionally deferred until final integration.");
  process.exit(2);
}
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 10000,
  ssl: { rejectUnauthorized: true }
});
try {
  const result = await pool.query("SELECT current_database() AS database, current_timestamp AS server_time");
  console.log({ connected: true, database: result.rows[0].database, serverTime: result.rows[0].server_time });
} catch (error) {
  console.error("Database check failed:", error.code ?? "UNKNOWN_DB_ERROR");
  process.exitCode = 1;
} finally {
  await pool.end();
}
