import { Bell, Search, LogOut, UserCircle } from "lucide-react";
import { useLocation } from "react-router-dom";

const pageTitles = {
  "/": "Construction Risk Intelligence",
  "/site-monitoring": "Site Monitoring",
  "/hazard-detection": "Hazard Detection",
  "/risk-analytics": "Risk Analytics",
  "/compliance": "Safety Compliance",
  "/agents": "AI Agents",
  "/reports": "Reports",
  "/insurance": "Insurance Intelligence",
};

export default function Header({ onLogout }) {
  const location = useLocation();

  const title = pageTitles[location.pathname] || "BuildSure AI";

  let user = {};

  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  return (
    <header className="app-header">
      <div>
        <h1>{title}</h1>
        <p>Monitor site safety and identify potential hazards.</p>
      </div>

      <div className="header-actions">
        <label className="header-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search dashboard"
            aria-label="Search dashboard"
          />
        </label>

        <button
          className="header-notification"
          type="button"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span />
        </button>

        <div className="flex items-center gap-2">
          <UserCircle size={22} />

          <div>
            <p className="text-sm font-semibold">{user.full_name || "User"}</p>
            <p className="text-xs">{user.email || ""}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          title="Logout"
          aria-label="Logout"
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 hover:bg-slate-100"
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}
