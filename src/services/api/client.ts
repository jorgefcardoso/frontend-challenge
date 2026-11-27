import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  response => response,
  error => {
    const status = error && typeof error === "object" && "response" in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined;
    const url = error && typeof error === "object" && "config" in error
      ? String((error as { config?: { url?: string } }).config?.url ?? "")
      : "";
    if (status === 401 && !["/auth/login", "/auth/register", "/auth/session", "/auth/logout"].some(path => url.includes(path))) {
      window.localStorage.removeItem("kurio-auth-token");
      window.localStorage.removeItem("kurio-auth-user-id");
      window.dispatchEvent(new CustomEvent("kurio:session-expired"));
    }
    return Promise.reject(error);
  },
);
