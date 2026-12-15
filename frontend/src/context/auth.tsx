import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { login as apiLogin, register as apiRegister, fetchMe, updateUser } from "@/api/authApi";

export interface UserBrief {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  role: string;
  occupation?: string | null;
}

export interface AuthContextValue {
  user: UserBrief | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  signIn(login: string, password: string): Promise<void>;
  signUp(payload: { login: string; password: string; firstName: string; lastName: string; occupation?: string }): Promise<void>;
  signOut(): void;
  update(patch: Partial<UserBrief>): void;
  saveProfile(payload: { firstName?: string; lastName?: string; occupation?: string }): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "rb:user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserBrief | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as { id: string };
          const fresh = await fetchMe(saved.id);
          setUser(fresh);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  }, [user, loading]);

  const signIn = useCallback(async (login: string, password: string) => {
    const u = await apiLogin({ login, password });
    setUser(u);
  }, []);

  const signUp = useCallback(async (payload: { login: string; password: string; firstName: string; lastName: string; occupation?: string }) => {
    const u = await apiRegister(payload);
    setUser(u);
  }, []);

  const signOut = useCallback(() => setUser(null), []);
  const update = useCallback((p: Partial<UserBrief>) => setUser((u) => (u ? { ...u, ...p } : u)), []);

  const saveProfile = useCallback(async (payload: { firstName?: string; lastName?: string; occupation?: string }) => {
    if (!user) return;
    const updated = await updateUser(user.id, payload);
    setUser(updated);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === "admin",
      loading,
      signIn,
      signUp,
      signOut,
      update,
      saveProfile,
    }),
    [user, loading, signIn, signUp, signOut, update, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}