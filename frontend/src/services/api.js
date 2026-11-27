import axios from "axios";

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

const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 20000,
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

export const authApi = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  me: () => api.get("/api/auth/me"),
};

export const userApi = {
  getProfile: () => api.get("/api/users/profile"),
  updateProfile: (data) => api.put("/api/users/profile", data),
  changePassword: (data) => api.put("/api/users/password", data),
  deleteAccount: () => api.delete("/api/users/profile"),
};

export const assessmentApi = {
  create: (data) => api.post("/api/assessments", data),
  list: () => api.get("/api/assessments"),
  getById: (id) => api.get(`/api/assessments/${id}`),
  remove: (id) => api.delete(`/api/assessments/${id}`),
};

export const predictionApi = {
  modelsInfo: () => api.get("/api/predictions/models-info"),
  diabetes: (data) => api.post("/api/predictions/diabetes", data),
  heartDisease: (data) => api.post("/api/predictions/heart-disease", data),
  general: (data) => api.post("/api/predictions/general", data),
};

export const historyApi = {
  list: (params) => api.get("/api/history", { params }),
  trends: () => api.get("/api/history/trends"),
};

export const chatApi = {
  send: (data) => api.post("/api/chat", data),
  history: () => api.get("/api/chat/history"),
  clear: () => api.delete("/api/chat/history"),
};

export const adminApi = {
  dashboard: () => api.get("/api/admin/dashboard"),
  updateUser: (userId, data) => api.patch(`/api/admin/users/${userId}`, data),
};

export const systemApi = {
  health: () => api.get("/api/health", { timeout: 5000 }),
};

export default api;
