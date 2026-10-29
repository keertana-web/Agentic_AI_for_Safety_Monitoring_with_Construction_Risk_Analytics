import { Bell, Search } from "lucide-react";
import { useLocation } from "react-router-dom";

const pageTitles = {
  "/": "Construction Risk Intelligence",
  "/site-monitoring": "Site Monitoring",
  "/hazard-detection": "Hazard Detection",
  "/risk-analytics": "Risk Analytics",
  "/compliance": "Safety Compliance",
  "/agents": "AI Agents",
  "/reports": "Reports",
};

export default function Header() {
  const location = useLocation();
  const title = pageTitles[location.pathname] || "BuildSure AI";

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
      </div>
    </header>
  );
}
