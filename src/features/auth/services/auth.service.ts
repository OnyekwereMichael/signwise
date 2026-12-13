import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase";
import { APP_HOME } from "../routes";

/** The one place the app talks to Supabase Auth. Components never import the client for auth. */

function client() {
  if (!supabase) {
    throw new Error("Sign-in isn't configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and restart the dev server.");
  }
  return supabase;
}

/** Turns Supabase's technical messages into something a person can act on. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Check them and try again.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. We sent you a link when you signed up.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Try signing in instead.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("password") && m.includes("characters")) return "Your password needs at least 8 characters.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the server. Check your connection and try again.";
  return message;
}

async function run<R extends { error: { message: string } | null }>(fn: () => Promise<R>): Promise<R> {
  const res = await fn();
  if (res.error) throw new Error(friendly(res.error.message));
  return res;
}

export const MIN_PASSWORD_LENGTH = 8;

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(cb: (event: AuthChangeEvent, session: Session | null) => void) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(cb);
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string) {
  await run(() => client().auth.signInWithPassword({ email, password }));
}

/** Returns true when the project requires the user to confirm their email before signing in. */
export async function signUp(fullName: string, email: string, password: string): Promise<{ needsConfirmation: boolean }> {
  const { data } = await run(() =>
    client().auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/login` },
    })
  );
  // Supabase returns an empty identities list (instead of an error) when the email is already taken.
  if (data.user && data.user.identities?.length === 0) {
    throw new Error(friendly("User already registered"));
  }
  return { needsConfirmation: !data.session };
}

/** Sends the browser to Google. After approval, Supabase returns the person to the app, already signed in. */
export async function signInWithGoogle() {
  await run(() =>
    client().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${APP_HOME}`, queryParams: { prompt: "select_account" } },
    })
  );
}

export async function signOut() {
  await run(() => client().auth.signOut());
}

export async function sendPasswordReset(email: string) {
  await run(() => client().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }));
}

export async function updatePassword(password: string) {
  await run(() => client().auth.updateUser({ password }));
}

export function displayName(user: User | null): string {
  const name = user?.user_metadata?.full_name;
  return typeof name === "string" && name.trim() ? name.trim() : user?.email?.split("@")[0] ?? "";
}
