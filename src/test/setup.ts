import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

afterEach(() => {
  cleanup();
  // The pre-rework tests replace localStorage with a stub that has no clear().
  localStorage.clear?.();
  vi.restoreAllMocks();
});
