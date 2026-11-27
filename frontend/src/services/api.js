import axios from "axios";
import { previewBackend } from "./localPreviewService";
import metricsReport from "../data/metrics_report.json";

const DEFAULT_API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export function getApiBaseUrl() {
  return localStorage.getItem("ahp_api_url") || DEFAULT_API_URL;
}

export function setApiBaseUrl(url) {
  const cleaned = url.trim().replace(/\/+$/, "");
  if (cleaned) {
    localStorage.setItem("ahp_api_url", cleaned);
  } else {
    localStorage.removeItem("ahp_api_url");
  }
  api.defaults.baseURL = getApiBaseUrl();
}

export function isPreviewMode() {
  return localStorage.getItem("ahp_preview_mode") === "true";
}

export function setPreviewMode(enabled) {
  if (enabled) {
    localStorage.setItem("ahp_preview_mode", "true");
  } else {
    localStorage.removeItem("ahp_preview_mode");
  }
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  const token = localStorage.getItem("ahp_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const path = window.location.pathname;
      if (!path.endsWith("/login") && !path.endsWith("/register")) {
        localStorage.removeItem("ahp_token");
      }
    }
    return Promise.reject(error);
  }
);

async function withFallback(liveCall, previewCall) {
  if (isPreviewMode()) {
    return { data: previewCall() };
  }
  try {
    return await liveCall();
  } catch (err) {
    // On static hosts (like GitHub Pages) when no FastAPI backend is reachable,
    // gracefully activate Static Preview Mode instead of blocking the user.
    if (!err?.response) {
      setPreviewMode(true);
      return { data: previewCall() };
    }
    throw err;
  }
}

export const authApi = {
  register: (data) =>
    withFallback(
      () => api.post("/api/auth/register", data),
      () => previewBackend.register(data)
    ),
  login: (data) =>
    withFallback(
      () => api.post("/api/auth/login", data),
      () => previewBackend.login(data)
    ),
  me: () =>
    withFallback(
      () => api.get("/api/auth/me"),
      () => previewBackend.me()
    ),
};

export const userApi = {
  getProfile: () =>
    withFallback(
      () => api.get("/api/users/profile"),
      () => previewBackend.me()
    ),
  updateProfile: (data) =>
    withFallback(
      () => api.put("/api/users/profile", data),
      () => previewBackend.updateProfile(data)
    ),
  changePassword: (data) =>
    withFallback(
      () => api.put("/api/users/password", data),
      () => previewBackend.changePassword(data)
    ),
  deleteAccount: () =>
    withFallback(
      () => api.delete("/api/users/profile"),
      () => previewBackend.deleteAccount()
    ),
};

export const assessmentApi = {
  create: (data) =>
    withFallback(
      () => api.post("/api/assessments", data),
      () => previewBackend.createAssessment(data)
    ),
  list: () =>
    withFallback(
      () => api.get("/api/assessments"),
      () => previewBackend.listAssessments()
    ),
  getById: (id) =>
    withFallback(
      () => api.get(`/api/assessments/${id}`),
      () =>
        previewBackend
          .listAssessments()
          .find((a) => a.id === Number(id))
    ),
  remove: (id) =>
    withFallback(
      () => api.delete(`/api/assessments/${id}`),
      () => previewBackend.deleteAssessment(id)
    ),
};

export const predictionApi = {
  modelsInfo: () =>
    withFallback(
      () => api.get("/api/predictions/models-info"),
      () => metricsReport
    ),
  diabetes: (data) =>
    withFallback(
      () => api.post("/api/predictions/diabetes", data),
      () => previewBackend.predict("diabetes", data)
    ),
  heartDisease: (data) =>
    withFallback(
      () => api.post("/api/predictions/heart-disease", data),
      () => previewBackend.predict("heart_disease", data)
    ),
  general: (data) =>
    withFallback(
      () => api.post("/api/predictions/general", data),
      () => previewBackend.predict("general", data)
    ),
};

export const historyApi = {
  list: (params) =>
    withFallback(
      () => api.get("/api/history", { params }),
      () => previewBackend.getTrends().points
    ),
  trends: () =>
    withFallback(
      () => api.get("/api/history/trends"),
      () => previewBackend.getTrends()
    ),
};

export const chatApi = {
  send: (data) =>
    withFallback(
      () => api.post("/api/chat", data),
      () => previewBackend.sendChat(data)
    ),
  history: () =>
    withFallback(
      () => api.get("/api/chat/history"),
      () => previewBackend.chatHistory()
    ),
  clear: () =>
    withFallback(
      () => api.delete("/api/chat/history"),
      () => previewBackend.clearChat()
    ),
};

export const adminApi = {
  dashboard: () =>
    withFallback(
      () => api.get("/api/admin/dashboard"),
      () => previewBackend.adminDashboard()
    ),
  updateUser: (userId, data) =>
    withFallback(
      () => api.patch(`/api/admin/users/${userId}`, data),
      () => previewBackend.adminUpdateUser(userId, data)
    ),
};

export const systemApi = {
  health: () => api.get("/api/health", { timeout: 3500 }),
};

export default api;
