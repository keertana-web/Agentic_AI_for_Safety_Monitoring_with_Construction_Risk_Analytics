import { useEffect, useState } from "react";

import {
  Users,
  ClipboardCheck,
  AlertTriangle,
  ShieldCheck,
  FileCheck,
  RefreshCw,
  Activity,
} from "lucide-react";

const API_BASE_URL = "http://127.0.0.1:8000";

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("access_token");

      if (!token) {
        throw new Error("Admin session expired. Please log in again.");
      }

      const response = await fetch(`${API_BASE_URL}/api/auth/admin/dashboard`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Unable to load admin dashboard."
        );
      }

      setDashboard(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setDashboard(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = [
    {
      title: "Total Users",
      value: dashboard?.statistics?.total_users,
      icon: Users,
      color: "blue",
    },
    {
      title: "Total Inspections",
      value: dashboard?.statistics?.total_inspections,
      icon: ClipboardCheck,
      color: "green",
    },
    {
      title: "Safety Events",
      value: dashboard?.statistics?.total_safety_events,
      icon: AlertTriangle,
      color: "red",
    },
    {
      title: "Compliance Checklists",
      value: dashboard?.statistics?.total_compliance_checks,
      icon: ShieldCheck,
      color: "purple",
    },
    {
      title: "Insurance Assessments",
      value: dashboard?.statistics?.total_insurance_assessments,
      icon: FileCheck,
      color: "orange",
    },
  ];

  const colors = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    red: "bg-red-100 text-red-600",
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
  };

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-600">
        <RefreshCw className="mr-3 animate-spin" />
        Loading administrator dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>

          <p className="mt-1 text-sm text-slate-500">
            Overview of BuildSure AI platform activities.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <p className="font-semibold">Dashboard loading failed</p>

          <p className="mt-1 text-sm">{error}</p>

          <button
            onClick={loadDashboard}
            className="mt-3 text-sm font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {dashboard && (
        <>
          {/* Statistics */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{item.title}</p>

                      <h2 className="mt-3 text-3xl font-bold text-slate-800">
                        {item.value ?? 0}
                      </h2>
                    </div>

                    <div className={`rounded-xl p-4 ${colors[item.color]}`}>
                      <Icon size={25} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Users */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 p-5">
              <Users size={20} className="text-blue-600" />

              <h2 className="font-bold text-slate-800">
                Recent Registered Users
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">ID</th>
                    <th className="p-4">Full Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Registered Date</th>
                  </tr>
                </thead>

                <tbody>
                  {(dashboard.recent_users || []).map((user) => (
                    <tr key={user.id} className="border-t border-slate-100">
                      <td className="p-4">{user.id}</td>

                      <td className="p-4 font-medium text-slate-700">
                        {user.full_name}
                      </td>

                      <td className="p-4">{user.email}</td>

                      <td className="p-4">
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                          {user.role}
                        </span>
                      </td>

                      <td className="p-4 text-slate-500">
                        {formatDate(user.created_at)}
                      </td>
                    </tr>
                  ))}

                  {(!dashboard.recent_users ||
                    dashboard.recent_users.length === 0) && (
                    <tr>
                      <td
                        colSpan="5"
                        className="p-6 text-center text-slate-500"
                      >
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Inspections */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 p-5">
              <Activity size={20} className="text-green-600" />

              <h2 className="font-bold text-slate-800">Recent Inspections</h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Inspection ID</th>
                    <th className="p-4">Zone</th>
                    <th className="p-4">Detections</th>
                    <th className="p-4">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {(dashboard.recent_inspections || []).map((inspection) => (
                    <tr
                      key={inspection.id}
                      className="border-t border-slate-100"
                    >
                      <td className="p-4 font-medium">#{inspection.id}</td>

                      <td className="p-4">{inspection.zone_name || "—"}</td>

                      <td className="p-4">{inspection.detection_count ?? 0}</td>

                      <td className="p-4 text-slate-500">
                        {formatDate(inspection.created_at)}
                      </td>
                    </tr>
                  ))}

                  {(!dashboard.recent_inspections ||
                    dashboard.recent_inspections.length === 0) && (
                    <tr>
                      <td
                        colSpan="4"
                        className="p-6 text-center text-slate-500"
                      >
                        No inspections found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
