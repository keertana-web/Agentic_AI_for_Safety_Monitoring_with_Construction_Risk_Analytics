import {
  LayoutDashboard,
  Camera,
  ShieldAlert,
  ChartNoAxesCombined,
  ClipboardCheck,
  Bot,
  FileText,
  Settings,
  HardHat,
} from "lucide-react";
import { NavLink } from "react-router-dom";

const menuItems = [
  {
    label: "Overview",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Site Monitoring",
    path: "/site-monitoring",
    icon: Camera,
  },
  {
    label: "Hazard Detection",
    path: "/hazard-detection",
    icon: ShieldAlert,
  },
  {
    label: "Risk Analytics",
    path: "/risk-analytics",
    icon: ChartNoAxesCombined,
  },
  {
    label: "Compliance",
    path: "/compliance",
    icon: ClipboardCheck,
  },
  {
    label: "AI Agents",
    path: "/agents",
    icon: Bot,
  },
  {
    label: "Reports",
    path: "/reports",
    icon: FileText,
  },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col bg-slate-950 text-white">
      <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
        <div className="rounded-xl bg-orange-500 p-2">
          <HardHat size={24} />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-wide">BuildSure AI</h1>

          <p className="text-xs text-slate-400">Construction Intelligence</p>
        </div>
      </div>

      <nav className="flex-1 space-y-2 px-4 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main Menu
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          const active = window.location.pathname === item.path;

          return (
            // <a
            //   key={item.path}
            //   href={item.path}
            //   className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
            //     active
            //       ? "bg-orange-500 font-semibold text-white"
            //       : "text-slate-300 hover:bg-slate-800 hover:text-white"
            //   }`}
            // >
            //   <Icon size={19} />

            //   <span>{item.label}</span>
            // </a>
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  isActive
                    ? "bg-orange-500 font-semibold text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />

              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-slate-800">
          <Settings size={19} />
          Settings
        </button>

        <p className="mt-4 px-4 text-xs text-slate-500">BuildSure AI v1.0</p>
      </div>
    </aside>
  );
}
