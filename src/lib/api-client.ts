import axios, { type AxiosInstance } from "axios";

const apiBaseUrl: string = (process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "").replace(/\/+$/, "");

export const apiClient: AxiosInstance = axios.create({ baseURL: apiBaseUrl });

export const resolveApiImage = (src: string | null): string | null =>
  src?.startsWith("/api/") ? `${apiBaseUrl}${src}` : src;
