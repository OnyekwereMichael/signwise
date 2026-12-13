import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import AuthLayout, { FormError, field, labelCls, primaryBtn } from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { SSpinner } from "../../../components/ui/Spinner";
import GoogleButton from "../components/GoogleButton";
import { signIn } from "../services/auth.service";
import { FORGOT_PATH, SIGNUP_PATH } from "../routes";
import { EMAIL_RE } from "../../../lib/waitlist";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      // PublicOnlyRoute sees the new session and redirects to the app.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={<>New to Signwise? <Link to={SIGNUP_PATH} className="font-medium text-pen hover:underline">Create an account</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className={labelCls}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className={field} />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium text-ink">Password</label>
            <Link to={FORGOT_PATH} className="text-sm text-pen hover:underline">Forgot password?</Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? <><SSpinner size={22} />Signing in…</> : "Sign in"}</button>
        <GoogleButton onError={setError} disabled={busy} />
      </form>
    </AuthLayout>
  );
}
