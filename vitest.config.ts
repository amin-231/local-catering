/**
 * @fileoverview Vitest configuration enabling jsdom, setup matchers, and a
 * predictable test admin email env variable.
 */
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
    env: {
      VITE_ADMIN_EMAIL: "admin@test.com",
    },
  },
});
