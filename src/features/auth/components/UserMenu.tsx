import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { displayName, signOut } from "../services/auth.service";

/** Shows who is signed in, with a sign-out button. Sits at the bottom of the app sidebar. */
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
    <div className="mt-3 border-t border-white/20 pt-3">
      <span className="mb-2 block truncate px-2.5 text-[13px] text-white/85" title={user.email}>
        {displayName(user)}
      </span>
      <button onClick={out} disabled={busy} className="w-full rounded-full border border-white/40 px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-white hover:text-pen focus-visible:outline-white disabled:opacity-60">
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
