import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./src/test/global-setup.ts"],
    env: {
      DATABASE_URL: "./tmp/test.db",
      NODE_ENV: "test",
    },
  },
});
