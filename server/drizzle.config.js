import { defineConfig } from "drizzle-kit";

// Schema-to-migration generation is offline. This config deliberately has no
// credentials so the build phase does not connect to Neon.
export default defineConfig({
  schema: "./src/db/schema/index.js",
  out: "./drizzle",
  dialect: "postgresql",
  strict: true,
  verbose: true
});
