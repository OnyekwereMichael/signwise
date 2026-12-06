import { Routes, Route } from "react-router";
import AdminDashboard from "../../pages/Admin";
import Home from "../../pages/Home";
import Landing from "../../pages/Landing";
import Waitlist from "../../pages/Waitlist";
import NotFound from "../../pages/Results";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/waitlist" element={<Waitlist />} />
      <Route path="/" element={<Home />} />
      {/* Catch-all route for 404 pages */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
