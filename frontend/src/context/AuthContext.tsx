import { createContext, useContext, useState, type ReactNode } from "react";
import { BarberAuthApi } from "../api/endpoints";

interface AuthContextValue {
  username: string | null;
  businessName: string | null;
  slug: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "barberia_admin_token";
const USERNAME_KEY = "barberia_admin_username";
const BUSINESS_NAME_KEY = "barberia_admin_business_name";
const SLUG_KEY = "barberia_admin_slug";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(localStorage.getItem(USERNAME_KEY));
  const [businessName, setBusinessName] = useState<string | null>(localStorage.getItem(BUSINESS_NAME_KEY));
  const [slug, setSlug] = useState<string | null>(localStorage.getItem(SLUG_KEY));

  async function login(user: string, password: string) {
    const response = await BarberAuthApi.login(user, password);
    localStorage.setItem(TOKEN_KEY, response.data.token);
    localStorage.setItem(USERNAME_KEY, response.data.username);
    localStorage.setItem(BUSINESS_NAME_KEY, response.data.businessName);
    localStorage.setItem(SLUG_KEY, response.data.slug);
    setUsername(response.data.username);
    setBusinessName(response.data.businessName);
    setSlug(response.data.slug);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    localStorage.removeItem(BUSINESS_NAME_KEY);
    localStorage.removeItem(SLUG_KEY);
    setUsername(null);
    setBusinessName(null);
    setSlug(null);
  }

  return (
    <AuthContext.Provider value={{ username, businessName, slug, isAuthenticated: !!username, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
