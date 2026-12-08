import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Camera,
  ShieldAlert,
  ChartNoAxesCombined,
  ClipboardCheck,
  ShieldCheck,
  Bot,
  FileText,
  Settings,
  HardHat,
} from "lucide-react";

const navigation = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Site Monitoring", path: "/site-monitoring", icon: Camera },
  { label: "Hazard Detection", path: "/hazard-detection", icon: ShieldAlert },
  {
    label: "Risk Analytics",
    path: "/risk-analytics",
    icon: ChartNoAxesCombined,
  },
  { label: "Compliance", path: "/compliance", icon: ClipboardCheck },
  { label: "Insurance", path: "/insurance", icon: ShieldCheck },
  { label: "AI Agents", path: "/agents", icon: Bot },
  { label: "Reports", path: "/reports", icon: FileText },
];

export default function Sidebar() {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <HardHat size={24} />
        </div>

        <div>
          <h2>BuildSure AI</h2>
          <p>Construction Intelligence</p>
        </div>
      </div>

      <p className="sidebar-section-label">MAIN MENU</p>

      <nav className="sidebar-navigation">
        {navigation.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            className={({ isActive }) =>
              `sidebar-link${isActive ? " active" : ""}`
            }
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-settings">
        <Settings size={18} />
        <span>Settings</span>
      </div>
    </aside>
  );
}
