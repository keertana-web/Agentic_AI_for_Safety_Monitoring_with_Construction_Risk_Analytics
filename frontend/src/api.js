const API_BASE_URL = "http://127.0.0.1:8000";

// --------------------------------------------------
// 1. COMMON API REQUEST FUNCTION
// --------------------------------------------------

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("access_token");

  // Preserve existing headers.
  const headers = new Headers(options.headers || {});

  // Automatically attach JWT token.
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `API request failed (${response.status})`;

    try {
      const errorData = await response.json();
      message =
        typeof errorData.detail === "string"
          ? errorData.detail
          : JSON.stringify(errorData.detail || errorData);
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  // Handle endpoints that return no response body.
  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Maintain compatibility with existing apiRequest imports.
export const apiRequest = apiFetch;

// --------------------------------------------------
// 2. INSPECTIONS
// --------------------------------------------------

export const getInspections = (limit = 10) =>
  apiFetch(`/api/inspections?limit=${limit}`);

// --------------------------------------------------
// 3. DASHBOARD STATISTICS
// --------------------------------------------------

export const getStatistics = () => apiFetch("/api/statistics");

// --------------------------------------------------
// 4. SAFETY ALERTS
// --------------------------------------------------

export const getSafetyAlerts = (limit = 50) =>
  apiFetch(`/api/safety-alerts?limit=${limit}`);

// --------------------------------------------------
// 5. UPDATE SAFETY ALERT STATUS
// --------------------------------------------------

export const updateSafetyAlertStatus = (eventId, status) =>
  apiFetch(
    `/api/safety-alerts/${eventId}/status?status=${encodeURIComponent(status)}`,
    {
      method: "PATCH",
    }
  );

// --------------------------------------------------
// 6. PPE DETECTION
// --------------------------------------------------

export const detectPPE = (file) => {
  const formData = new FormData();

  formData.append("file", file);

  return apiFetch("/api/detection/ppe", {
    method: "POST",
    body: formData,
  });
};
