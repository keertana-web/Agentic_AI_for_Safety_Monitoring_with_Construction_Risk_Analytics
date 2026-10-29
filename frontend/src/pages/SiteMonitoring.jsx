// export default function SiteMonitoring() {
//   return (
//     <section className="rounded-2xl bg-white p-8 shadow-sm">
//       <h1 className="text-2xl font-bold">Site Monitoring</h1>

//       <p className="mt-3 text-slate-500">
//         Construction-site image and video monitoring will be implemented here.
//       </p>
//     </section>
//   );
// }

import { useEffect, useState } from "react";
import { Camera, Upload, X, LoaderCircle, ShieldCheck } from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/detection/ppe";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function SiteMonitoring() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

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

  function clearImage() {
    setSelectedImage(null);
    setPreviewUrl("");
    setResult(null);
    setError("");
  }

  async function runDetection() {
    if (!selectedImage || isLoading) return;

    setIsLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedImage);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "PPE detection failed. Please try again."
        );
      }

      setResult(data);
    } catch (err) {
      setError(
        err.message ||
          "Could not connect to the backend. Check that your backend is running."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
            <Camera size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Site Monitoring
            </h1>
            <p className="mt-2 text-slate-500">
              Upload a construction-site image to inspect visible objects and
              personal protective equipment (PPE).
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-dashed border-slate-300 p-5">
            {!previewUrl ? (
              <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center text-center">
                <Upload size={36} className="text-blue-600" />
                <span className="mt-4 font-semibold text-slate-800">
                  Choose a site image
                </span>
                <span className="mt-2 text-sm text-slate-500">
                  JPG, PNG, or WebP · Maximum 10 MB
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
                  <p className="truncate text-sm font-medium text-slate-700">
                    {selectedImage?.name}
                  </p>
                  <button
                    type="button"
                    onClick={clearImage}
                    disabled={isLoading}
                    aria-label="Clear selected image"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>
                <img
                  src={previewUrl}
                  alt="Selected construction site"
                  className="max-h-96 w-full rounded-lg object-contain"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <h2 className="text-lg font-semibold text-slate-900">
              Inspection controls
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Run the existing BuildSure AI PPE detector on your selected image.
              Detection results are saved to inspection history when the backend
              database is available.
            </p>

            <button
              type="button"
              onClick={runDetection}
              disabled={!selectedImage || isLoading}
              className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <LoaderCircle size={19} className="animate-spin" />
                  Analyzing image...
                </>
              ) : (
                <>
                  <ShieldCheck size={19} />
                  Run PPE inspection
                </>
              )}
            </button>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
          </div>
        </div>
      </section>

      {result && (
        <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">
            Inspection results
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Objects detected</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {result.count}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Image</p>
              <p className="mt-2 break-all font-medium text-slate-800">
                {selectedImage?.name}
              </p>
            </div>
          </div>

          {result.detections?.length > 0 ? (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3">Detected class</th>
                    <th className="p-3">Confidence</th>
                    <th className="p-3">Bounding box (x1, y1, x2, y2)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.detections.map((item, index) => (
                    <tr
                      key={`${item.class_id}-${index}`}
                      className="border-b border-slate-100"
                    >
                      <td className="p-3 font-medium text-slate-800">
                        {item.class_name}
                      </td>
                      <td className="p-3">
                        {(item.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="p-3">
                        {item.bbox
                          .map((value) => Number(value).toFixed(1))
                          .join(", ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
              No objects were detected above the model's confidence threshold.
              This does not prove the site is safe.
            </p>
          )}

          <p className="mt-5 text-sm text-slate-500">
            AI predictions are preliminary. A qualified person must verify
            safety conditions; missed detections are possible.
          </p>
        </section>
      )}
    </div>
  );
}
