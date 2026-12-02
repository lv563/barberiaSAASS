import { createContext, useContext, useState, type ReactNode } from "react";
import { SuperAdminAuthApi } from "../api/endpoints";

interface SuperAdminAuthContextValue {
  username: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const SuperAdminAuthContext = createContext<SuperAdminAuthContextValue | undefined>(undefined);

const TOKEN_KEY = "barberia_superadmin_token";
const USERNAME_KEY = "barberia_superadmin_username";

export function SuperAdminAuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(localStorage.getItem(USERNAME_KEY));

  async function login(user: string, password: string) {
    const response = await SuperAdminAuthApi.login(user, password);
    localStorage.setItem(TOKEN_KEY, response.data.token);
    localStorage.setItem(USERNAME_KEY, response.data.username);
    setUsername(response.data.username);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    setUsername(null);
  }

  return (
    <SuperAdminAuthContext.Provider value={{ username, isAuthenticated: !!username, login, logout }}>
      {children}
    </SuperAdminAuthContext.Provider>
  );
}

export function useSuperAdminAuth() {
  const ctx = useContext(SuperAdminAuthContext);
  if (!ctx) throw new Error("useSuperAdminAuth debe usarse dentro de SuperAdminAuthProvider");
  return ctx;
}
