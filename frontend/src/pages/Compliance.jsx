import { useEffect, useMemo, useState } from "react";

import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  BarChart3,
  HardHat,
  Glasses,
  Footprints,
  Hand,
} from "lucide-react";

import { apiFetch } from "../services/api";

// PPE categories supported by the detection model
const PPE_TYPES = [
  {
    key: "no_helmet",
    label: "Safety Helmet",
    icon: HardHat,
    color: "bg-red-500",
    bar: "bg-red-500",
  },
  {
    key: "no_goggle",
    label: "Protective Goggles",
    icon: Glasses,
    color: "bg-amber-500",
    bar: "bg-amber-500",
  },
  {
    key: "no_boots",
    label: "Safety Boots",
    icon: Footprints,
    color: "bg-violet-500",
    bar: "bg-violet-500",
  },
  {
    key: "no_gloves",
    label: "Protective Gloves",
    icon: Hand,
    color: "bg-sky-500",
    bar: "bg-sky-500",
  },
];

const CHECKS = [
  { key: "no_helmet", label: "Safety helmet" },
  { key: "no_goggle", label: "Protective goggles" },
  { key: "no_boots", label: "Safety boots" },
  { key: "no_gloves", label: "Protective gloves" },
  { key: "safety_vest", label: "Safety vest" },
];

const STATUSES = [
  "Not checked",
  "Compliant",
  "Non-compliant",
  "Needs verification",
];

const initialChecklist = Object.fromEntries(
  CHECKS.map((item) => [item.key, "Not checked"])
);

function getArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getDetections(inspection) {
  let detections = inspection?.detections ?? inspection?.detections_json ?? [];

  if (typeof detections === "string") {
    try {
      detections = JSON.parse(detections);
    } catch {
      detections = [];
    }
  }

  return Array.isArray(detections) ? detections : [];
}

function getZoneName(inspection) {
  return (
    inspection.zone_name ||
    inspection.zone?.name ||
    (inspection.zone_id
      ? `Zone ${inspection.zone_id}`
      : `Inspection #${inspection.id}`)
  );
}

function normalizeLabel(detection) {
  return String(
    detection.class_name ||
      detection.label ||
      detection.class ||
      detection.name ||
      ""
  )
    .toLowerCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");
}

function Metric({ label, value, icon: Icon, color }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className={`rounded-lg p-2.5 ${color}`}>
        <Icon size={20} />
      </div>

      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-bold text-slate-800">
          {Number(value || 0).toLocaleString("en-IN")}
        </p>
      </div>
    </div>
  );
}

export default function Compliance() {
  const [inspections, setInspections] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [checklist, setChecklist] = useState(initialChecklist);
  const [reviewer, setReviewer] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ------------------------------------------
  // LOAD INSPECTIONS AND STATISTICS
  // ------------------------------------------

  const loadPage = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const [inspectionResponse, statsResponse] = await Promise.all([
        apiFetch("/api/inspections?limit=100"),
        apiFetch("/api/statistics"),
      ]);

      if (!inspectionResponse.ok) {
        throw new Error("Could not load inspections.");
      }

      const inspectionData = await inspectionResponse.json();

      const statsData = statsResponse.ok ? await statsResponse.json() : {};

      const rows = getArray(inspectionData, "inspections");

      setInspections(rows);
      setStatistics(statsData);

      setSelectedId((current) => {
        if (
          current &&
          rows.some((item) => String(item.id) === String(current))
        ) {
          return current;
        }

        return rows.length ? String(rows[0].id) : "";
      });
    } catch (err) {
      console.error("Compliance loading error:", err);
      setError(err.message || "Unable to load compliance data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage();
  }, []);

  // ------------------------------------------
  // LOAD SAVED CHECKLIST
  // ------------------------------------------

  useEffect(() => {
    if (!selectedId) {
      setChecklist(initialChecklist);
      setReviewer("");
      return;
    }

    const loadChecklist = async () => {
      try {
        const response = await apiFetch(
          `/api/policy-checklists/inspection/${selectedId}`
        );

        if (!response.ok) {
          setChecklist(initialChecklist);
          setReviewer("");
          return;
        }

        const data = await response.json();

        const saved = data.checklist || data.policy_checklist || data;

        if (saved.items) {
          const items =
            typeof saved.items === "string"
              ? JSON.parse(saved.items)
              : saved.items;

          setChecklist({
            ...initialChecklist,
            ...items,
          });
        } else {
          setChecklist(initialChecklist);
        }

        setReviewer(saved.reviewer || "");
      } catch (err) {
        console.error("Checklist loading error:", err);
        setChecklist(initialChecklist);
        setReviewer("");
      }
    };

    loadChecklist();
  }, [selectedId]);

  // ------------------------------------------
  // CALCULATE RECORDED PPE VIOLATIONS
  // ------------------------------------------

  const violationCounts = useMemo(() => {
    const counts = Object.fromEntries(PPE_TYPES.map((item) => [item.key, 0]));

    inspections.forEach((inspection) => {
      getDetections(inspection).forEach((detection) => {
        const label = normalizeLabel(detection);

        if (Object.prototype.hasOwnProperty.call(counts, label)) {
          counts[label] += 1;
        }
      });
    });

    return counts;
  }, [inspections]);

  const totalViolations = Object.values(violationCounts).reduce(
    (sum, count) => sum + count,
    0
  );

  const maxViolation = Math.max(1, ...Object.values(violationCounts));

  const zoneCount = useMemo(() => {
    return new Set(inspections.map(getZoneName)).size;
  }, [inspections]);

  // ------------------------------------------
  // SELECTED INSPECTION
  // ------------------------------------------

  const selectedInspection = inspections.find(
    (item) => String(item.id) === String(selectedId)
  );

  // ------------------------------------------
  // SAVE CHECKLIST
  // ------------------------------------------

  const saveChecklist = async () => {
    if (!selectedId) {
      setMessage("Select an inspection first.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch("/api/policy-checklists", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inspection_id: Number(selectedId),
          items: checklist,
          reviewer: reviewer || "Compliance Reviewer",
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(data.detail || "Could not save the checklist.");
      }

      setMessage("Checklist saved successfully.");
    } catch (err) {
      setMessage(err.message || "Unable to save checklist.");
    } finally {
      setSaving(false);
    }
  };

  // ------------------------------------------
  // CHECKLIST SUMMARY
  // ------------------------------------------

  const compliantCount = Object.values(checklist).filter(
    (value) => value === "Compliant"
  ).length;

  const nonCompliantCount = Object.values(checklist).filter(
    (value) => value === "Non-compliant"
  ).length;

  const verificationCount = Object.values(checklist).filter(
    (value) => value === "Needs verification"
  ).length;

  const notCheckedCount = Object.values(checklist).filter(
    (value) => value === "Not checked"
  ).length;

  // ------------------------------------------
  // PAGE
  // ------------------------------------------

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 md:p-6">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-emerald-600" size={26} />

            <h1 className="text-2xl font-bold text-slate-800">
              Safety Compliance
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Monitor PPE violations and review construction-site safety
            compliance.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPage}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* LOADING */}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          <RefreshCw size={25} className="mx-auto mb-3 animate-spin" />
          Loading compliance data...
        </div>
      ) : (
        <>
          {/* SUMMARY CARDS */}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Metric
              label="Total Inspections"
              value={statistics?.total_inspections ?? inspections.length}
              icon={ClipboardCheck}
              color="bg-blue-50 text-blue-600"
            />

            <Metric
              label="Recorded Violations"
              value={totalViolations}
              icon={AlertTriangle}
              color="bg-red-50 text-red-600"
            />

            <Metric
              label="Zones Analysed"
              value={zoneCount}
              icon={BarChart3}
              color="bg-violet-50 text-violet-600"
            />

            <Metric
              label="Checklist Compliant"
              value={`${compliantCount}/5`}
              icon={CheckCircle2}
              color="bg-emerald-50 text-emerald-600"
            />
          </div>

          {/* PPE VIOLATION GRAPH */}

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                <BarChart3 size={22} />
              </div>

              <div>
                <h2 className="font-semibold text-slate-800">
                  PPE Violation Overview
                </h2>

                <p className="text-xs text-slate-500">
                  Recorded PPE violation detections across inspections
                </p>
              </div>
            </div>

            {inspections.length === 0 ? (
              <div className="rounded-lg bg-slate-50 p-8 text-center">
                <BarChart3 className="mx-auto mb-2 text-slate-400" size={30} />

                <p className="text-sm font-medium text-slate-700">
                  No inspection data available
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Run PPE inspections to display the graph.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {PPE_TYPES.map((item) => {
                  const count = violationCounts[item.key];

                  const percentage = (count / maxViolation) * 100;

                  const Icon = item.icon;

                  return (
                    <div key={item.key}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-lg p-2 ${item.color} bg-opacity-10`}
                          >
                            <Icon
                              size={18}
                              className={
                                item.key === "no_helmet"
                                  ? "text-red-500"
                                  : item.key === "no_goggle"
                                  ? "text-amber-500"
                                  : item.key === "no_boots"
                                  ? "text-violet-500"
                                  : "text-sky-500"
                              }
                            />
                          </span>

                          <span className="text-sm font-medium text-slate-700">
                            {item.label}
                          </span>
                        </div>

                        <span className="text-sm font-bold text-slate-800">
                          {count}
                        </span>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${item.bar}`}
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                Total recorded violations
              </p>

              <p className="text-lg font-bold text-slate-800">
                {totalViolations}
              </p>
            </div>

            <p className="mt-3 text-xs leading-5 text-slate-400">
              Graph values represent recorded model violation labels, not
              verified compliance percentages. Human review is required.
            </p>
          </section>

          {/* MANUAL SAFETY CHECKLIST */}

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-800">
                  Manual Safety Checklist
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Review and save compliance status for an inspection.
                </p>
              </div>

              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
              >
                <option value="">Select inspection</option>

                {inspections.map((item) => (
                  <option key={item.id} value={item.id}>
                    Inspection #{item.id}
                    {item.zone_name ? ` - ${item.zone_name}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {selectedInspection && (
              <div className="mb-4 rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
                Reviewing Inspection #{selectedInspection.id}
                {" · "}
                {getZoneName(selectedInspection)}
              </div>
            )}

            {!selectedId && (
              <div className="mb-4 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">
                Select an inspection to review its checklist.
              </div>
            )}

            <div className="space-y-3">
              {CHECKS.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-3"
                >
                  <span className="text-sm font-medium text-slate-700">
                    {item.label}
                  </span>

                  <select
                    value={checklist[item.key]}
                    disabled={!selectedId}
                    onChange={(e) =>
                      setChecklist((previous) => ({
                        ...previous,
                        [item.key]: e.target.value,
                      }))
                    }
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 disabled:opacity-50"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* REVIEWER AND SAVE */}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <input
                value={reviewer}
                disabled={!selectedId}
                onChange={(e) => setReviewer(e.target.value)}
                placeholder="Reviewer name"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 disabled:opacity-50"
              />

              <button
                type="button"
                onClick={saveChecklist}
                disabled={!selectedId || saving}
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Checklist"}
              </button>
            </div>

            {message && (
              <p className="mt-3 text-sm text-slate-600">{message}</p>
            )}

            {/* CHECKLIST SUMMARY */}

            <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs">
              <span className="text-emerald-700">
                {compliantCount} Compliant
              </span>

              <span className="text-red-600">
                {nonCompliantCount} Non-compliant
              </span>

              <span className="text-amber-600">
                {verificationCount} Needs verification
              </span>

              <span className="text-slate-500">
                {notCheckedCount} Not checked
              </span>
            </div>
          </section>

          {/* INFORMATION NOTE */}

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={20}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <div>
                <h3 className="text-sm font-semibold text-amber-900">
                  Compliance review notice
                </h3>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  PPE graph values are based on recorded AI detections. They do
                  not independently establish compliance. The current PPE model
                  does not provide a missing-vest detection class, so safety
                  vest status must be checked manually.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
