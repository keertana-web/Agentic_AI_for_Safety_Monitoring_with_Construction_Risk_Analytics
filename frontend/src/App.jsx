// import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// import DashboardLayout from "./layouts/DashboardLayout";

// import Dashboard from "./pages/Dashboard";
// import SiteMonitoring from "./pages/SiteMonitoring";
// import HazardDetection from "./pages/HazardDetection";
// import RiskAnalytics from "./pages/RiskAnalytics";
// import Compliance from "./pages/Compliance";
// import Agents from "./pages/Agents";
// import Reports from "./pages/Reports";
// import Insurance from "./pages/Insurance";

// import Login from "./pages/Login";
// import Register from "./pages/Register";
// import ProtectedRoute from "./components/ProtectedRoute";

// export default function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         {/* Public routes */}
//         <Route path="/login" element={<Login />} />
//         <Route path="/register" element={<Register />} />

//         {/* Protected dashboard routes */}
//         <Route element={<ProtectedRoute />}>
//           <Route element={<DashboardLayout />}>
//             <Route path="/" element={<Dashboard />} />
//             <Route path="/site-monitoring" element={<SiteMonitoring />} />
//             <Route path="/hazard-detection" element={<HazardDetection />} />
//             <Route path="/risk-analytics" element={<RiskAnalytics />} />
//             <Route path="/compliance" element={<Compliance />} />
//             <Route path="/agents" element={<Agents />} />
//             <Route path="/reports" element={<Reports />} />
//             <Route path="/insurance" element={<Insurance />} />
//           </Route>
//         </Route>

//         {/* Unknown routes */}
//         <Route path="*" element={<Navigate to="/" replace />} />
//       </Routes>
//     </BrowserRouter>
//   );
// }

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import AdminLayout from "./layouts/AdminLayout";

import Dashboard from "./pages/Dashboard";
import SiteMonitoring from "./pages/SiteMonitoring";
import HazardDetection from "./pages/HazardDetection";
import RiskAnalytics from "./pages/RiskAnalytics";
import Compliance from "./pages/Compliance";
import Agents from "./pages/Agents";
import Reports from "./pages/Reports";
import Insurance from "./pages/Insurance";

import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin-login" element={<AdminLogin />} />

        {/* Admin Routes */}
        <Route element={<AdminProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
        </Route>

        {/* Normal User Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/site-monitoring" element={<SiteMonitoring />} />
            <Route path="/hazard-detection" element={<HazardDetection />} />
            <Route path="/risk-analytics" element={<RiskAnalytics />} />
            <Route path="/compliance" element={<Compliance />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/insurance" element={<Insurance />} />
          </Route>
        </Route>

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
