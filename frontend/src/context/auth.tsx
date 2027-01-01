import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  login as apiLogin,
  register as apiRegister,
  verifyCode as apiVerifyCode,
  fetchMe,
  updateUser,
} from "@/api/authApi";
import i18n from "@/i18n";

export interface UserBrief {
  id: string;
  login: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  occupation?: string | null;
  locale?: string;
  theme?: string;
  emailVerified?: boolean;
}

export interface AuthContextValue {
  user: UserBrief | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  signIn(login: string, password: string): Promise<void>;
  signUp(payload: { login: string; email: string; password: string; firstName: string; lastName: string; occupation?: string }): Promise<{ pendingId: string; email: string }>;
  verifyCode(pendingId: string, code: string): Promise<void>;
  signOut(): void;
  update(patch: Partial<UserBrief>): void;
  saveProfile(payload: { firstName?: string; lastName?: string; occupation?: string; locale?: string; theme?: string }): Promise<void>;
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
          if (fresh.locale) i18n.changeLanguage(fresh.locale);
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
    if (u.locale) i18n.changeLanguage(u.locale);
  }, []);

  const signUp = useCallback(async (payload: { login: string; email: string; password: string; firstName: string; lastName: string; occupation?: string }) => {
    return await apiRegister(payload);
  }, []);

  const verifyCode = useCallback(async (pendingId: string, code: string) => {
    const u = await apiVerifyCode(pendingId, code);
    setUser(u);
    if (u.locale) i18n.changeLanguage(u.locale);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    i18n.changeLanguage("ru");
  }, []);

  const update = useCallback((p: Partial<UserBrief>) => setUser((u) => (u ? { ...u, ...p } : u)), []);

  const saveProfile = useCallback(async (payload: { firstName?: string; lastName?: string; occupation?: string; locale?: string; theme?: string }) => {
    if (!user) return;
    const updated = await updateUser(user.id, payload);
    setUser(updated);
    if (updated.locale) i18n.changeLanguage(updated.locale);
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === "admin",
      loading,
      signIn,
      signUp,
      verifyCode,
      signOut,
      update,
      saveProfile,
    }),
    [user, loading, signIn, signUp, verifyCode, signOut, update, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}