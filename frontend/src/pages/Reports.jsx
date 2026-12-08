import { useEffect, useState } from "react";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
  FileText,
  ClipboardCheck,
  Activity,
  AlertTriangle,
  Download,
  RefreshCw,
  FileSpreadsheet,
  FileDown,
} from "lucide-react";

import { apiFetch } from "../services/api";

function escapeCSV(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function getDetections(inspection) {
  if (Array.isArray(inspection.detections)) {
    return inspection.detections;
  }

  if (typeof inspection.detections_json === "string") {
    try {
      const parsed = JSON.parse(inspection.detections_json);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  if (Array.isArray(inspection.detections_json)) {
    return inspection.detections_json;
  }

  return [];
}

export default function Reports() {
  const [statistics, setStatistics] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD REPORT DATA
  // ==========================================

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, inspectionsResponse] = await Promise.all([
        apiFetch("/api/statistics"),
        apiFetch("/api/inspections?limit=100"),
      ]);

      if (!statsResponse.ok) {
        throw new Error(`Statistics request failed: ${statsResponse.status}`);
      }

      if (!inspectionsResponse.ok) {
        throw new Error(
          `Inspections request failed: ${inspectionsResponse.status}`
        );
      }

      const statsData = await statsResponse.json();
      const inspectionsData = await inspectionsResponse.json();

      setStatistics(statsData);

      const records = Array.isArray(inspectionsData)
        ? inspectionsData
        : inspectionsData.inspections ?? inspectionsData.data ?? [];

      setInspections(records);
    } catch (err) {
      console.error("Reports loading error:", err);

      setError(
        err.message ||
          "Could not load reports. Please check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  // ==========================================
  // CSV EXPORT
  // ==========================================

  function exportCSV() {
    const headers = [
      "Inspection ID",
      "Date and Time",
      "Image Filename",
      "Detection Count",
      "Detected Classes",
      "Recorded Missing PPE Labels",
    ];

    const rows = inspections.map((inspection) => {
      const detections = getDetections(inspection);

      const classes = detections.map(
        (item) => item.class_name ?? item.class ?? item.name ?? "Unknown"
      );

      const missingPPE = classes.filter((name) =>
        String(name).toLowerCase().startsWith("no_")
      );

      return [
        inspection.id,
        inspection.created_at
          ? new Date(inspection.created_at).toLocaleString()
          : "",
        inspection.image_filename ?? "",
        inspection.detection_count ?? detections.length,
        classes.join("; "),
        missingPPE.join("; "),
      ];
    });

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `buildsure-inspection-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  // ==========================================
  // PDF EXPORT
  // ==========================================

  function downloadPDF() {
    if (!inspections.length) return;

    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("BuildSure AI", 14, 18);

    doc.setFontSize(14);
    doc.text("Inspection Report", 14, 28);

    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 36);

    doc.text(`Records included: ${inspections.length}`, 14, 44);

    autoTable(doc, {
      startY: 52,

      head: [["ID", "Date", "Image", "Detections", "Detected Classes"]],

      body: inspections.map((item) => {
        const detections = getDetections(item);

        return [
          `#${item.id}`,
          item.created_at
            ? new Date(item.created_at).toLocaleString()
            : "Unavailable",
          item.image_filename || "Unavailable",
          item.detection_count ?? detections.length,
          detections
            .map((d) => d.class_name ?? d.class ?? d.name ?? "Unknown")
            .join(", ") || "None recorded",
        ];
      }),

      styles: {
        fontSize: 7,
        cellPadding: 2,
        overflow: "linebreak",
      },

      headStyles: {
        fillColor: [25, 45, 75],
      },

      margin: {
        left: 10,
        right: 10,
      },
    });

    const finalY = doc.lastAutoTable?.finalY ?? 60;

    doc.setFontSize(9);

    doc.text(
      "Limitations: Experimental model detections may miss hazards. Findings require human verification.",
      14,
      Math.min(finalY + 10, 280),
      { maxWidth: 180 }
    );

    doc.save("BuildSure_AI_Inspection_Report.pdf");
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  const breakdown = statistics?.ppe_violation_breakdown ?? {};

  const recordedViolations =
    Number(statistics?.total_ppe_violations) ||
    Object.values(breakdown).reduce(
      (sum, count) => sum + (Number(count) || 0),
      0
    );

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <section className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            BuildSure AI
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900">Reports</h1>

          <p className="mt-2 text-sm text-slate-500">
            Review saved inspection records and generate downloadable reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadReports}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={exportCSV}
            disabled={loading || inspections.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={downloadPDF}
            disabled={loading || inspections.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileDown size={18} />
            Download PDF
          </button>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={loadReports}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* LOADING */}

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-slate-600 shadow-sm">
          <RefreshCw className="mx-auto mb-3 animate-spin" size={25} />
          Loading report data...
        </div>
      ) : (
        <>
          {/* SUMMARY CARDS */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryCard
              icon={<ClipboardCheck size={22} />}
              label="Total Inspections"
              value={statistics?.total_inspections ?? inspections.length}
            />

            <SummaryCard
              icon={<Activity size={22} />}
              label="Total Detections"
              value={statistics?.total_detections ?? 0}
            />

            <SummaryCard
              icon={<AlertTriangle size={22} />}
              label="Recorded PPE Violations"
              value={recordedViolations}
            />
          </div>

          {/* INSPECTION REPORT TABLE */}

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileSpreadsheet size={24} className="text-blue-600" />

                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Inspection Report
                  </h2>

                  <p className="text-sm text-slate-500">
                    {inspections.length} saved records loaded, up to 100.
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                PostgreSQL Records
              </span>
            </div>

            {inspections.length === 0 ? (
              <div className="py-10 text-center">
                <FileText size={35} className="mx-auto mb-3 text-slate-300" />

                <p className="text-sm font-medium text-slate-700">
                  No inspection records available
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Complete an inspection to generate a report.
                </p>
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="px-3 py-3 font-medium">ID</th>

                      <th className="px-3 py-3 font-medium">Date and time</th>

                      <th className="px-3 py-3 font-medium">Image</th>

                      <th className="px-3 py-3 font-medium">Detections</th>

                      <th className="px-3 py-3 font-medium">
                        Detected classes
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {inspections.map((inspection) => {
                      const detections = getDetections(inspection);

                      return (
                        <tr
                          key={inspection.id}
                          className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                        >
                          <td className="px-3 py-4 font-semibold text-slate-800">
                            #{inspection.id}
                          </td>

                          <td className="whitespace-nowrap px-3 py-4 text-slate-600">
                            {inspection.created_at
                              ? new Date(inspection.created_at).toLocaleString()
                              : "Not available"}
                          </td>

                          <td className="max-w-48 break-all px-3 py-4 text-slate-600">
                            {inspection.image_filename || "Not available"}
                          </td>

                          <td className="px-3 py-4 text-slate-700">
                            {inspection.detection_count ?? detections.length}
                          </td>

                          <td className="max-w-64 px-3 py-4 text-slate-600">
                            {detections
                              .map(
                                (item) =>
                                  item.class_name ??
                                  item.class ??
                                  item.name ??
                                  "Unknown"
                              )
                              .join(", ") || "None recorded"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-4 text-xs text-slate-500">
              Exports include the inspection records currently loaded by this
              page.
            </p>
          </div>

          {/* REPORT LIMITATIONS */}

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <FileText size={22} className="mt-0.5 shrink-0 text-amber-700" />

              <div>
                <h2 className="font-semibold text-amber-900">
                  Report limitations
                </h2>

                <p className="mt-2 text-sm leading-6 text-amber-800">
                  Reports summarize saved model detections. The detector is
                  experimental and may miss PPE violations. These reports are
                  not a safety certification or proof of regulatory compliance.
                  Human verification is required.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

// ==========================================
// REUSABLE SUMMARY CARD
// ==========================================

function SummaryCard({ icon, label, value }) {
  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>

        <span className="rounded-lg bg-blue-50 p-2 text-blue-700">{icon}</span>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">
        {Number(value).toLocaleString("en-IN")}
      </p>
    </article>
  );
}
