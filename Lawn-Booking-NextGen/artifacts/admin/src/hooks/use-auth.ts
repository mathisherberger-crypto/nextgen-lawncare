import { useState, useContext, createContext, createElement } from "react";

const AUTH_KEY = "nlc_admin_auth";
const ADMIN_USERNAME = "Admin";
const ADMIN_PASSWORD = "Leeroad26";

interface AuthState {
  loggedIn: boolean;
  username: string | null;
}

interface AuthContextValue {
  auth: AuthState;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

function getStoredAuth(): AuthState {
  try {
    const raw = sessionStorage.getItem(AUTH_KEY);
    if (!raw) return { loggedIn: false, username: null };
    return JSON.parse(raw) as AuthState;
  } catch {
    return { loggedIn: false, username: null };
  }
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(getStoredAuth);

  const login = (username: string, password: string): boolean => {
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      const state: AuthState = { loggedIn: true, username };
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(state));
      setAuth(state);
      return true;
    }
    return false;
  };

  const logout = () => {
    sessionStorage.removeItem(AUTH_KEY);
    setAuth({ loggedIn: false, username: null });
  };

  return createElement(AuthContext.Provider, { value: { auth, login, logout } }, children);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
