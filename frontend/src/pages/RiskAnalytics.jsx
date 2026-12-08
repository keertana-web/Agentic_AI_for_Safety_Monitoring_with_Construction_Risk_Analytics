import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Activity,
  ClipboardCheck,
  HardHat,
  RefreshCw,
  ShieldAlert,
  Clock,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import { apiFetch } from "../services/api";

const recordedViolations = [
  { key: "no_helmet", label: "Missing helmet" },
  { key: "no_goggle", label: "Missing goggles" },
  { key: "no_boots", label: "Missing boots" },
  { key: "no_gloves", label: "Missing gloves" },
];

const alertStatuses = ["Pending", "Reviewed", "Resolved"];

// Safely read detections from the different formats an inspection may return.
function getInspectionDetections(inspection) {
  if (Array.isArray(inspection?.detections)) {
    return inspection.detections;
  }

  if (typeof inspection?.detections === "string") {
    try {
      const parsed = JSON.parse(inspection.detections);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  if (typeof inspection?.detections_json === "string") {
    try {
      const parsed = JSON.parse(inspection.detections_json);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  if (Array.isArray(inspection?.detections_json)) {
    return inspection.detections_json;
  }

  return [];
}

async function readResponse(response) {
  return response.json().catch(() => ({}));
}

export default function RiskAnalytics() {
  const [inspections, setInspections] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [safetyAlerts, setSafetyAlerts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");
  const [updatingAlertId, setUpdatingAlertId] = useState(null);

  // Load all analytics data using authenticated API requests.
  async function loadAnalytics() {
    setLoading(true);
    setError("");
    setUpdateError("");
    setUpdateMessage("");

    try {
      const [inspectionResponse, statisticsResponse, alertsResponse] =
        await Promise.all([
          apiFetch("/api/inspections?limit=100"),
          apiFetch("/api/statistics"),
          apiFetch("/api/safety-alerts?limit=100"),
        ]);

      const [inspectionData, statisticsData, alertsData] = await Promise.all([
        readResponse(inspectionResponse),
        readResponse(statisticsResponse),
        readResponse(alertsResponse),
      ]);

      if (!inspectionResponse.ok) {
        throw new Error(inspectionData.detail || "Could not load inspections.");
      }

      if (!statisticsResponse.ok) {
        throw new Error(statisticsData.detail || "Could not load statistics.");
      }

      if (!alertsResponse.ok) {
        throw new Error(alertsData.detail || "Could not load safety alerts.");
      }

      const inspectionList = Array.isArray(inspectionData)
        ? inspectionData
        : inspectionData.inspections ?? [];

      const alertList = Array.isArray(alertsData)
        ? alertsData
        : alertsData.alerts ?? [];

      setInspections(inspectionList);
      setStatistics(statisticsData);
      setSafetyAlerts(alertList);
    } catch (err) {
      console.error("Risk analytics loading error:", err);

      setError(
        err.message ||
          "Could not load analytics. Check your backend and authentication."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  // Update the status of an individual safety alert.
  async function updateAlertStatus(alertId, newStatus) {
    setUpdatingAlertId(alertId);
    setUpdateError("");
    setUpdateMessage("");

    try {
      const response = await apiFetch(
        `/api/safety-alerts/${alertId}/status?status=${encodeURIComponent(
          newStatus
        )}`,
        {
          method: "PATCH",
        }
      );

      const responseData = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          responseData.detail ||
            responseData.message ||
            "Unable to update alert status."
        );
      }

      const updatedAlert = responseData.alert ?? responseData;

      setSafetyAlerts((previousAlerts) =>
        previousAlerts.map((alert) =>
          alert.id === alertId
            ? {
                ...alert,
                ...updatedAlert,
                status: newStatus,
              }
            : alert
        )
      );

      setUpdateMessage(`Alert #${alertId} updated to ${newStatus}.`);
    } catch (err) {
      console.error("Alert update error:", err);

      setUpdateError(
        err.message || "Something went wrong while updating the alert."
      );
    } finally {
      setUpdatingAlertId(null);
    }
  }

  // Count detected classes from the loaded inspections.
  const detectionClasses = useMemo(() => {
    const counts = {};

    inspections.forEach((inspection) => {
      const detections = getInspectionDetections(inspection);

      detections.forEach((detection) => {
        const name =
          detection.class_name ??
          detection.class ??
          detection.label ??
          detection.name ??
          "Unknown";

        counts[name] = (counts[name] ?? 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [inspections]);

  // Calculate total detections from the loaded inspection records.
  const calculatedDetectionTotal = useMemo(
    () =>
      inspections.reduce(
        (total, inspection) =>
          total + getInspectionDetections(inspection).length,
        0
      ),
    [inspections]
  );

  // Inspection activity for the last seven days.
  const inspectionTrend = useMemo(() => {
    const days = [];

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(date.getDate()).padStart(2, "0")}`;

      days.push({
        date: key,
        day: date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
        }),
        inspections: 0,
      });
    }

    const dayCounts = Object.fromEntries(days.map((day) => [day.date, day]));

    inspections.forEach((inspection) => {
      if (!inspection.created_at) return;

      const date = new Date(inspection.created_at);

      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(date.getDate()).padStart(2, "0")}`;

      if (dayCounts[key]) {
        dayCounts[key].inspections += 1;
      }
    });

    return days;
  }, [inspections]);

  // PPE violation counts from saved safety alert records.
  const violationBreakdown = useMemo(
    () =>
      safetyAlerts.reduce((counts, alert) => {
        const type = alert.violation_type;

        if (type) {
          counts[type] = (counts[type] ?? 0) + 1;
        }

        return counts;
      }, {}),
    [safetyAlerts]
  );

  // Alert status summary.
  const alertStatusCounts = useMemo(
    () =>
      safetyAlerts.reduce(
        (counts, alert) => {
          const status = alert.status?.toLowerCase();

          if (status === "pending") {
            counts.pending += 1;
          } else if (status === "reviewed") {
            counts.reviewed += 1;
          } else if (status === "resolved") {
            counts.resolved += 1;
          }

          return counts;
        },
        {
          pending: 0,
          reviewed: 0,
          resolved: 0,
        }
      ),
    [safetyAlerts]
  );

  const violationTotal = recordedViolations.reduce(
    (total, item) => total + (Number(violationBreakdown[item.key]) || 0),
    0
  );

  const totalInspections =
    Number(statistics?.total_inspections ?? statistics?.inspection_count) ||
    inspections.length;

  const totalDetections =
    Number(statistics?.total_detections ?? statistics?.detection_count) ||
    calculatedDetectionTotal;

  if (loading) {
    return (
      <section className="rounded-2xl bg-white p-8 shadow-sm">
        <p className="text-slate-600">Loading risk analytics...</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Risk Analytics</h1>

          <p className="mt-2 text-sm text-slate-500">
            Inspection activity and recorded PPE detections from your backend.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}

          <button
            onClick={loadAnalytics}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Analytics summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total Inspections"
          value={totalInspections}
          icon={<ClipboardCheck size={22} />}
          description="All inspections stored by the backend"
        />

        <MetricCard
          title="Total Detections"
          value={totalDetections}
          icon={<Activity size={22} />}
          description="Objects and classes detected"
        />

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Alert Status Summary
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current review status of recorded PPE alerts.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <StatusCount
              title="Pending"
              count={alertStatusCounts.pending}
              color="amber"
            />

            <StatusCount
              title="Reviewed"
              count={alertStatusCounts.reviewed}
              color="blue"
            />

            <StatusCount
              title="Resolved"
              count={alertStatusCounts.resolved}
              color="green"
            />
          </div>
        </div>

        <MetricCard
          title="Recorded PPE Violations"
          value={safetyAlerts.length}
          icon={<AlertTriangle size={22} />}
          description="Saved safety alert records loaded"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Inspection Activity
          </h2>

          <p className="mb-5 mt-1 text-sm text-slate-500">
            Inspections saved each day over the last seven days.
          </p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inspectionTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis allowDecimals={false} />
                <Tooltip />

                <Bar
                  dataKey="inspections"
                  name="Inspections"
                  fill="#2563eb"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Detection Classes
          </h2>

          <p className="mb-5 mt-1 text-sm text-slate-500">
            Class counts from the inspections currently loaded.
          </p>

          {detectionClasses.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No detections available yet.
            </p>
          ) : (
            <div className="max-h-72 space-y-4 overflow-y-auto">
              {detectionClasses.map((item) => {
                const maxCount = Math.max(
                  ...detectionClasses.map((entry) => entry.count),
                  1
                );

                return (
                  <div key={item.name}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="break-all font-medium text-slate-700">
                        {item.name}
                      </span>

                      <span className="text-slate-500">{item.count}</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{
                          width: `${(item.count / maxCount) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* PPE violation summary */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <HardHat size={24} className="text-amber-600" />

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recorded PPE Violations
            </h2>

            <p className="text-sm text-slate-500">
              Counts from the safety alert records currently loaded.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recordedViolations.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-slate-200 p-4"
            >
              <p className="text-sm text-slate-500">{item.label}</p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {Number(violationBreakdown[item.key]) || 0}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          {violationTotal} violations are represented in the four supported PPE
          categories among the loaded alert records. This experimental detector
          may miss violations. Zero recorded violations does not establish that
          a construction site is safe. Missing-vest counts are omitted because
          the current model does not include a no-vest class.
        </p>
      </div>

      {/* Individual safety alerts */}
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <ShieldAlert size={24} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Safety Alerts
              </h2>

              <p className="text-sm text-slate-500">
                Review and update individual recorded PPE alerts.
              </p>
            </div>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
            {safetyAlerts.length} alerts loaded
          </span>
        </div>

        {updateMessage && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {updateMessage}
          </div>
        )}

        {updateError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {updateError}
          </div>
        )}

        {safetyAlerts.length === 0 ? (
          <div className="py-12 text-center">
            <AlertTriangle size={36} className="mx-auto text-slate-300" />

            <p className="mt-3 font-medium text-slate-700">
              No safety alerts recorded yet.
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Alerts will appear here when PPE violations are saved during an
              inspection.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Alert</th>
                  <th className="px-4 py-3">Inspection</th>
                  <th className="px-4 py-3">Violation</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {safetyAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                      #{alert.id}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-600">
                      #{alert.inspection_id}
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
                        {formatViolation(alert.violation_type)}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-600">
                      {formatConfidence(alert.confidence)}
                    </td>

                    <td className="px-4 py-4">
                      <RiskLabel level={alert.risk_level} />

                      {alert.risk_score != null && (
                        <p className="mt-1 text-xs text-slate-500">
                          Score: {Number(alert.risk_score).toFixed(2)}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      <div className="flex items-center gap-2">
                        <Clock size={14} />
                        {formatDate(alert.created_at)}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <select
                        value={alert.status ?? "Pending"}
                        disabled={updatingAlertId === alert.id}
                        onChange={(event) =>
                          updateAlertStatus(alert.id, event.target.value)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-wait disabled:opacity-50"
                        aria-label={`Update status for alert ${alert.id}`}
                      >
                        {alertStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      {updatingAlertId === alert.id && (
                        <p className="mt-1 text-xs text-blue-600">Saving...</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Changing an alert status sends an update to the backend. These records
          support human review and do not replace on-site safety inspections.
        </p>
      </div>

      {/* Safety notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Analytics are based on saved inspection records and the current
        experimental model. Do not use this page as the sole basis for
        operational safety decisions.
      </div>
    </section>
  );
}

function MetricCard({ title, value, icon, description }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <span className="rounded-lg bg-blue-50 p-2 text-blue-700">{icon}</span>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">
        {Number(value).toLocaleString("en-IN")}
      </p>

      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function StatusCount({ title, count, color }) {
  const styles = {
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    blue: "border-blue-200 bg-blue-50 text-blue-900",
    green: "border-green-200 bg-green-50 text-green-900",
  };

  return (
    <div className={`rounded-xl border p-4 ${styles[color]}`}>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-2 text-3xl font-bold">{count}</p>
    </div>
  );
}

function RiskLabel({ level }) {
  const normalizedLevel = (level ?? "Review").toLowerCase();

  const styles = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-green-100 text-green-700",
    review: "bg-slate-100 text-slate-700",
  };

  const style = styles[normalizedLevel] ?? styles.review;

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${style}`}
    >
      {level ?? "Review"}
    </span>
  );
}

function formatViolation(type) {
  if (!type) return "Unknown violation";

  const labels = {
    no_helmet: "Missing helmet",
    no_goggle: "Missing goggles",
    no_boots: "Missing boots",
    no_gloves: "Missing gloves",
  };

  return (
    labels[type] ??
    type.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

function formatConfidence(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "Not available";
  }

  const confidence = Number(value);

  return `${(confidence > 1 ? confidence : confidence * 100).toFixed(1)}%`;
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
