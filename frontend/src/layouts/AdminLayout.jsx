import { Outlet, useNavigate, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  LogOut,
  HardHat,
} from "lucide-react";

export default function AdminLayout() {
  const navigate = useNavigate();

  const admin = JSON.parse(localStorage.getItem("user") || "{}");

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    navigate("/admin-login", { replace: true });
  }

  const navItems = [
    {
      name: "Dashboard",
      path: "/admin",
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Admin Sidebar */}
      <aside className="flex w-64 flex-col bg-slate-950 text-white">
        <div className="flex items-center gap-3 border-b border-slate-800 p-6">
          <div className="rounded-lg bg-blue-600 p-2">
            <HardHat size={25} />
          </div>

          <div>
            <h1 className="text-lg font-bold">BuildSure AI</h1>
            <p className="text-xs text-slate-400">Administration</p>
          </div>
        </div>

        <div className="px-5 py-6">
          <p className="mb-3 text-xs uppercase tracking-wider text-slate-500">
            Admin Menu
          </p>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-full bg-slate-700 p-2">
              <ShieldCheck size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {admin.full_name || "Administrator"}
              </p>
              <p className="text-xs text-slate-400">Admin Account</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-red-400 hover:bg-slate-800"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Admin Main Content */}
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-5">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Admin Panel</h2>

            <p className="text-sm text-slate-500">
              BuildSure AI Management Portal
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
            <ShieldCheck size={18} />
            Administrator
          </div>
        </header>

        <main className="p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
