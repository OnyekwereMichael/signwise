import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import AuthLayout, { FormError, field, labelCls, primaryBtn } from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { SSpinner } from "../../../components/ui/Spinner";
import GoogleButton from "../components/GoogleButton";
import { MIN_PASSWORD_LENGTH, signUp } from "../services/auth.service";
import { LOGIN_PATH } from "../routes";
import { EMAIL_RE } from "../../../lib/waitlist";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Tell us your name.");
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    setError("");
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp(name.trim(), email.trim(), password);
      if (needsConfirmation) setSentTo(email.trim());
      // Otherwise a session exists already and PublicOnlyRoute redirects to the app.
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a confirmation link to ${sentTo}. Open it, then sign in.`}>
        <Link to={LOGIN_PATH} className={primaryBtn}>Go to sign in</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start reading contracts the careful way."
      footer={<>Already have an account? <Link to={LOGIN_PATH} className="font-medium text-pen hover:underline">Sign in</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="name" className={labelCls}>Full name</label>
          <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="email" className={labelCls}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className={field} />
        </div>
        <div>
          <label htmlFor="password" className={labelCls}>Password</label>
          <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} />
        </div>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? <><SSpinner size={22} />Creating account…</> : "Create account"}</button>
        <GoogleButton onError={setError} disabled={busy} />
        <p className="text-center text-[13px] text-muted">By creating an account you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy notice</Link>.</p>
      </form>
    </AuthLayout>
  );
}
