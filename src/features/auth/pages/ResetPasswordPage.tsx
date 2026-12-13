import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import AuthLayout, { FormError, labelCls, primaryBtn } from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { PageLoader, SSpinner } from "../../../components/ui/Spinner";
import { useAuth } from "../hooks/useAuth";
import { MIN_PASSWORD_LENGTH, updatePassword } from "../services/auth.service";
import { APP_HOME, FORGOT_PATH } from "../routes";

export default function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader />;
  // Opening the emailed link signs the user in; without it there's nothing to reset.
  if (!user) {
    return (
      <AuthLayout title="Link expired" subtitle="This reset link is invalid or has expired." footer={<Link to={FORGOT_PATH} className="font-medium text-pen hover:underline">Request a new link</Link>}>
        <Navigate to={FORGOT_PATH} replace />
      </AuthLayout>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (password !== confirm) return setError("The two passwords don't match.");
    setError("");
    setBusy(true);
    try {
      await updatePassword(password);
      navigate(APP_HOME, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div>
          <label htmlFor="password" className={labelCls}>New password</label>
          <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label htmlFor="confirm" className={labelCls}>Confirm password</label>
          <PasswordInput id="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <FormError message={error} />
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? <><SSpinner size={22} />Saving…</> : "Update password"}</button>
      </form>
    </AuthLayout>
  );
}
