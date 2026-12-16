import axios, { AxiosError } from "axios";
import { clearAuthStorage, getStoredToken } from "./auth";
import type { ApiResponse } from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<unknown>>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      const isAuthRoute =
        currentPath.startsWith("/login") || currentPath.startsWith("/register");
      if (!isAuthRoute) {
        clearAuthStorage();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error: unknown, fallback = "Terjadi kesalahan"): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const serverMessage = error.response?.data?.message;
    if (serverMessage) return serverMessage;
    if (error.message === "Network Error") {
      return "Tidak dapat terhubung ke server backend (port 5000)";
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
