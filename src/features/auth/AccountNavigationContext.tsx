"use client";
import { createContext, useContext, type ReactNode } from "react";

const AccountNavigationContext = createContext(false);
export function AccountNavigationProvider({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  return <AccountNavigationContext.Provider value={allowed}>{children}</AccountNavigationContext.Provider>;
}
export function useAccountNavigation() { return useContext(AccountNavigationContext); }
