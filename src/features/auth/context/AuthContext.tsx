import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AuthContext } from "./auth-context";
import { getSession, onAuthChange } from "../services/auth.service";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    let active = true;
    getSession().then((s) => {
      if (!active) return;
      setSession(s);
      setLoading(false);
    });
    const off = onAuthChange((event, s) => {
      setSession(s);
      setLoading(false);
      setRecovering(event === "PASSWORD_RECOVERY");
    });
    return () => {
      active = false;
      off();
    };
  }, []);

  const value = useMemo(() => ({ user: session?.user ?? null, session, loading, recovering }), [session, loading, recovering]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
