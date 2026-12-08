import { Router } from "express";
import { sql } from "drizzle-orm";
import { db, databaseConfigured, pool } from "../../db/index.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  res.json({
    status: "ok",
    service: "salon-crm-api",
    databaseConfigured,
    timestamp: new Date().toISOString()
  });
});

healthRouter.get("/database", async (_req, res) => {
  if (!databaseConfigured || !db || !pool) {
    return res.json({ status: "not_configured", message: "Database integration is deferred until the final phase." });
  }
  try {
    const result = await pool.query("SELECT current_database() AS database, NOW() AS server_time");
    return res.json({ status: "ok", database: result.rows[0].database, serverTime: result.rows[0].server_time });
  } catch (error) {
    console.error("Database health check failed:", error.code ?? "UNKNOWN_DB_ERROR");
    return res.status(503).json({ status: "error", message: "Database connection failed." });
  }
});
