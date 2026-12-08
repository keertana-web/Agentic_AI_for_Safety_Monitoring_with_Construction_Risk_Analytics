import { useState } from "react";
import { Clock3, FileImage, Trash2, Eye, X, LoaderCircle } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function RecentInspections({ inspections = [], onRefresh }) {
  const [selected, setSelected] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  async function deleteInspection(inspection) {
    const confirmed = window.confirm(
      `Permanently delete inspection #${inspection.id}? This cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setDeletingId(inspection.id);

    try {
      const response = await apiFetch(
        `${API_URL}/api/inspections/${inspection.id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 404 || response.status === 405
            ? "The backend does not currently support deleting inspection records. A DELETE API endpoint must be added first."
            : `Delete failed (${response.status}).`
        );
      }

      if (selected?.id === inspection.id) setSelected(null);
      await onRefresh?.();
    } catch (err) {
      setError(err.message || "Could not delete the inspection.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>Recent Inspections</h2>
          <p>Saved PPE detection results</p>
        </div>
        <span className="panel-count">{inspections.length} records</span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {inspections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <FileImage className="mx-auto mb-2 text-slate-400" size={28} />
          <p className="font-medium text-slate-700">No inspections yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Saved inspection results will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {inspections.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                    <FileImage size={21} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                      Inspection #{item.id}
                    </h3>
                    <p className="truncate text-xs text-slate-500">
                      {item.image_filename || "Image unavailable"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  title={`Delete inspection ${item.id}`}
                  aria-label={`Delete inspection ${item.id}`}
                  disabled={deletingId === item.id}
                  onClick={() => deleteInspection(item)}
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  {deletingId === item.id ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Trash2 size={17} />
                  )}
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  {item.detection_count ?? item.detections?.length ?? 0}{" "}
                  detections
                </span>

                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock3 size={13} />
                  {item.created_at
                    ? new Date(item.created_at).toLocaleDateString()
                    : "Date unavailable"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(item.detections || []).slice(0, 3).map((d, index) => (
                  <span
                    key={`${item.id}-${index}`}
                    className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600"
                  >
                    {d.class_name ?? d.class ?? d.name ?? "Unknown"}
                  </span>
                ))}
                {(item.detections?.length || 0) > 3 && (
                  <span className="px-1 py-1 text-xs text-slate-500">
                    +{item.detections.length - 3} more
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelected(item)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eye size={16} />
                View details
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspection-dialog-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="inspection-dialog-title" className="text-lg font-bold">
                  Inspection #{selected.id}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {selected.image_filename || "Image unavailable"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
              <p>
                <strong>Date:</strong>{" "}
                {selected.created_at
                  ? new Date(selected.created_at).toLocaleString()
                  : "Unavailable"}
              </p>
              <p className="mt-1">
                <strong>Total detections:</strong>{" "}
                {selected.detection_count ?? selected.detections?.length ?? 0}
              </p>
            </div>

            <h4 className="mb-2 mt-4 font-semibold">Detection results</h4>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {(selected.detections || []).map((d, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <span>{d.class_name ?? d.class ?? d.name ?? "Unknown"}</span>
                  <span className="text-slate-500">
                    {Number.isFinite(Number(d.confidence))
                      ? `${(Number(d.confidence) <= 1
                          ? Number(d.confidence) * 100
                          : Number(d.confidence)
                        ).toFixed(1)}%`
                      : "Confidence unavailable"}
                  </span>
                </div>
              ))}
              {!selected.detections?.length && (
                <p className="text-sm text-slate-500">
                  No detection details saved.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
