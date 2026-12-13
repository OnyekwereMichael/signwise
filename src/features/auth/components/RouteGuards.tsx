import { Navigate, Outlet, useLocation } from "react-router";
import { PageLoader } from "../../../components/ui/Spinner";
import { useAuth } from "../hooks/useAuth";
import { APP_HOME, LOGIN_PATH } from "../routes";

/** Only signed-in people get through. Everyone else goes to /login and comes back afterwards. */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to={LOGIN_PATH} replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Login and signup pages: signed-in people are sent on to the app instead. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from.startsWith("/") ? from : APP_HOME} replace />;
  }
  return <Outlet />;
}
