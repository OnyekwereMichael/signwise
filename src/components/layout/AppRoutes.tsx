import { Routes, Route, Navigate } from "react-router";
import AdminDashboard from "../../pages/Admin";
import Home from "../../pages/Home";
import Landing from "../../pages/Landing";
import { PrivacyPage, TermsPage } from "../../pages/Legal";
import Waitlist from "../../pages/Waitlist";
import NotFound from "../../pages/Results";
import {
  ProtectedRoute,
  PublicOnlyRoute,
  LoginPage,
  SignupPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  APP_HOME,
  LOGIN_PATH,
  SIGNUP_PATH,
  FORGOT_PATH,
  RESET_PATH,
} from "../../features/auth";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/landing" element={<Navigate to="/" replace />} />
      <Route path="/waitlist" element={<Waitlist />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path={RESET_PATH} element={<ResetPasswordPage />} />

      {/* Only for signed-out visitors */}
      <Route element={<PublicOnlyRoute />}>
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route path={SIGNUP_PATH} element={<SignupPage />} />
        <Route path={FORGOT_PATH} element={<ForgotPasswordPage />} />
      </Route>

      {/* Only for signed-in users */}
      <Route element={<ProtectedRoute />}>
        <Route path={APP_HOME} element={<Home />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
