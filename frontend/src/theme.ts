import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "accountable-theme";

type ThemeListener = () => void;

const listeners = new Set<ThemeListener>();

/** Read saved theme from localStorage, defaulting safely to light mode. */
export function readStoredTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function writeStoredTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write failures in restricted browser environments.
  }
}

/** Apply the given theme onto the root document element. */
export function applyThemeToDom(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
}

let currentTheme: Theme = readStoredTheme();
applyThemeToDom(currentTheme);

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** Synchronize in-memory theme and DOM attribute from localStorage. */
export function syncThemeFromStorage(): Theme {
  currentTheme = readStoredTheme();
  applyThemeToDom(currentTheme);
  notifyListeners();
  return currentTheme;
}

/** Persist and apply a specific theme ("light" or "dark"). */
export function setTheme(next: Theme): Theme {
  currentTheme = next;
  writeStoredTheme(next);
  applyThemeToDom(next);
  notifyListeners();
  return next;
}

/** Toggle between light mode and dark mode and persist the result. */
export function toggleTheme(): Theme {
  return setTheme(currentTheme === "dark" ? "light" : "dark");
}

function subscribe(listener: ThemeListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  return currentTheme;
}

/** Subscribe a React component to the active theme and toggle helper. */
export function useTheme(): {
  theme: Theme;
  setTheme: (next: Theme) => Theme;
  toggleTheme: () => Theme;
} {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    getSnapshot,
    () => "light",
  );
  return { theme, setTheme, toggleTheme };
}
