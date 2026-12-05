"use client";

import { useUser } from "@auth0/nextjs-auth0";

export const useAuth = () => {
  const { user, isLoading } = useUser();

  // Logout: hand off to Auth0's logout endpoint, which clears the session
  // cookie and redirects back to the app (the login page).
  const logout = () => {
    try {
      window.location.href = "/auth/logout";
      return true;
    } catch (error) {
      console.error("Logout error:", error);
      return false;
    }
  };

  return {
    isAuthenticated: !!user,
    user,
    isLoading,
    logout,
  };
};
