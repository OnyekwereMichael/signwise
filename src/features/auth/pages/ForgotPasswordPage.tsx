import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import AuthLayout, { FormError, field, labelCls, primaryBtn } from "../components/AuthLayout";
import { SSpinner } from "../../../components/ui/Spinner";
import { sendPasswordReset } from "../services/auth.service";
import { LOGIN_PATH } from "../routes";
import { EMAIL_RE } from "../../../lib/waitlist";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    setError("");
    setBusy(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const back = <Link to={LOGIN_PATH} className="font-medium text-pen hover:underline">Back to sign in</Link>;

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle={`If an account exists for ${email.trim()}, a reset link is on its way.`} footer={back}>
        <p className="text-sm text-muted">The link opens a page where you can choose a new password.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a reset link." footer={back}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="email" className={labelCls}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className={field} />
        </div>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? <><SSpinner size={22} />Sending…</> : "Send reset link"}</button>
      </form>
    </AuthLayout>
  );
}
