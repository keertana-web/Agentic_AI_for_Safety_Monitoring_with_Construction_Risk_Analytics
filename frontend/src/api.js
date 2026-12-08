const API_BASE_URL = "http://127.0.0.1:8000";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `API request failed (${response.status})`;

    try {
      const errorData = await response.json();
      message = errorData.detail || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.json();
}

export const getInspections = (limit = 10) =>
  apiRequest(`/api/inspections?limit=${limit}`);

export const getStatistics = () => apiRequest("/api/statistics");

export const getSafetyAlerts = (limit = 50) =>
  apiRequest(`/api/safety-alerts?limit=${limit}`);

export const updateSafetyAlertStatus = (eventId, status) =>
  apiRequest(
    `/api/safety-alerts/${eventId}/status?status=${encodeURIComponent(status)}`,
    { method: "PATCH" }
  );

export const detectPPE = (file) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest("/api/detection/ppe", {
    method: "POST",
    body: formData,
  });
};
