import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

if (!process.env.DATABASE_URL_DIRECT) {
  console.error("DATABASE_URL_DIRECT is blank. Migration apply is deferred until final Neon integration.");
  process.exit(2);
}
const pool = new Pool({
  connectionString: process.env.DATABASE_URL_DIRECT,
  max: 1,
  connectionTimeoutMillis: 10000,
  ssl: { rejectUnauthorized: true }
});
try {
  await migrate(drizzle({ client: pool }), { migrationsFolder: "./drizzle" });
  console.log("Database migrations applied successfully.");
} catch (error) {
  console.error("Migration failed:", error.code ?? error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
