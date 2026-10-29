import { BrowserRouter, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import SiteMonitoring from "./pages/SiteMonitoring";
import HazardDetection from "./pages/HazardDetection";
import RiskAnalytics from "./pages/RiskAnalytics";
import Compliance from "./pages/Compliance";
import Agents from "./pages/Agents";
import Reports from "./pages/Reports";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />

          <Route path="/site-monitoring" element={<SiteMonitoring />} />

          <Route path="/hazard-detection" element={<HazardDetection />} />

          <Route path="/risk-analytics" element={<RiskAnalytics />} />

          <Route path="/compliance" element={<Compliance />} />

          <Route path="/agents" element={<Agents />} />

          <Route path="/reports" element={<Reports />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
