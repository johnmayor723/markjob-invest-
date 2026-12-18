import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native";
import { api, refreshSession, tokens } from "./api";
import { store } from "./storage";

export type Role = "INVESTOR" | "MARKETER" | "STAFF" | "MANAGER" | "ADMIN";
export interface User {
  id: string; email: string; phone: string; firstName: string; lastName: string; role: Role; kycStatus: string;
  referralCode: string; phoneVerified?: boolean; address?: string | null; nextOfKinName?: string | null; nextOfKinPhone?: string | null;
}
type Tokens = { user: User; accessToken: string; refreshToken: string };

export const homeFor = (role?: Role) =>
  role === "ADMIN" || role === "MANAGER" ? "/office" : role === "MARKETER" || role === "STAFF" ? "/sales" : "/client";

interface Ctx {
  ready: boolean;
  user: User | null;
  /** A saved session exists but the app is locked behind biometrics */
  locked: boolean;
  biometrics: { available: boolean; enabled: boolean };
  signIn(email: string, password: string): Promise<User>;
  signUp(body: Record<string, string>): Promise<User>;
  marketerApply(body: Record<string, string>): Promise<User>;
  signOut(): Promise<void>;
  reload(): Promise<User | null>;
  unlock(): Promise<boolean>;
  setBiometrics(on: boolean): Promise<void>;
}
const AuthContext = createContext<Ctx | null>(null);

async function biometricsAvailable() {
  if (Platform.OS === "web") return false;
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [locked, setLocked] = useState(false);
  const [bio, setBio] = useState({ available: false, enabled: false });

  const reload = useCallback(async () => {
    try {
      const { user } = await api<{ user: User }>("/v1/auth/me");
      setUser(user);
      return user;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    tokens.onSignedOut(() => { setUser(null); setLocked(false); });
    (async () => {
      const available = await biometricsAvailable();
      const enabled = (await store.get("mj_bio")) === "1";
      setBio({ available, enabled });
      if (await tokens.load()) {
        if (available && enabled) setLocked(true);
        else if (await refreshSession()) await reload();
      }
      setReady(true);
    })();
  }, [reload]);

  const value = useMemo<Ctx>(() => ({
    ready, user, locked, biometrics: bio,
    async signIn(email, password) {
      const t = await api<Tokens>("/v1/auth/login", { json: { email, password }, auth: false });
      await tokens.save(t); setUser(t.user); setLocked(false);
      return t.user;
    },
    async signUp(body) {
      const t = await api<Tokens>("/v1/auth/register", { json: body, auth: false });
      await tokens.save(t); setUser(t.user);
      return t.user;
    },
    async marketerApply(body) {
      const t = await api<Tokens>("/v1/marketers/apply", { json: body, auth: false });
      await tokens.save(t); setUser(t.user);
      return t.user;
    },
    async signOut() {
      const rt = await tokens.load();
      if (rt) await api("/v1/auth/logout", { json: { refreshToken: rt }, auth: false }).catch(() => undefined);
      await tokens.clear(); setUser(null); setLocked(false);
    },
    reload,
    async unlock() {
      const r = await LocalAuthentication.authenticateAsync({ promptMessage: "Unlock Markjob", cancelLabel: "Use password" });
      if (!r.success) return false;
      if (!(await refreshSession())) { setLocked(false); return false; }
      await reload(); setLocked(false);
      return true;
    },
    async setBiometrics(on) {
      if (on) {
        const r = await LocalAuthentication.authenticateAsync({ promptMessage: "Turn on biometric unlock" });
        if (!r.success) return;
      }
      await store.set("mj_bio", on ? "1" : "0");
      setBio((b) => ({ ...b, enabled: on }));
    },
  }), [ready, user, locked, bio, reload]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
