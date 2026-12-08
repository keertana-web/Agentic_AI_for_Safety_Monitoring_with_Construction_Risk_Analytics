import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Search,
  Eye,
  ShieldAlert,
  RefreshCw,
} from "lucide-react";

import { apiFetch } from "../services/api";

const violationLabels = {
  no_helmet: "Worker without helmet",
  no_goggle: "Missing safety goggles",
  no_boots: "Missing safety boots",
  no_gloves: "Missing safety gloves",
};

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString();
}

function formatConfidence(value) {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  const number = Number(value);
  if (!Number.isFinite(number)) return "Not available";

  return `${(number <= 1 ? number * 100 : number).toFixed(1)}%`;
}

export default function HazardTable({ onRefresh }) {
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");

  // Load safety alerts with JWT authentication
  async function loadAlerts() {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/api/safety-alerts?limit=100");

      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }

      const data = await response.json();

      // Support both expected response formats
      const alertList = Array.isArray(data) ? data : data.alerts ?? [];

      setAlerts(alertList);
    } catch (err) {
      console.error("Safety alerts error:", err);

      setError(
        err.message === "Request failed (401)"
          ? "Your session has expired. Please log in again."
          : "Unable to load safety alerts. Check the backend and try refreshing."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  // Update alert status with JWT authentication
  async function updateStatus(alertId, status) {
    setUpdatingId(alertId);
    setError("");

    try {
      const response = await apiFetch(
        `/api/safety-alerts/${alertId}/status?status=${encodeURIComponent(
          status
        )}`,
        {
          method: "PATCH",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update alert status.");
      }

      await loadAlerts();
      onRefresh?.();
    } catch (err) {
      console.error("Alert status update error:", err);
      setError(err.message || "Unable to update alert status.");
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredAlerts = alerts.filter((alert) => {
    const title =
      violationLabels[alert.violation_type] || alert.violation_type || "";

    const matchesSearch =
      title.toLowerCase().includes(search.toLowerCase()) ||
      String(alert.inspection_id ?? "").includes(search) ||
      String(alert.id ?? "").includes(search);

    const matchesFilter = filter === "all" || alert.violation_type === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>Recent Safety Alerts</h2>
          <p>Potential PPE violations saved in the inspection database</p>
        </div>

        <span className="panel-count">{alerts.length} findings</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[180px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search finding or inspection ID..."
            aria-label="Search safety alerts"
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter safety alerts"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="all">All PPE findings</option>
          <option value="no_helmet">Missing helmet</option>
          <option value="no_goggle">Missing goggles</option>
          <option value="no_boots">Missing boots</option>
          <option value="no_gloves">Missing gloves</option>
        </select>

        <button
          type="button"
          onClick={loadAlerts}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className="inline mr-1" />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="table-scroll">
        <table className="hazard-table">
          <thead>
            <tr>
              <th>Finding</th>
              <th>Inspection</th>
              <th>Confidence</th>
              <th>Risk</th>
              <th>Recorded At</th>
              <th>Status</th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {!loading &&
              filteredAlerts.map((alert) => (
                <tr key={alert.id}>
                  <td>
                    <span className="hazard-name">
                      <AlertTriangle size={16} />

                      {violationLabels[alert.violation_type] ||
                        alert.violation_type}
                    </span>
                  </td>

                  <td>#{alert.inspection_id}</td>

                  <td>{formatConfidence(alert.confidence)}</td>

                  <td>{alert.risk_level || "Review"}</td>

                  <td>{formatDate(alert.created_at)}</td>

                  <td>
                    <select
                      value={alert.status || "Pending"}
                      disabled={updatingId === alert.id}
                      onChange={(event) =>
                        updateStatus(alert.id, event.target.value)
                      }
                      aria-label={`Update status for alert ${alert.id}`}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => setSelectedAlert(alert)}
                      className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800"
                    >
                      <Eye size={15} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

            {!loading && filteredAlerts.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center">
                  <ShieldAlert
                    size={25}
                    className="mx-auto mb-2 text-slate-400"
                  />

                  <p className="font-medium text-slate-700">
                    No matching findings
                  </p>

                  <p className="text-sm text-slate-500">
                    Try another filter or run a new inspection.
                  </p>
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan={7} className="py-8 text-center">
                  Loading safety alerts...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="demo-note">
        Findings are generated from model predictions. Human verification is
        required; these predictions do not establish confirmed safety
        violations.
      </p>

      {selectedAlert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedAlert(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="alert-detail-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3
                  id="alert-detail-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Finding details
                </h3>

                <p className="text-sm text-slate-500">
                  Alert #{selectedAlert.id} · Inspection #
                  {selectedAlert.inspection_id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                aria-label="Close details"
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-slate-500">Finding</p>
                <p className="font-medium">
                  {violationLabels[selectedAlert.violation_type] ||
                    selectedAlert.violation_type}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Confidence</p>
                <p className="font-medium">
                  {formatConfidence(selectedAlert.confidence)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Risk level</p>
                <p className="font-medium">
                  {selectedAlert.risk_level || "Review"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Status</p>
                <p className="font-medium">
                  {selectedAlert.status || "Pending"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Recorded at</p>
                <p className="font-medium">
                  {formatDate(selectedAlert.created_at)}
                </p>
              </div>

              <p className="rounded-lg bg-amber-50 p-3 text-amber-800">
                Human review is required before treating this finding as a
                confirmed safety violation.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedAlert(null)}
              className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
            >
              Close
            </button>
          </section>
        </div>
      )}
    </section>
  );
}
