import { useEffect, useState } from "react";

import {
  Camera,
  Upload,
  X,
  LoaderCircle,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import { apiFetch } from "../services/api";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function SiteMonitoring() {
  const [zones, setZones] = useState([]);
  const [zoneId, setZoneId] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingZones, setLoadingZones] = useState(true);

  // Load zones from backend
  async function loadZones() {
    setLoadingZones(true);
    setError("");

    try {
      const response = await apiFetch("/api/detection/zones");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load site zones.");
      }

      const availableZones = Array.isArray(data) ? data : data.zones || [];

      setZones(availableZones);

      if (availableZones.length > 0) {
        setZoneId((current) => {
          const exists = availableZones.some(
            (zone) => String(zone.id) === String(current)
          );

          return exists ? current : String(availableZones[0].id);
        });
      } else {
        setZoneId("");
      }
    } catch (err) {
      console.error("Zone loading error:", err);
      setError(err.message || "Could not load construction-site zones.");
    } finally {
      setLoadingZones(false);
    }
  }

  useEffect(() => {
    loadZones();
  }, []);

  // Release preview URL when it changes or page unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Image selection
  function handleImageChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("The image must be 10 MB or smaller.");
      return;
    }

    setSelectedImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError("");
  }

  // Clear selected image
  function clearImage() {
    if (isLoading) return;

    setSelectedImage(null);
    setPreviewUrl("");
    setResult(null);
    setError("");
  }

  // PPE detection
  async function runDetection() {
    if (!selectedImage) {
      setError("Please select a construction-site image.");
      return;
    }

    if (!zoneId) {
      setError("Please select a construction-site zone.");
      return;
    }

    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();

      formData.append("file", selectedImage);
      formData.append("zone_id", String(zoneId));

      const response = await apiFetch("/api/detection/ppe", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }

        if (response.status === 422) {
          const details = Array.isArray(data.detail)
            ? data.detail
                .map((item) => `${item.loc?.join(".")}: ${item.msg}`)
                .join("; ")
            : data.detail;

          throw new Error(details || "Please check the inspection fields.");
        }

        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : `PPE detection failed (${response.status}).`
        );
      }

      setResult(data);
    } catch (err) {
      console.error("Site monitoring error:", err);
      setError(
        err.message ||
          "Could not connect to the backend. Check that your backend is running."
      );
    } finally {
      setIsLoading(false);
    }
  }

  const detections = Array.isArray(result?.detections) ? result.detections : [];

  const detectionCount = result?.count ?? detections.length;

  const safetyStatus =
    result?.safety_status ?? result?.safety_result?.safety_status ?? "";

  const riskLevel =
    result?.risk_level ?? result?.safety_result?.risk_level ?? "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <Camera size={26} />
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
                BuildSure AI
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Site Monitoring
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Monitor construction-site conditions using AI-powered image
                inspection and personal protective equipment detection.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-xs font-semibold text-green-700">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            PPE Detection Available
          </span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Image upload */}
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
            {!previewUrl ? (
              <label className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-lg text-center transition hover:bg-blue-50">
                <div className="rounded-full bg-blue-100 p-4 text-blue-700">
                  <Upload size={32} />
                </div>

                <span className="mt-4 font-semibold text-slate-800">
                  Choose a construction-site image
                </span>

                <span className="mt-2 text-sm text-slate-500">
                  Upload JPG, PNG, or WebP
                </span>

                <span className="mt-1 text-xs text-slate-400">
                  Maximum file size: 10 MB
                </span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleImageChange}
                />
              </label>
            ) : (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {selectedImage?.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {(selectedImage.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={clearImage}
                    disabled={isLoading}
                    aria-label="Clear selected image"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-200 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>

                <img
                  src={previewUrl}
                  alt="Selected construction site"
                  className="max-h-96 w-full rounded-lg bg-white object-contain"
                />
              </div>
            )}
          </div>

          {/* Inspection controls */}
          <div className="flex flex-col justify-center">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck size={21} className="text-blue-700" />

              <h2 className="text-lg font-semibold text-slate-900">
                Inspection Controls
              </h2>
            </div>

            <p className="text-sm leading-6 text-slate-500">
              Select a site zone and image to run the existing BuildSure AI PPE
              detector. Successful inspections are saved through the backend
              inspection workflow.
            </p>

            {/* Zone selection */}
            <div className="mt-5">
              <label
                htmlFor="zone-select"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Construction Site Zone
              </label>

              <div className="flex gap-2">
                <select
                  id="zone-select"
                  value={zoneId}
                  onChange={(event) => {
                    setZoneId(event.target.value);
                    setResult(null);
                  }}
                  disabled={loadingZones || zones.length === 0 || isLoading}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                >
                  <option value="">
                    {loadingZones ? "Loading zones..." : "Select a zone"}
                  </option>

                  {zones.map((zone) => (
                    <option key={zone.id} value={String(zone.id)}>
                      {zone.name || zone.zone_name || `Zone ${zone.id}`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={loadZones}
                  disabled={loadingZones || isLoading}
                  title="Refresh zones"
                  className="rounded-lg border border-slate-300 px-3 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RefreshCw
                    size={18}
                    className={loadingZones ? "animate-spin" : ""}
                  />
                </button>
              </div>

              {!loadingZones && zones.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  No site zones are available. Please create a zone before
                  running an inspection.
                </p>
              )}
            </div>

            <div className="mt-5 space-y-3">
              {[
                "Helmet and PPE detection",
                "Detection confidence and bounding boxes",
                "Inspection history and risk evaluation",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"
                >
                  <CheckCircle2 size={18} className="text-green-600" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={runDetection}
              disabled={!selectedImage || !zoneId || isLoading || loadingZones}
              className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Analyzing image...
                </>
              ) : (
                <>
                  <ShieldCheck size={19} />
                  Run PPE Inspection
                </>
              )}
            </button>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Inspection results */}
      {result && (
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
              Analysis completed
            </p>

            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Inspection Results
            </h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard label="Objects Detected" value={detectionCount} />

            <ResultCard
              label="Safety Status"
              value={safetyStatus || "Not provided"}
            />

            <ResultCard
              label="Risk Level"
              value={riskLevel || "Not provided"}
            />

            <ResultCard
              label="Inspection ID"
              value={
                result.inspection_id
                  ? `#${result.inspection_id}`
                  : "Not provided"
              }
            />
          </div>

          <div className="mt-7">
            <h3 className="mb-4 font-semibold text-slate-900">
              Detected Objects
            </h3>

            {detections.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-3">Detected Class</th>
                      <th className="p-3">Confidence</th>
                      <th className="p-3">Bounding Box</th>
                    </tr>
                  </thead>

                  <tbody>
                    {detections.map((item, index) => (
                      <tr
                        key={`${item.class_id ?? "class"}-${index}`}
                        className="border-t border-slate-100"
                      >
                        <td className="p-3 font-medium text-slate-800">
                          {item.class_name ?? item.class ?? "Unknown"}
                        </td>

                        <td className="p-3 text-slate-600">
                          {Number(item.confidence * 100).toFixed(1)}%
                        </td>

                        <td className="p-3 text-slate-600">
                          {Array.isArray(item.bbox)
                            ? item.bbox
                                .map((value) => Number(value).toFixed(1))
                                .join(", ")
                            : "Not available"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                No objects were detected above the model's confidence threshold.
                This does not prove that the site is safe.
              </div>
            )}
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 p-4">
            <p className="text-sm leading-6 text-slate-600">
              AI predictions are preliminary. A qualified person must verify
              site safety conditions. The model may miss PPE violations or
              incorrectly classify objects.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

function ResultCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>

      <p className="mt-2 break-words text-xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}
