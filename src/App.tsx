import AppRoutes from "./components/layout/AppRoutes";
import { WaitlistProvider } from "./context/WaitlistContext";
import { AuthProvider } from "./features/auth";

export default function App() {
  return (
    <AuthProvider>
      <WaitlistProvider>
        <AppRoutes />
      </WaitlistProvider>
    </AuthProvider>
  );
}
