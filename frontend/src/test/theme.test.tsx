import { MemoryRouter } from "react-router-dom";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Layout } from "../components/Layout";
import {
  THEME_STORAGE_KEY,
  readStoredTheme,
  setTheme,
  syncThemeFromStorage,
  toggleTheme,
} from "../theme";

function installMemoryStorage() {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: storage,
  });
  return storage;
}

describe("theme state and Layout toggle", () => {
  beforeEach(() => {
    installMemoryStorage();
    setTheme("light");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("defaults to light mode when storage is empty or unavailable", () => {
    window.localStorage.clear();
    expect(readStoredTheme()).toBe("light");
    expect(syncThemeFromStorage()).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem() {
          throw new DOMException("Blocked", "SecurityError");
        },
        setItem() {
          throw new DOMException("Blocked", "SecurityError");
        },
      },
    });
    expect(readStoredTheme()).toBe("light");
    expect(() => setTheme("dark")).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("toggles synchronously, persists to localStorage, and restores saved dark mode", () => {
    expect(toggleTheme()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    expect(toggleTheme()).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(syncThemeFromStorage()).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("renders Dark mode in Layout when light and switches to Light mode when toggled", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Layout headerAction={<button type="button">View pipeline</button>}>
          <div>Page content</div>
        </Layout>
      </MemoryRouter>,
    );

    const toggle = screen.getByRole("button", { name: "Dark mode" });
    expect(toggle).toHaveTextContent("Dark mode");
    expect(document.documentElement.dataset.theme).toBe("light");

    await user.click(toggle);
    expect(
      screen.getByRole("button", { name: "Light mode" }),
    ).toHaveTextContent("Light mode");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });
});
