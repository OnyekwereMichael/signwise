import { createContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  /** True until we know whether someone is signed in. Guards wait for this. */
  loading: boolean;
  /** True right after the user opens a password-reset email link. */
  recovering: boolean;
}

export const AuthContext = createContext<AuthContextType | null>(null);
