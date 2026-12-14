import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// Recharts and dnd-kit measure elements, which jsdom can't do.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// A fixed "today" for date tests: Monday, Dec 14, 2026, 10:00 AM local time.
export const TODAY = new Date(2026, 11, 14, 10, 0, 0);

beforeEach(() => {
  vi.useFakeTimers({ now: TODAY, toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});
