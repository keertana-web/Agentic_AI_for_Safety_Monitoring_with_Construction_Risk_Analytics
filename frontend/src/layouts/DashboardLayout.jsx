import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function DashboardLayout() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main">
        <Header onLogout={handleLogout} />

        <main className="app-page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
