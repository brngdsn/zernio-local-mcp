import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.e2e.test.ts"],
    exclude: ["src/**/*.int.test.ts", "node_modules/**", "dist/**"],
    testTimeout: 15_000,
    hookTimeout: 15_000,
  },
});
