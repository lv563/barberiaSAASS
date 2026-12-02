import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

export const apiClient = axios.create({ baseURL });

apiClient.interceptors.request.use((config) => {
  const isSuperAdmin = config.url?.startsWith("/super-admin");
  const token = localStorage.getItem(isSuperAdmin ? "barberia_superadmin_token" : "barberia_admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isSuperAdminPath = window.location.pathname.startsWith("/super-admin");
      if (isSuperAdminPath) {
        localStorage.removeItem("barberia_superadmin_token");
        localStorage.removeItem("barberia_superadmin_username");
        if (window.location.pathname !== "/super-admin/login") {
          window.location.href = "/super-admin/login";
        }
      } else {
        localStorage.removeItem("barberia_admin_token");
        localStorage.removeItem("barberia_admin_username");
        if (window.location.pathname.startsWith("/admin") && window.location.pathname !== "/admin/login") {
          window.location.href = "/admin/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return fallback;
}
