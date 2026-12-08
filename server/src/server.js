import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";

const server = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Salon CRM API running at http://localhost:${env.PORT}`);
  console.log(pool ? "Database: configured" : "Database: deferred until final integration phase");
});

async function shutdown(signal) {
  console.log(`${signal} received. Closing API server...`);
  server.close(async (error) => {
    if (error) {
      console.error("HTTP server shutdown error:", error.message);
      process.exitCode = 1;
    }

    try {
      await pool?.end();
      if (pool) console.log("Database pool closed.");
    } catch (dbError) {
      console.error("Database pool shutdown error:", dbError.message);
      process.exitCode = 1;
    }

    process.exit();
  });

  setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10_000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
