import { create } from "zustand";

import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  isThemeId,
  type ThemeId,
} from "@/config/themes";

type ThemeState = {
  /** The currently active theme. */
  theme: ThemeId;
  /** Apply a theme: updates <html data-theme>, persists it, and notifies subscribers. */
  setTheme: (id: ThemeId) => void;
};

/** Read the persisted theme on the client; falls back to the default on the server. */
function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeId(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/**
 * Theme store. The initial `data-theme` is applied before paint by the inline
 * script in the root layout (no flash of the wrong theme); this store keeps
 * the React tree in sync and handles changes made via the theme picker.
 */
export const useTheme = create<ThemeState>((set) => ({
  theme: readStoredTheme(),
  setTheme: (id) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, id);
      } catch {
        // localStorage unavailable (private mode / disabled) — apply for this session only.
      }
      document.documentElement.dataset.theme = id;
    }
    set({ theme: id });
  },
}));
