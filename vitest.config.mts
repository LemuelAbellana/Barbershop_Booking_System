import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
    passWithNoTests: true,
    // Starting the in-memory Postgres takes seconds.
    hookTimeout: 60_000,
    // Long click-through tests need more than 5 seconds on a busy computer.
    testTimeout: 20_000,
  },
});
