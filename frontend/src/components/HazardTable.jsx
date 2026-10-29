import { useMemo, useState } from "react";
import { AlertTriangle, Search, Eye, ShieldAlert } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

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

function getDetectionClass(detection) {
  return String(
    detection?.class_name ?? detection?.class ?? detection?.name ?? ""
  )
    .toLowerCase()
    .replaceAll(" ", "_");
}

export default function HazardTable({ inspections = [], onRefresh }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const alerts = useMemo(() => {
    return inspections
      .flatMap((inspection) => {
        const detections = Array.isArray(inspection.detections)
          ? inspection.detections
          : [];

        return detections
          .map((detection, index) => {
            const detectionClass = getDetectionClass(detection);
            const title = violationLabels[detectionClass];

            // Only create alerts for recorded missing-PPE labels.
            if (!title) return null;

            return {
              id: `${inspection.id}-${detectionClass}-${index}`,
              inspectionId: inspection.id,
              title,
              detectionClass,
              confidence: detection.confidence,
              timestamp: inspection.created_at,
              image: inspection.image_filename,
            };
          })
          .filter(Boolean);
      })
      .sort((a, b) => {
        return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
      });
  }, [inspections]);

  const filteredAlerts = alerts.filter((alert) => {
    const matchesSearch =
      alert.title.toLowerCase().includes(search.toLowerCase()) ||
      String(alert.inspectionId).toLowerCase().includes(search.toLowerCase());

    const matchesFilter = filter === "all" || alert.detectionClass === filter;

    return matchesSearch && matchesFilter;
  });

  async function handleRefresh() {
    if (!onRefresh) return;

    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>Recent Safety Alerts</h2>
          <p>Potential PPE violations recorded by inspections</p>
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
            aria-label="Search safety findings"
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter safety findings"
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        >
          <option value="all">All PPE findings</option>
          <option value="no_helmet">Missing helmet</option>
          <option value="no_goggle">Missing goggles</option>
          <option value="no_boots">Missing boots</option>
          <option value="no_gloves">Missing gloves</option>
        </select>

        {onRefresh && (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        )}
      </div>

      <div className="table-scroll">
        <table className="hazard-table">
          <thead>
            <tr>
              <th>Finding</th>
              <th>Inspection</th>
              <th>Confidence</th>
              <th>Recorded At</th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {filteredAlerts.map((alert) => (
              <tr key={alert.id}>
                <td>
                  <span className="hazard-name">
                    <AlertTriangle size={16} />
                    {alert.title}
                  </span>
                </td>

                <td>#{alert.inspectionId}</td>

                <td>
                  {Number.isFinite(Number(alert.confidence))
                    ? `${(Number(alert.confidence) <= 1
                        ? Number(alert.confidence) * 100
                        : Number(alert.confidence)
                      ).toFixed(1)}%`
                    : "Not available"}
                </td>

                <td>{formatDate(alert.timestamp)}</td>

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

            {filteredAlerts.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center">
                  <ShieldAlert
                    size={25}
                    className="mx-auto mb-2 text-slate-400"
                  />
                  <p className="font-medium text-slate-700">
                    No matching findings
                  </p>
                  <p className="text-sm text-slate-500">
                    Try another filter or check for new inspection results.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="demo-note">
        Findings are derived from recorded model labels. They require human
        verification and do not establish that a worker is unsafe.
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
                  Inspection #{selectedAlert.inspectionId}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-slate-500">Recorded finding</p>
                <p className="font-medium">{selectedAlert.title}</p>
              </div>

              <div>
                <p className="text-slate-500">Model confidence</p>
                <p className="font-medium">
                  {Number.isFinite(Number(selectedAlert.confidence))
                    ? `${(Number(selectedAlert.confidence) <= 1
                        ? Number(selectedAlert.confidence) * 100
                        : Number(selectedAlert.confidence)
                      ).toFixed(1)}%`
                    : "Not available"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Inspection date</p>
                <p className="font-medium">
                  {formatDate(selectedAlert.timestamp)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Image filename</p>
                <p className="break-all font-medium">
                  {selectedAlert.image || "Not available"}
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
