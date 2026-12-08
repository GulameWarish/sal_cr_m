import { databaseConfigured } from "../db/index.js";

export function requireDatabase(_req, res, next) {
  if (!databaseConfigured) {
    return res.status(503).json({
      error: {
        code: "DATABASE_NOT_CONFIGURED",
        message: "This feature requires the final database integration phase."
      }
    });
  }
  next();
}
