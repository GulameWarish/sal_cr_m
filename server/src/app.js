import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { databaseConfigured, pool } from "./db/index.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: env.WEB_ORIGIN,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "1mb" }));

app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false
}));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "salon-crm-api",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/health/database", async (_req, res) => {
  if (!databaseConfigured || !pool) {
    return res.status(200).json({
      status: "not_configured",
      message: "Database integration is scheduled for the final phase."
    });
  }

  try {
    const result = await pool.query(
      "SELECT current_database() AS database, NOW() AS server_time"
    );
    return res.status(200).json({
      status: "ok",
      database: result.rows[0].database,
      serverTime: result.rows[0].server_time
    });
  } catch (error) {
    console.error("Database health check failed:", error.code ?? "UNKNOWN_DB_ERROR");
    return res.status(503).json({
      status: "error",
      message: "Database connection failed. Check the server environment configuration."
    });
  }
});

app.use((_req, res) => {
  res.status(404).json({
    error: { code: "ROUTE_NOT_FOUND", message: "The requested API route does not exist." }
  });
});

app.use((error, _req, res, _next) => {
  console.error("Unhandled API error:", error?.message ?? "Unknown error");
  res.status(500).json({
    error: { code: "INTERNAL_SERVER_ERROR", message: "Something went wrong. Please try again later." }
  });
});
