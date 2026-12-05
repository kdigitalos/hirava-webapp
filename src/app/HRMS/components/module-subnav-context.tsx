"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ModuleSubnavContextValue = {
  /** When true, the active module's subnav panel is hidden on desktop (`lg`+). */
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggle: () => void;
};

const ModuleSubnavContext = createContext<ModuleSubnavContextValue | null>(null);

/**
 * Shares the "is the module subnav collapsed" flag between the global icon
 * rail (which toggles it) and each module's subnav panel (which reads it),
 * so clicking the active module's rail icon a second time closes the panel.
 */
export function ModuleSubnavProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const toggle = useCallback(() => setCollapsed((c) => !c), []);
  const value = useMemo(
    () => ({ collapsed, setCollapsed, toggle }),
    [collapsed, toggle],
  );
  return (
    <ModuleSubnavContext.Provider value={value}>
      {children}
    </ModuleSubnavContext.Provider>
  );
}

/** Safe to call outside the provider — returns an expanded, no-op fallback. */
export function useModuleSubnav(): ModuleSubnavContextValue {
  return (
    useContext(ModuleSubnavContext) ?? {
      collapsed: false,
      setCollapsed: () => {},
      toggle: () => {},
    }
  );
}
