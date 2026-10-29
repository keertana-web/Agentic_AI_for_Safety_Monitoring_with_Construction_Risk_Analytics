
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  AlertTriangle,
  ClipboardCheck,
  RefreshCw,
  HardHat,
  Eye,
  Footprints,
  Hand,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const checks = [
  {
    key: "no_helmet",
    label: "Safety helmet",
    description: "Check that workers wear suitable head protection.",
    icon: HardHat,
  },
  {
    key: "no_goggle",
    label: "Protective goggles",
    description: "Check that workers use appropriate eye protection.",
    icon: Eye,
  },
  {
    key: "no_boots",
    label: "Safety boots",
    description: "Check that workers wear suitable protective footwear.",
    icon: Footprints,
  },
  {
    key: "no_gloves",
    label: "Protective gloves",
    description: "Check that workers use task-appropriate hand protection.",
    icon: Hand,
  },
];

export default function Compliance() {
  const [statistics, setStatistics] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCompliance() {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, inspectionsResponse] = await Promise.all([
        fetch(`${API_URL}/api/statistics`),
        fetch(`${API_URL}/api/inspections?limit=100`),
      ]);

      if (!statsResponse.ok || !inspectionsResponse.ok) {
        throw new Error("The backend returned an error.");
      }

      const statsData = await statsResponse.json();
      const inspectionsData = await inspectionsResponse.json();

      setStatistics(statsData);
      setInspections(inspectionsData.inspections ?? []);
    } catch {
      setError(
        "Unable to load compliance data. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompliance();
  }, []);

  const breakdown = statistics?.ppe_violation_breakdown ?? {};

  const totalRecordedViolations =
    Number(statistics?.total_ppe_violations) ||
    checks.reduce((sum, check) => {
      return sum + (Number(breakdown[check.key]) || 0);
    }, 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            BuildSure AI
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Safety Compliance
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review recorded PPE detections and inspection activity.
          </p>
        </div>

        <button
          onClick={loadCompliance}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
          <button
            onClick={loadCompliance}
            className="ml-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-slate-600 shadow-sm">
          Loading compliance records...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryCard
              icon={<ClipboardCheck size={22} />}
              label="Inspections Recorded"
              value={statistics?.total_inspections ?? inspections.length}
              description="Inspections stored in the backend"
            />
            <SummaryCard
              icon={<ShieldCheck size={22} />}
              label="Recorded PPE Violations"
              value={totalRecordedViolations}
              description="Labels reported by the detector"
            />
            <SummaryCard
              icon={<AlertTriangle size={22} />}
              label="Inspections to Review"
              value={inspections.filter((item) =>
                (item.detections ?? []).some((detection) =>
                  String(detection.class_name ?? "")
                    .toLowerCase()
                    .startsWith("no_")
                )
              ).length}
              description="Inspections containing recorded missing-PPE labels"
            />
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              PPE Compliance Checklist
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Use these items during a human safety review. Counts below
              reflect recorded model labels, not verified compliance.
            </p>

            <div className="mt-5 space-y-3">
              {checks.map((check) => {
                const Icon = check.icon;
                const count = Number(breakdown[check.key]) || 0;

                return (
                  <div
                    key={check.key}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-lg bg-slate-100 p-2 text-slate-700">
                        <Icon size={21} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-800">
                          {check.label}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {check.description}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-slate-900">
                        {count}
                      </p>
                      <p className="text-xs text-slate-500">
                        recorded detections
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-500">
              Missing-vest detections are not included because the current
              model does not have a no-vest class.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Inspection Review Log
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recent saved inspections and their detection counts.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                {inspections.length} loaded
              </span>
            </div>

            {inspections.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No saved inspections found.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-3 py-3 font-medium">Inspection</th>
                      <th className="px-3 py-3 font-medium">Date and time</th>
                      <th className="px-3 py-3 font-medium">Detections</th>
                      <th className="px-3 py-3 font-medium">Review note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspections.map((inspection) => {
                      const hasMissingPPE = (
                        inspection.detections ?? []
                      ).some((detection) =>
                        String(detection.class_name ?? "")
                          .toLowerCase()
                          .startsWith("no_")
                      );

                      return (
                        <tr
                          key={inspection.id}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="px-3 py-4 font-medium text-slate-800">
                            #{inspection.id}
                          </td>
                          <td className="px-3 py-4 text-slate-600">
                            {inspection.created_at
                              ? new Date(
                                  inspection.created_at
                                ).toLocaleString()
                              : "Not available"}
                          </td>
                          <td className="px-3 py-4 text-slate-700">
                            {inspection.detection_count ?? 0}
                          </td>
                          <td className="px-3 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                hasMissingPPE
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {hasMissingPPE
                                ? "Human review recommended"
                                : "Review not determined"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="font-semibold text-amber-900">
              Important safety limitation
            </h3>
            <p className="mt-2 text-sm leading-6 text-amber-800">
              This page does not certify legal or regulatory compliance.
              The experimental AI detector can miss PPE violations, and
              zero recorded violations does not prove a site is safe.
              A qualified person must verify conditions against the
              applicable safety requirements.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

function SummaryCard({ icon, label, value, description }) {
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
          {icon}
        </span>
      </div>
      <p className="mt-4 text-3xl font-bold text-slate-900">
        {Number(value).toLocaleString("en-IN")}
      </p>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </article>
  );
}
