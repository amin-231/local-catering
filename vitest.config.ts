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
      VITE_FIREBASE_API_KEY: "test-api-key",
      VITE_FIREBASE_AUTH_DOMAIN: "demo-test.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "demo-test",
      VITE_FIREBASE_STORAGE_BUCKET: "demo-test.appspot.com",
      VITE_FIREBASE_MESSAGING_SENDER_ID: "000000000000",
      VITE_FIREBASE_APP_ID: "1:000000000000:web:0000000000000000000000",
    },
  },
});
