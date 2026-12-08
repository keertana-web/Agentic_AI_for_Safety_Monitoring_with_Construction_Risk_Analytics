import { useEffect, useState } from "react";
import {
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  TrendingUp,
  LoaderCircle,
  IndianRupee,
  Upload,
  Download,
  Paperclip,
} from "lucide-react";
import { apiFetch } from "../services/api";

const API_BASE = "/api";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Expected JSON but received ${
        contentType || "unknown content type"
      }. Check the API URL and Vite proxy.`
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : data.message || "API request failed."
    );
  }

  return data;
}

function formatINR(amount) {
  if (amount == null || Number.isNaN(Number(amount))) {
    return "Not calculated";
  }

  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function SeverityBadge({ severity }) {
  const value = (severity || "Unknown").toLowerCase();

  const colors = {
    low: "insurance-badge-low",
    moderate: "insurance-badge-moderate",
    high: "insurance-badge-high",
    critical: "insurance-badge-critical",
  };

  return (
    <span className={`insurance-badge ${colors[value] || ""}`}>
      {severity || "Unknown"}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function Insurance() {
  const [inspections, setInspections] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [selectedInspection, setSelectedInspection] = useState("");
  const [selectedAssessment, setSelectedAssessment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Insurance evidence state
  const [evidence, setEvidence] = useState([]);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [evidenceCategory, setEvidenceCategory] = useState("Inspection Photo");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [uploadedBy, setUploadedBy] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [evidenceError, setEvidenceError] = useState("");
  const [evidenceMessage, setEvidenceMessage] = useState("");

  // Load inspections and previously generated assessments.
  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [inspectionResponse, assessmentResponse] = await Promise.all([
        apiFetch(`${API_BASE}/inspections`),
        apiFetch(`${API_BASE}/insurance-assessments?limit=100`),
      ]);

      const inspectionData = await readApiResponse(inspectionResponse);
      const assessmentData = await readApiResponse(assessmentResponse);

      const inspectionList = Array.isArray(inspectionData)
        ? inspectionData
        : inspectionData.inspections || [];

      const assessmentList = Array.isArray(assessmentData)
        ? assessmentData
        : assessmentData.insurance_assessments || [];

      setInspections(inspectionList);
      setAssessments(assessmentList);

      if (inspectionList.length > 0) {
        setSelectedInspection((current) => {
          const stillExists = inspectionList.some(
            (item) => String(item.id) === String(current)
          );

          return stillExists ? current : String(inspectionList[0].id);
        });
      } else {
        setSelectedInspection("");
      }

      setSelectedAssessment((current) => {
        if (!assessmentList.length) return null;

        if (current) {
          return (
            assessmentList.find((item) => item.id === current.id) ||
            assessmentList[0]
          );
        }

        return assessmentList[0];
      });
    } catch (err) {
      setError(err.message || "Failed to load insurance data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Generate and save a new insurance assessment.
  async function generateAssessment() {
    if (!selectedInspection) {
      setError("Please select an inspection first.");
      return;
    }

    setGenerating(true);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch(
        `${API_BASE}/insurance-assessments/generate/${selectedInspection}`,
        { method: "POST" }
      );

      const data = await readApiResponse(response);
      const saved = data.insurance_assessment;

      setMessage(data.message || "Assessment generated successfully.");

      await loadData();

      if (saved) {
        setSelectedAssessment(saved);
      }
    } catch (err) {
      setError(err.message || "Assessment generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  // Show an assessment belonging to the selected inspection.
  const displayedAssessment =
    selectedAssessment &&
    String(selectedAssessment.inspection_id) === String(selectedInspection)
      ? selectedAssessment
      : assessments.find(
          (item) => String(item.inspection_id) === String(selectedInspection)
        ) || null;

  const currentInspection = inspections.find(
    (item) => String(item.id) === String(selectedInspection)
  );

  const assessment = displayedAssessment?.assessment || {};
  const exposure = assessment.exposure || {};

  const exposureBreakdown = Array.isArray(exposure.breakdown)
    ? exposure.breakdown
    : [];

  const history = assessments;
  const exposureAmount = exposure.estimated_amount;

  const hasExposureAmount =
    exposureAmount !== null &&
    exposureAmount !== undefined &&
    !Number.isNaN(Number(exposureAmount));

  // Retrieve evidence belonging to the selected assessment.
  useEffect(() => {
    let cancelled = false;

    async function fetchEvidence() {
      if (!displayedAssessment?.id) {
        setEvidence([]);
        setEvidenceError("");
        return;
      }

      setEvidenceLoading(true);
      setEvidenceError("");

      try {
        const response = await apiFetch(
          `${API_BASE}/insurance-assessments/${displayedAssessment.id}/evidence`
        );

        const data = await readApiResponse(response);

        if (!cancelled) {
          setEvidence(data.evidence || []);
        }
      } catch (err) {
        if (!cancelled) {
          setEvidence([]);
          setEvidenceError(
            err.message || "Could not retrieve insurance evidence."
          );
        }
      } finally {
        if (!cancelled) {
          setEvidenceLoading(false);
        }
      }
    }

    fetchEvidence();

    return () => {
      cancelled = true;
    };
  }, [displayedAssessment?.id]);

  // Validate the selected file.
  function handleFileChange(event) {
    const file = event.target.files?.[0];

    setEvidenceError("");
    setEvidenceMessage("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (
      !ALLOWED_FILE_TYPES.includes(file.type) ||
      !allowedExtensions.includes(extension)
    ) {
      setSelectedFile(null);
      event.target.value = "";
      setEvidenceError("Choose a JPG, JPEG, PNG, WEBP, or PDF file.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      event.target.value = "";
      setEvidenceError("File size cannot exceed 10 MB.");
      return;
    }

    setSelectedFile(file);
  }

  // Upload evidence for the currently selected assessment.
  async function uploadEvidence(event) {
    event.preventDefault();

    if (!displayedAssessment?.id) {
      setEvidenceError("Please select an insurance assessment first.");
      return;
    }

    if (!selectedFile) {
      setEvidenceError("Please choose a file to upload.");
      return;
    }

    if (!evidenceCategory.trim()) {
      setEvidenceError("Please enter an evidence category.");
      return;
    }

    setUploading(true);
    setEvidenceError("");
    setEvidenceMessage("");

    try {
      const formData = new FormData();

      formData.append(
        "inspection_id",
        String(displayedAssessment.inspection_id)
      );
      formData.append("assessment_id", String(displayedAssessment.id));
      formData.append("category", evidenceCategory.trim());
      formData.append("description", evidenceDescription.trim());
      formData.append("uploaded_by", uploadedBy.trim());
      formData.append("file", selectedFile);

      const response = await apiFetch(`${API_BASE}/insurance-evidence/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await readApiResponse(response);

      setEvidenceMessage(
        data.message || "Insurance evidence uploaded successfully."
      );

      setSelectedFile(null);
      setEvidenceDescription("");

      const fileInput = document.getElementById("insurance-evidence-file");

      if (fileInput) {
        fileInput.value = "";
      }

      // Refresh the evidence list after a successful upload.
      const evidenceResponse = await apiFetch(
        `${API_BASE}/insurance-assessments/${displayedAssessment.id}/evidence`
      );

      const evidenceData = await readApiResponse(evidenceResponse);
      setEvidence(evidenceData.evidence || []);
    } catch (err) {
      setEvidenceError(err.message || "Evidence upload failed.");
    } finally {
      setUploading(false);
    }
  }

  // Download evidence using the authenticated API request.
  async function downloadEvidence(item) {
    try {
      setEvidenceError("");
      setEvidenceMessage("");

      const response = await apiFetch(
        `${API_BASE}/insurance-evidence/${item.id}/download`
      );

      if (!response.ok) {
        let errorMessage = "Could not download the evidence file.";

        try {
          const data = await response.json();
          errorMessage =
            typeof data.detail === "string"
              ? data.detail
              : data.message || errorMessage;
        } catch {
          // Keep the default error message if the response is not JSON.
        }

        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = item.original_file_name || "evidence-file";

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Revoke the temporary URL after the browser has started the download.
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (err) {
      setEvidenceError(err.message || "Evidence download failed.");
    }
  }

  return (
    <div className="insurance-page">
      {/* Page header */}
      <div className="insurance-header">
        <div>
          <p className="insurance-eyebrow">RISK MANAGEMENT</p>
          <h1>Insurance Intelligence</h1>
          <p>
            Preliminary insurance risk assessments based on inspection, safety
            checklist, and regulatory review records.
          </p>
        </div>

        <button
          className="insurance-refresh-button"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error and success messages */}
      {error && (
        <div className="insurance-message insurance-error">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="insurance-message insurance-success">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      {/* Generate assessment */}
      <section className="insurance-panel">
        <div className="insurance-panel-heading">
          <div>
            <h2>Generate Insurance Assessment</h2>
            <p>
              Select an inspection to evaluate its recorded risk indicators.
            </p>
          </div>
          <ShieldCheck size={25} />
        </div>

        <div className="insurance-generate-row">
          <div className="insurance-select-group">
            <label htmlFor="inspection-select">Select inspection</label>

            <select
              id="inspection-select"
              value={selectedInspection}
              onChange={(event) => setSelectedInspection(event.target.value)}
            >
              <option value="">Choose an inspection</option>

              {inspections.map((inspection) => (
                <option key={inspection.id} value={inspection.id}>
                  Inspection #{inspection.id}
                  {inspection.zone_name ? ` - ${inspection.zone_name}` : ""}
                </option>
              ))}
            </select>
          </div>

          <button
            className="insurance-generate-button"
            onClick={generateAssessment}
            disabled={generating || loading || !selectedInspection}
          >
            {generating ? (
              <>
                <LoaderCircle size={17} className="insurance-spin" />
                Generating...
              </>
            ) : (
              <>
                <ShieldCheck size={17} />
                Generate Assessment
              </>
            )}
          </button>
        </div>
      </section>

      {/* Loading state */}
      {loading ? (
        <div className="insurance-loading">
          <LoaderCircle className="insurance-spin" size={28} />
          <p>Loading insurance information...</p>
        </div>
      ) : (
        <>
          {displayedAssessment ? (
            <>
              {/* Summary cards */}
              <section className="insurance-summary-grid">
                <div className="insurance-stat-card">
                  <div className="insurance-stat-icon">
                    <TrendingUp size={21} />
                  </div>
                  <p>Risk Score</p>
                  <h2>
                    {assessment.risk_score ??
                      displayedAssessment.risk_score ??
                      0}
                    <small>/100</small>
                  </h2>
                </div>

                <div className="insurance-stat-card">
                  <div className="insurance-stat-icon">
                    <AlertTriangle size={21} />
                  </div>
                  <p>Severity</p>
                  <h2 className="insurance-severity-value">
                    <SeverityBadge
                      severity={
                        assessment.severity || displayedAssessment.severity
                      }
                    />
                  </h2>
                </div>

                <div className="insurance-stat-card">
                  <div className="insurance-stat-icon">
                    <FileText size={21} />
                  </div>
                  <p>Recorded Findings</p>
                  <h2>{assessment.finding_count ?? 0}</h2>
                </div>

                <div className="insurance-stat-card">
                  <div className="insurance-stat-icon">
                    <Clock size={21} />
                  </div>
                  <p>Inspection ID</p>
                  <h2>#{displayedAssessment.inspection_id}</h2>
                </div>
              </section>

              {/* Assessment overview */}
              <section className="insurance-panel">
                <div className="insurance-panel-heading">
                  <div>
                    <h2>Assessment Overview</h2>
                    <p>
                      {assessment.assessment_type ||
                        "Preliminary Insurance Risk Assessment"}
                    </p>
                  </div>

                  <SeverityBadge
                    severity={
                      assessment.severity || displayedAssessment.severity
                    }
                  />
                </div>

                <div className="insurance-detail-grid">
                  <div>
                    <span>Inspection zone</span>
                    <strong>
                      {assessment.zone_name ||
                        currentInspection?.zone_name ||
                        "Not available"}
                    </strong>
                  </div>

                  <div>
                    <span>Inspection date</span>
                    <strong>
                      {formatDate(
                        assessment.inspection_date ||
                          currentInspection?.inspection_date ||
                          currentInspection?.created_at
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Detection count</span>
                    <strong>
                      {assessment.detection_count ??
                        currentInspection?.detection_count ??
                        0}
                    </strong>
                  </div>

                  <div>
                    <span>Checklist reviewed</span>
                    <strong>
                      {assessment.checklist_reviewed ? "Yes" : "No"}
                    </strong>
                  </div>
                </div>

                <div className="insurance-summary-text">
                  <h3>Incident Summary</h3>
                  <p>
                    {assessment.incident_summary ||
                      "No incident summary available."}
                  </p>
                </div>
              </section>

              {/* Findings and exposure */}
              <section className="insurance-two-column">
                <div className="insurance-panel">
                  <h2>Recorded Findings</h2>

                  {assessment.findings?.length ? (
                    <ul className="insurance-list">
                      {assessment.findings.map((finding, index) => (
                        <li key={index}>
                          <AlertTriangle size={16} />
                          <span>{finding}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="insurance-muted">
                      No distinct findings recorded.
                    </p>
                  )}
                </div>

                {/* Financial exposure */}
                <div className="insurance-panel">
                  <div className="insurance-panel-heading">
                    <div>
                      <h2>Financial Exposure</h2>
                      <p>Indicative financial exposure calculation</p>
                    </div>
                    <IndianRupee size={24} />
                  </div>

                  <div className="insurance-exposure">
                    <span>Exposure category</span>
                    <strong>{exposure.category || "Not available"}</strong>
                  </div>

                  <div className="insurance-exposure">
                    <span>Estimated exposure amount</span>
                    <strong className="insurance-financial-amount">
                      {hasExposureAmount
                        ? formatINR(exposureAmount)
                        : "Not calculated"}
                    </strong>
                  </div>

                  {hasExposureAmount && Number(exposureAmount) === 0 && (
                    <p className="insurance-muted">
                      No confirmed priced findings were recorded for this
                      inspection. Unverified items are not included in this
                      financial estimate.
                    </p>
                  )}

                  <div className="insurance-exposure-breakdown">
                    <h3>Financial Breakdown</h3>

                    {exposureBreakdown.length > 0 ? (
                      <div className="insurance-table-wrapper">
                        <table className="insurance-table">
                          <thead>
                            <tr>
                              <th>Finding</th>
                              <th>Category</th>
                              <th>Estimated Amount</th>
                            </tr>
                          </thead>

                          <tbody>
                            {exposureBreakdown.map((item, index) => (
                              <tr key={`${item.category}-${index}`}>
                                <td>{item.category || "Recorded finding"}</td>
                                <td>{item.type || "Other finding"}</td>
                                <td>{formatINR(item.estimated_amount)}</td>
                              </tr>
                            ))}

                            <tr>
                              <td colSpan="2">
                                <strong>Total estimated exposure</strong>
                              </td>
                              <td>
                                <strong>{formatINR(exposureAmount)}</strong>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="insurance-muted">
                        No confirmed findings are available for the financial
                        breakdown.
                      </p>
                    )}
                  </div>

                  {exposure.assumptions && (
                    <div className="insurance-exposure-breakdown">
                      <h3>Calculation Assumptions</h3>

                      <ul className="insurance-limitations">
                        {Object.entries(
                          exposure.assumptions.ppe_costs || {}
                        ).map(([key, value]) => (
                          <li key={key}>
                            {key
                              .replaceAll("_", " ")
                              .replace(/\b\w/g, (char) => char.toUpperCase())}
                            : {formatINR(value)}
                          </li>
                        ))}

                        {exposure.assumptions.regulatory_finding_allowance !==
                          undefined && (
                          <li>
                            Regulatory finding allowance:{" "}
                            {formatINR(
                              exposure.assumptions.regulatory_finding_allowance
                            )}
                          </li>
                        )}

                        {exposure.assumptions.other_finding_allowance !==
                          undefined && (
                          <li>
                            Other finding allowance:{" "}
                            {formatINR(
                              exposure.assumptions.other_finding_allowance
                            )}
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  <p className="insurance-muted">
                    {exposure.basis ||
                      "No monetary estimate explanation is available."}
                  </p>

                  <p className="insurance-disclaimer">
                    <AlertTriangle size={15} />
                    This is an illustrative prototype estimate. It is not an
                    actual insurance premium, claim amount, or insurer-approved
                    valuation.
                  </p>
                </div>
              </section>

              {/* Recommendations */}
              <section className="insurance-panel">
                <h2>Recommendations</h2>

                {assessment.recommendations?.length ? (
                  <ul className="insurance-recommendations">
                    {assessment.recommendations.map((item, index) => (
                      <li key={index}>
                        <CheckCircle size={17} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="insurance-muted">
                    No recommendations available.
                  </p>
                )}
              </section>

              {/* Assessment data sources */}
              <section className="insurance-panel">
                <h2>Assessment Data Sources</h2>

                <div className="insurance-source-list">
                  {(assessment.data_sources || []).map((source, index) => (
                    <span key={index}>{source}</span>
                  ))}
                </div>

                <h3 className="insurance-limitations-title">
                  Assessment Limitations
                </h3>

                <ul className="insurance-limitations">
                  {(assessment.limitations || []).map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </section>

              {/* Insurance evidence management */}
              <section className="insurance-panel">
                <div className="insurance-panel-heading">
                  <div>
                    <h2>Insurance Evidence</h2>
                    <p>
                      Upload and manage supporting files for Assessment #
                      {displayedAssessment.id} and Inspection #
                      {displayedAssessment.inspection_id}.
                    </p>
                  </div>
                  <Paperclip size={24} />
                </div>

                {evidenceError && (
                  <div className="insurance-message insurance-error">
                    <AlertTriangle size={18} />
                    {evidenceError}
                  </div>
                )}

                {evidenceMessage && (
                  <div className="insurance-message insurance-success">
                    <CheckCircle size={18} />
                    {evidenceMessage}
                  </div>
                )}

                <form
                  onSubmit={uploadEvidence}
                  className="insurance-evidence-form"
                >
                  <div className="insurance-detail-grid">
                    <div className="insurance-select-group">
                      <label htmlFor="evidence-category">
                        Evidence category
                      </label>
                      <select
                        id="evidence-category"
                        value={evidenceCategory}
                        onChange={(event) =>
                          setEvidenceCategory(event.target.value)
                        }
                      >
                        <option value="Inspection Photo">
                          Inspection Photo
                        </option>
                        <option value="PPE Evidence">PPE Evidence</option>
                        <option value="Safety Document">Safety Document</option>
                        <option value="Regulatory Document">
                          Regulatory Document
                        </option>
                        <option value="Incident Report">Incident Report</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="insurance-select-group">
                      <label htmlFor="evidence-uploader">
                        Uploaded by (optional)
                      </label>
                      <input
                        id="evidence-uploader"
                        type="text"
                        value={uploadedBy}
                        maxLength={100}
                        placeholder="Enter reviewer or uploader name"
                        onChange={(event) => setUploadedBy(event.target.value)}
                      />
                    </div>
                  </div>

                  <div className="insurance-select-group">
                    <label htmlFor="evidence-description">
                      Description (optional)
                    </label>
                    <textarea
                      id="evidence-description"
                      value={evidenceDescription}
                      maxLength={1000}
                      rows={3}
                      placeholder="Describe the supporting evidence..."
                      onChange={(event) =>
                        setEvidenceDescription(event.target.value)
                      }
                    />
                  </div>

                  <div className="insurance-select-group">
                    <label htmlFor="insurance-evidence-file">Select file</label>
                    <input
                      id="insurance-evidence-file"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                    />
                    <p className="insurance-muted">
                      Accepted formats: JPG, JPEG, PNG, WEBP and PDF. Maximum
                      file size: 10 MB.
                    </p>
                    {selectedFile && (
                      <p className="insurance-muted">
                        Selected: {selectedFile.name} (
                        {(selectedFile.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="insurance-generate-button"
                    disabled={uploading || !selectedFile}
                  >
                    {uploading ? (
                      <>
                        <LoaderCircle size={17} className="insurance-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload size={17} />
                        Upload Evidence
                      </>
                    )}
                  </button>
                </form>

                <div className="insurance-exposure-breakdown">
                  <h3>Uploaded Evidence</h3>

                  {evidenceLoading ? (
                    <div className="insurance-loading">
                      <LoaderCircle className="insurance-spin" size={22} />
                      <p>Loading evidence...</p>
                    </div>
                  ) : evidence.length > 0 ? (
                    <div className="insurance-table-wrapper">
                      <table className="insurance-table">
                        <thead>
                          <tr>
                            <th>File</th>
                            <th>Category</th>
                            <th>Uploaded by</th>
                            <th>Date</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {evidence.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <strong>
                                  {item.original_file_name || "Evidence file"}
                                </strong>
                                <br />
                                <small>
                                  {item.file_size
                                    ? `${(item.file_size / 1024).toFixed(1)} KB`
                                    : ""}
                                </small>
                              </td>

                              <td>{item.category || "Not specified"}</td>

                              <td>{item.uploaded_by || "Not specified"}</td>

                              <td>{formatDate(item.created_at)}</td>

                              <td>
                                <button
                                  type="button"
                                  className="insurance-view-button"
                                  onClick={() => downloadEvidence(item)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                  }}
                                >
                                  <Download size={15} />
                                  Download
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="insurance-muted">
                      No evidence has been uploaded for this assessment yet.
                    </p>
                  )}
                </div>

                <p className="insurance-disclaimer">
                  <AlertTriangle size={15} />
                  Uploaded files are supporting records only. Uploading evidence
                  does not automatically verify compliance, establish legal
                  proof, or change the insurance risk score or financial
                  exposure estimate.
                </p>
              </section>
            </>
          ) : (
            <div className="insurance-empty">
              <ShieldCheck size={38} />
              <h2>No assessment selected</h2>
              <p>
                Select an inspection and generate an assessment, or choose an
                existing assessment from the history below.
              </p>
            </div>
          )}

          {/* Assessment history */}
          <section className="insurance-panel">
            <div className="insurance-panel-heading">
              <div>
                <h2>Assessment History</h2>
                <p>Previously generated insurance assessments.</p>
              </div>
              <FileText size={23} />
            </div>

            {history.length ? (
              <div className="insurance-table-wrapper">
                <table className="insurance-table">
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Inspection</th>
                      <th>Severity</th>
                      <th>Risk Score</th>
                      <th>Created</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>#{item.inspection_id}</td>
                        <td>
                          <SeverityBadge severity={item.severity} />
                        </td>
                        <td>{item.risk_score}/100</td>
                        <td>{formatDate(item.created_at)}</td>
                        <td>
                          <button
                            className="insurance-view-button"
                            onClick={() => {
                              setSelectedAssessment(item);
                              setSelectedInspection(String(item.inspection_id));
                              setEvidenceError("");
                              setEvidenceMessage("");
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="insurance-muted">
                No saved insurance assessments yet.
              </p>
            )}
          </section>
        </>
      )}

      {/* Disclaimer */}
      <p className="insurance-disclaimer">
        <AlertTriangle size={15} />
        This is a preliminary automated prototype assessment. Risk scores are
        estimates based on recorded data and do not represent an insurer's
        decision, confirmed coverage, or a claim valuation. Qualified safety and
        insurance professionals must verify findings.
      </p>
    </div>
  );
}
