import { defineConfig } from "drizzle-kit";

// Offline schema-to-SQL generation. This file intentionally has no credentials.
export default defineConfig({
  schema: "./src/db/schema/index.js",
  out: "./drizzle",
  dialect: "postgresql",
  strict: true,
  verbose: true
});
