import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Browser tests start Chrome, which can be slow on a cold machine.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
