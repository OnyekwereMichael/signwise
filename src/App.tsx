import AppRoutes from "./components/layout/AppRoutes";
import { WaitlistProvider } from "./context/WaitlistContext";

export default function App() {
  return (
    <WaitlistProvider>
      <AppRoutes />
    </WaitlistProvider>
  );
}