import { apiRequest, type ApiFetchOptions } from "./client";

export interface HealthStatus {
  status: string;
}

/** Public FastAPI process health check (does not query the database). */
export function getServerHealth(options?: ApiFetchOptions): Promise<HealthStatus> {
  return apiRequest<HealthStatus>("/health", { ...options, skipAuth: true });
}

/** Public database connectivity check (returns 503 when database is unavailable). */
export function getDatabaseHealth(options?: ApiFetchOptions): Promise<HealthStatus> {
  return apiRequest<HealthStatus>("/health/db", { ...options, skipAuth: true });
}
