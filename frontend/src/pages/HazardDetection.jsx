import { useEffect, useState } from "react";
import {
  Upload,
  Image as ImageIcon,
  ShieldCheck,
  AlertTriangle,
  LoaderCircle,
  X,
  Scan,
  MapPin,
} from "lucide-react";
import { apiFetch } from "../services/api";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function HazardDetection() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [zones, setZones] = useState([]);
  const [selectedZoneId, setSelectedZoneId] = useState("");
  const [zonesLoading, setZonesLoading] = useState(true);
  const [zoneError, setZoneError] = useState("");

  const [imageDimensions, setImageDimensions] = useState({
    width: 0,
    height: 0,
  });

  const [displayDimensions, setDisplayDimensions] = useState({
    width: 0,
    height: 0,
    left: 0,
    top: 0,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadZones() {
      try {
        setZonesLoading(true);
        setZoneError("");

        const response = await apiFetch("/api/detection/zones");

        if (!response.ok) {
          throw new Error("Could not load construction zones.");
        }

        const data = await response.json();

        if (!cancelled) {
          const availableZones = data.zones || [];
          setZones(availableZones);

          if (availableZones.length > 0) {
            setSelectedZoneId(String(availableZones[0].id));
          }
        }
      } catch (err) {
        if (!cancelled) {
          setZoneError(err.message || "Unable to connect to the backend.");
        }
      } finally {
        if (!cancelled) {
          setZonesLoading(false);
        }
      }
    }

    loadZones();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function handleFileChange(event) {
    const selected = event.target.files?.[0];
    event.target.value = "";

    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError("Image size must be 10 MB or less.");
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResult(null);
    setError("");

    setImageDimensions({ width: 0, height: 0 });

    setDisplayDimensions({
      width: 0,
      height: 0,
      left: 0,
      top: 0,
    });
  }

  function clearImage() {
    setFile(null);
    setPreview("");
    setResult(null);
    setError("");

    setImageDimensions({ width: 0, height: 0 });

    setDisplayDimensions({
      width: 0,
      height: 0,
      left: 0,
      top: 0,
    });
  }

  function updateImageDimensions(event) {
    const image = event.currentTarget;
    const width = image.naturalWidth;
    const height = image.naturalHeight;

    setImageDimensions({ width, height });

    const container = image.parentElement;

    if (!container || !width || !height) return;

    const containerWidth = container.clientWidth;
    const containerHeight = image.clientHeight;

    const scale = Math.min(containerWidth / width, containerHeight / height);

    const displayedWidth = width * scale;
    const displayedHeight = height * scale;

    setDisplayDimensions({
      width: displayedWidth,
      height: displayedHeight,
      left: (containerWidth - displayedWidth) / 2,
      top: (containerHeight - displayedHeight) / 2,
    });
  }

  async function detectPPE() {
    if (!selectedZoneId) {
      setError("Please select a construction zone.");
      return;
    }

    if (!file) {
      setError("Please select a construction-site image first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();

      formData.append("file", file);
      formData.append("zone_id", selectedZoneId);

      const response = await apiFetch("/api/detection/ppe", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let message = `Detection request failed (${response.status}).`;

        try {
          const details = await response.json();

          if (details.detail) {
            message = details.detail;
          }
        } catch {
          // Keep the default error message.
        }

        throw new Error(message);
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err.message ||
          "Could not connect to the backend. Check that the API is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wider text-orange-600">
          AI SAFETY ANALYSIS
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          PPE Hazard Detection
        </h1>

        <p className="mt-2 text-slate-500">
          Select a construction zone and upload an image to check for detectable
          safety equipment and potential PPE violations.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-100 p-3 text-orange-600">
              <Upload size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">Upload image</h2>
              <p className="text-sm text-slate-500">
                JPG, PNG, or WebP · Max 10 MB
              </p>
            </div>
          </div>

          <div className="mt-6">
            <label
              htmlFor="construction-zone"
              className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"
            >
              <MapPin size={17} className="text-orange-500" />
              Select Construction Zone
            </label>

            <select
              id="construction-zone"
              value={selectedZoneId}
              onChange={(event) => {
                setSelectedZoneId(event.target.value);
                setResult(null);
                setError("");
              }}
              disabled={zonesLoading || zones.length === 0 || loading}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-100"
            >
              {zonesLoading && <option value="">Loading zones...</option>}

              {!zonesLoading && zones.length === 0 && (
                <option value="">No zones available</option>
              )}

              {zones.map((zone) => (
                <option key={zone.id} value={String(zone.id)}>
                  {zone.name}
                </option>
              ))}
            </select>

            {selectedZoneId && (
              <p className="mt-2 text-xs text-slate-500">
                {
                  zones.find((zone) => String(zone.id) === selectedZoneId)
                    ?.description
                }
              </p>
            )}

            {zoneError && (
              <p className="mt-2 text-sm text-red-600">{zoneError}</p>
            )}
          </div>

          <label className="mt-6 flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-orange-400 hover:bg-orange-50">
            <ImageIcon size={34} className="text-slate-400" />

            <span className="mt-3 font-medium text-slate-700">
              Choose a construction-site image
            </span>

            <span className="mt-1 text-sm text-slate-500">
              Select an image from your computer
            </span>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>

          {preview && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">
                  Selected image
                </span>

                <button
                  type="button"
                  onClick={clearImage}
                  className="flex items-center gap-1 text-sm text-slate-500 hover:text-red-600"
                >
                  <X size={16} /> Remove
                </button>
              </div>

              <div className="relative mx-auto w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={preview}
                  alt="Selected construction site"
                  onLoad={updateImageDimensions}
                  className="block h-auto max-h-96 w-full object-contain"
                />

                {result && imageDimensions.width > 0 && (
                  <div
                    className="pointer-events-none absolute"
                    style={{
                      left: displayDimensions.left,
                      top: displayDimensions.top,
                      width: displayDimensions.width,
                      height: displayDimensions.height,
                    }}
                  >
                    {result.detections?.map((detection, index) => {
                      const box = detection.bbox;

                      if (!Array.isArray(box) || box.length !== 4) {
                        return null;
                      }

                      const [x1, y1, x2, y2] = box;

                      const left = (x1 / imageDimensions.width) * 100;
                      const top = (y1 / imageDimensions.height) * 100;
                      const width = ((x2 - x1) / imageDimensions.width) * 100;
                      const height = ((y2 - y1) / imageDimensions.height) * 100;

                      return (
                        <div
                          key={`${detection.class_name}-${index}`}
                          className="absolute border-2 border-green-500"
                          style={{
                            left: `${left}%`,
                            top: `${top}%`,
                            width: `${width}%`,
                            height: `${height}%`,
                          }}
                        >
                          <span className="absolute left-0 top-0 -translate-y-full whitespace-nowrap rounded-t bg-green-600 px-1.5 py-1 text-xs font-semibold text-white">
                            {detection.class_name}{" "}
                            {typeof detection.confidence === "number"
                              ? `${(detection.confidence * 100).toFixed(0)}%`
                              : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="mt-2 truncate text-sm text-slate-500">
                {file?.name}
              </p>

              {result && (
                <p className="mt-2 flex items-center gap-2 text-sm text-green-700">
                  <Scan size={16} />
                  Green boxes indicate model detections.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={detectPPE}
            disabled={
              !file ||
              !selectedZoneId ||
              loading ||
              zonesLoading ||
              zones.length === 0
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Analyzing image...
              </>
            ) : (
              <>
                <ShieldCheck size={18} />
                Detect PPE
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Detection Results
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Results returned by your PPE detection API.
          </p>

          {error && (
            <div className="mt-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertTriangle size={20} className="shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!result && !error && (
            <div className="mt-6 flex min-h-56 flex-col items-center justify-center rounded-xl bg-slate-50 p-6 text-center">
              <ShieldCheck size={38} className="text-slate-300" />
              <p className="mt-3 font-medium text-slate-600">No analysis yet</p>
              <p className="mt-1 text-sm text-slate-400">
                Select a zone, choose an image and click Detect PPE.
              </p>
            </div>
          )}

          {result && (
            <div className="mt-5 space-y-5">
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-orange-700">
                  <MapPin size={17} />
                  Inspection Zone
                </p>

                <p className="mt-1 text-lg font-bold text-orange-900">
                  {result.zone_name || "Zone information unavailable"}
                </p>

                <p className="mt-1 text-xs text-orange-700">
                  Inspection ID: {result.inspection_id ?? "Not saved"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-sm text-blue-700">Detections returned</p>
                  <p className="mt-1 text-2xl font-bold text-blue-900">
                    {result.count ?? result.detections?.length ?? 0}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-100 p-4">
                  <p className="text-sm text-slate-600">Model</p>
                  <p className="mt-1 break-words text-sm font-bold text-slate-900">
                    {result.model ?? "PPE detection"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Safety status</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {result.safety_status || "Review"}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  Risk level: {result.risk_level || "Review"}
                </p>

                {result.safety_summary && (
                  <p className="mt-2 text-sm text-slate-600">
                    {result.safety_summary}
                  </p>
                )}
              </div>

              {result.detections?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="px-2 py-3 font-medium">
                          Detected class
                        </th>
                        <th className="px-2 py-3 font-medium">Confidence</th>
                        <th className="px-2 py-3 font-medium">Bounding box</th>
                      </tr>
                    </thead>

                    <tbody>
                      {result.detections.map((detection, index) => (
                        <tr
                          key={`${detection.class_name}-${index}`}
                          className="border-b border-slate-100"
                        >
                          <td className="px-2 py-3 font-medium text-slate-800">
                            {detection.class_name}
                          </td>
                          <td className="px-2 py-3 text-slate-600">
                            {typeof detection.confidence === "number"
                              ? `${(detection.confidence * 100).toFixed(1)}%`
                              : "—"}
                          </td>
                          <td className="px-2 py-3 text-xs text-slate-500">
                            {Array.isArray(detection.bbox)
                              ? detection.bbox
                                  .map((n) => Number(n).toFixed(1))
                                  .join(", ")
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  The API returned no detections. This does not guarantee that
                  the image is hazard-free.
                </p>
              )}

              <p className="text-xs leading-5 text-slate-500">
                Prototype results only. Detection errors or missed objects are
                possible. A qualified safety professional must verify findings.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
