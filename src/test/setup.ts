/**
 * @fileoverview Shared Vitest setup loading jest-dom matchers and cleaning up
 * mounted React components and localStorage between tests.
 */
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom does not implement window.scrollTo.
window.scrollTo = vi.fn();

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});
