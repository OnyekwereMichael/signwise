import { useState } from "react";
import { SSpinner } from "../../../components/ui/Spinner";
import { signInWithGoogle } from "../services/auth.service";

/** "Or" divider plus a Continue with Google button. Used under the sign-in and sign-up forms. */
export default function GoogleButton({ onError, disabled }: { onError: (message: string) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function go() {
    onError("");
    setBusy(true);
    try {
      // The browser leaves for Google here; we only come back below if something fails.
      await signInWithGoogle();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Couldn't start Google sign-in. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <div className="my-6 flex items-center gap-4 text-sm text-muted" role="separator" aria-label="or">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        onClick={go}
        disabled={busy || disabled}
        className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-field bg-white px-6 text-[1.0625rem] font-medium text-ink transition hover:border-ink hover:bg-page active:translate-y-px disabled:cursor-progress disabled:opacity-70"
      >
        {busy ? (
          <>
            <span className="text-pen"><SSpinner size={22} /></span>
            Connecting to Google…
          </>
        ) : (
          <>
            <GoogleLogo />
            Continue with Google
          </>
        )}
      </button>
    </>
  );
}

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}
