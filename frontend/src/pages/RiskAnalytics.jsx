
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Activity,
  ClipboardCheck,
  HardHat,
  RefreshCw,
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

const API_URL = "http://127.0.0.1:8000";

export default function RiskAnalytics() {
  const [inspections, setInspections] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAnalytics() {
    setLoading(true);
    setError("");

    try {
      const [inspectionResponse, statisticsResponse] =
        await Promise.all([
          fetch(`${API_URL}/api/inspections?limit=100`),
          fetch(`${API_URL}/api/statistics`),
        ]);

      if (!inspectionResponse.ok || !statisticsResponse.ok) {
        throw new Error("The backend returned an error.");
      }

      const inspectionData = await inspectionResponse.json();
      const statisticsData = await statisticsResponse.json();

      setInspections(inspectionData.inspections ?? []);
      setStatistics(statisticsData);
    } catch {
      setError(
        "Could not load analytics. Check that your backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const detectionClasses = useMemo(() => {
    const counts = {};

    inspections.forEach((inspection) => {
      (inspection.detections ?? []).forEach((detection) => {
        const name = detection.class_name ?? "Unknown";
        counts[name] = (counts[name] ?? 0) + 1;
      });
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [inspections]);

  const inspectionTrend = useMemo(() => {
    const days = [];

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

      days.push({
        date: key,
        day: date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
        }),
        inspections: 0,
      });
    }

    const dayCounts = Object.fromEntries(
      days.map((day) => [day.date, day])
    );

    inspections.forEach((inspection) => {
      if (!inspection.created_at) return;

      const date = new Date(inspection.created_at);
      if (Number.isNaN(date.getTime())) return;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

      if (dayCounts[key]) {
        dayCounts[key].inspections += 1;
      }
    });

    return days;
  }, [inspections]);

  const violationBreakdown = statistics?.ppe_violation_breakdown ?? {};

  const recordedViolations = [
    { key: "no_helmet", label: "Missing helmet" },
    { key: "no_goggle", label: "Missing goggles" },
    { key: "no_boots", label: "Missing boots" },
    { key: "no_gloves", label: "Missing gloves" },
  ];

  const violationTotal = recordedViolations.reduce(
    (total, item) => total + (Number(violationBreakdown[item.key]) || 0),
    0
  );

  if (loading) {
    return (
      <section className="rounded-2xl bg-white p-8 shadow-sm">
        <p className="text-slate-600">Loading risk analytics...</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Risk Analytics
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Inspection activity and recorded PPE detections from your backend.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total Inspections"
          value={statistics?.total_inspections ?? 0}
          icon={<ClipboardCheck size={22} />}
          description="All inspections stored by the backend"
        />
        <MetricCard
          title="Total Detections"
          value={statistics?.total_detections ?? 0}
          icon={<Activity size={22} />}
          description="Objects and classes detected"
        />
        <MetricCard
          title="Recorded PPE Violations"
          value={statistics?.total_ppe_violations ?? violationTotal}
          icon={<AlertTriangle size={22} />}
          description="Violations recorded by the current detector"
        />
      </div>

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

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <HardHat size={24} className="text-amber-600" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Recorded PPE Violations
            </h2>
            <p className="text-sm text-slate-500">
              Counts reported by the backend, not a guarantee that PPE is
              being used safely.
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
          This experimental detector may miss violations. Zero recorded
          violations does not establish that a construction site is safe.
          Missing-vest counts are omitted because the current model does not
          include a no-vest class.
        </p>
      </div>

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
        <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
          {icon}
        </span>
      </div>
      <p className="mt-4 text-3xl font-bold text-slate-900">
        {value.toLocaleString("en-IN")}
      </p>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  );
}
