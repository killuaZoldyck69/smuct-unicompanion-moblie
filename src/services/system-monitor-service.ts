import axios from "axios";

import { api } from "./api";
import { API_BASE_URL } from "./api-config";
import {
  assertValidCleanupResponse,
  assertValidDiagnosticsResponse,
  isSystemMonitorCanceledError,
  normalizeCleanupHours,
  parseReadinessResponse,
  SYSTEM_MONITOR_LIMITS,
} from "@/features/system-monitor/system-monitor-logic";
import type {
  MaintenanceCleanupResult,
  SystemDiagnosticsResponse,
  SystemReadinessResult,
} from "@/features/system-monitor/types";

export async function getSystemReadiness(
  signal?: AbortSignal,
): Promise<SystemReadinessResult> {
  const startTime = Date.now();
  try {
    const res = await axios.get(`${API_BASE_URL}/health/ready`, {
      timeout: SYSTEM_MONITOR_LIMITS.readinessTimeoutMs,
      signal,
      validateStatus: (status) => status === 200 || status === 503,
    });
    const latencyMs = Date.now() - startTime;
    return parseReadinessResponse(res.status, res.data, latencyMs);
  } catch (error) {
    if (isSystemMonitorCanceledError(error)) {
      throw error;
    }
    return {
      isOnline: false,
      isDegraded: false,
      dbStatus: "unknown",
      latencyMs: 0,
      status: "offline",
    };
  }
}

export async function getSystemDiagnostics(options?: {
  refresh?: boolean;
  signal?: AbortSignal;
}): Promise<SystemDiagnosticsResponse> {
  const res = await api.get("/admin/system-diagnostics", {
    params: options?.refresh ? { refresh: "true" } : undefined,
    timeout: SYSTEM_MONITOR_LIMITS.diagnosticsTimeoutMs,
    signal: options?.signal,
  });

  return assertValidDiagnosticsResponse(res.data?.data);
}

export async function runMaintenanceCleanup(
  hours: number = SYSTEM_MONITOR_LIMITS.defaultCleanupHours,
): Promise<MaintenanceCleanupResult> {
  const safeHours = normalizeCleanupHours(hours);
  const res = await api.post("/users/maintenance/cleanup", null, {
    params: { hours: safeHours },
    timeout: SYSTEM_MONITOR_LIMITS.cleanupTimeoutMs,
  });

  return assertValidCleanupResponse(res.data?.data);
}
