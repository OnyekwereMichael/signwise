import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { displayName, signOut } from "../services/auth.service";

/** Shows who is signed in, with a sign-out button. Used in the app header. */
export default function UserMenu() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function out() {
    setBusy(true);
    try {
      await signOut();
    } finally {
      setBusy(false);
      navigate("/", { replace: true });
    }
  }

  if (!user) return null;
  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-[140px] truncate text-[13px] text-muted lg:inline" title={user.email}>
        {displayName(user)}
      </span>
      <button onClick={out} disabled={busy} className="rounded-full border border-field px-3.5 py-2 text-[13px] font-medium text-ink transition hover:border-ink disabled:opacity-60">
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
