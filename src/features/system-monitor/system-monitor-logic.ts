import type {
  ClusterHealthState,
  LogFilter,
  MaintenanceCleanupResult,
  SystemDiagnosticsResponse,
  SystemLogItem,
  SystemReadinessResult,
} from "./types";

export const SYSTEM_MONITOR_LIMITS = {
  pollIntervalMs: 30_000,
  readinessTimeoutMs: 8_000,
  diagnosticsTimeoutMs: 20_000,
  cleanupTimeoutMs: 30_000,
  defaultCleanupHours: 24,
  minCleanupHours: 1,
  maxCleanupHours: 720,
  defaultPostgresLimitLabel: "500 MB",
  defaultServerRamLimitLabel: "512 MB",
} as const;

export const LOG_FILTERS: readonly LogFilter[] = [
  "ALL",
  "DATABASE",
  "API",
  "STORAGE",
  "EMAIL",
  "AUTH",
];

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function clampPercent(value: unknown): number {
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num >= 100) return 100;
  return Number(num.toFixed(1));
}

export function computeFreePercent(usedPercent: unknown): string {
  const clamped = clampPercent(usedPercent);
  return Math.max(0, 100 - clamped).toFixed(1);
}

export function computeProgressBarWidth(percent: unknown): number {
  const clamped = clampPercent(percent);
  if (clamped <= 0) return 0;
  return Math.min(100, Math.max(4, clamped));
}

export function deriveClusterHealthState(input: {
  readiness?: SystemReadinessResult;
  diagnostics?: SystemDiagnosticsResponse;
  isLoading: boolean;
  isOffline: boolean;
}): {
  state: ClusterHealthState;
  label: string;
  subtitle: string;
} {
  const { readiness, diagnostics, isLoading, isOffline } = input;

  if (isOffline && !readiness && !diagnostics) {
    return {
      state: "unreachable",
      label: "OFFLINE",
      subtitle: "No network connection",
    };
  }

  if (isLoading && !readiness && !diagnostics) {
    return {
      state: "checking",
      label: "CHECKING CLUSTER...",
      subtitle: "Probing readiness & telemetry",
    };
  }

  if (readiness && !readiness.isOnline) {
    return {
      state: "unreachable",
      label: "SERVER UNREACHABLE",
      subtitle: isOffline
        ? "Offline — showing cached snapshot if available"
        : "Readiness probe failed",
    };
  }

  if (readiness?.isDegraded || readiness?.dbStatus === "unavailable") {
    return {
      state: "degraded",
      label: "DATABASE UNAVAILABLE",
      subtitle: "Readiness probe reported degraded DB",
    };
  }

  if (diagnostics && !diagnostics.isOverallHealthy) {
    return {
      state: "degraded",
      label: "DEGRADED",
      subtitle: "One or more subsystems require attention",
    };
  }

  if (readiness?.isOnline && diagnostics?.isOverallHealthy) {
    return {
      state: "operational",
      label: "ALL SYSTEMS OPERATIONAL",
      subtitle: "All cluster subsystems healthy",
    };
  }

  if (readiness?.isOnline) {
    return {
      state: "operational",
      label: "API ONLINE",
      subtitle: "Waiting for subsystem telemetry",
    };
  }

  if (diagnostics?.isOverallHealthy) {
    return {
      state: "operational",
      label: "ALL SYSTEMS OPERATIONAL",
      subtitle: "All cluster subsystems healthy",
    };
  }

  return {
    state: "checking",
    label: "CHECKING CLUSTER...",
    subtitle: "Waiting for telemetry",
  };
}

export function filterSystemLogs(
  logs: readonly SystemLogItem[],
  filter: LogFilter,
): SystemLogItem[] {
  if (filter === "ALL") return [...logs];
  return logs.filter((item) => item.service === filter);
}

export function formatMonitorTime(iso?: string): string {
  if (!iso || typeof iso !== "string") return "--";
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return "--";
  return new Date(parsed).toLocaleTimeString();
}

export function parseReadinessResponse(
  status: number,
  data: unknown,
  latencyMs: number,
): SystemReadinessResult {
  const record = isPlainRecord(data) ? data : {};
  const dbStatus =
    record.db === "connected" ? "connected" : "unavailable";
  const isOperational = status === 200 && record.status === "ok";

  return {
    isOnline: true,
    isDegraded: !isOperational,
    dbStatus,
    latencyMs: Number.isFinite(latencyMs) && latencyMs >= 0 ? Math.round(latencyMs) : 0,
    status:
      typeof record.status === "string" && record.status.trim()
        ? record.status
        : isOperational
          ? "ok"
          : "degraded",
    timestamp:
      typeof record.timestamp === "string" ? record.timestamp : undefined,
  };
}

export function isSystemMonitorCanceledError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  return (
    record.code === "ERR_CANCELED" ||
    record.name === "CanceledError" ||
    record.name === "AbortError"
  );
}

export function assertValidDiagnosticsResponse(
  payload: unknown,
): SystemDiagnosticsResponse {
  if (!isPlainRecord(payload)) {
    throw new Error("Invalid system diagnostics response payload.");
  }

  if (
    typeof payload.timestamp !== "string" ||
    typeof payload.isOverallHealthy !== "boolean" ||
    !isPlainRecord(payload.database) ||
    typeof payload.database.status !== "string" ||
    !isPlainRecord(payload.cloudinary) ||
    typeof payload.cloudinary.status !== "string" ||
    !isPlainRecord(payload.brevo) ||
    typeof payload.brevo.status !== "string" ||
    !isPlainRecord(payload.runtime) ||
    typeof payload.runtime.status !== "string" ||
    !isPlainRecord(payload.runtime.memory) ||
    !Array.isArray(payload.servicesMatrix) ||
    !Array.isArray(payload.systemLogs)
  ) {
    throw new Error("Incomplete system diagnostics payload.");
  }

  return payload as unknown as SystemDiagnosticsResponse;
}

function isNonNegativeFiniteInt(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function assertValidCleanupResponse(
  payload: unknown,
): MaintenanceCleanupResult {
  if (!isPlainRecord(payload)) {
    throw new Error("Invalid maintenance cleanup response payload.");
  }

  if (
    !isNonNegativeFiniteInt(payload.unverifiedUsersDeleted) ||
    !isNonNegativeFiniteInt(payload.expiredVerificationsDeleted) ||
    !isNonNegativeFiniteInt(payload.expiredSessionsDeleted) ||
    typeof payload.cutoffTime !== "string" ||
    !Number.isFinite(Date.parse(payload.cutoffTime))
  ) {
    throw new Error("Incomplete maintenance cleanup result.");
  }

  return payload as unknown as MaintenanceCleanupResult;
}

export function normalizeCleanupHours(hours?: number): number {
  if (typeof hours !== "number" || !Number.isFinite(hours)) {
    return SYSTEM_MONITOR_LIMITS.defaultCleanupHours;
  }
  const rounded = Math.floor(hours);
  if (rounded < SYSTEM_MONITOR_LIMITS.minCleanupHours) {
    return SYSTEM_MONITOR_LIMITS.minCleanupHours;
  }
  if (rounded > SYSTEM_MONITOR_LIMITS.maxCleanupHours) {
    return SYSTEM_MONITOR_LIMITS.maxCleanupHours;
  }
  return rounded;
}

function isLikelyHtmlOrProxyNoise(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return true;
  if (lower.startsWith("<!doctype") || lower.startsWith("<html")) return true;
  if (/^request failed with status code \d+$/i.test(lower)) return true;
  if (lower === "network error") return true;
  return false;
}

export function extractSystemMonitorErrorMessage(
  error: unknown,
  fallback: string,
  isOffline = false,
): string {
  if (isSystemMonitorCanceledError(error)) {
    return "";
  }

  if (isOffline) {
    return "You are offline. Reconnect to refresh or run maintenance.";
  }

  const record = isPlainRecord(error) ? error : {};
  const code = typeof record.code === "string" ? record.code : "";
  const rawMsg = typeof record.message === "string" ? record.message.trim() : "";

  const response = isPlainRecord(record.response) ? record.response : null;
  const status =
    typeof response?.status === "number" ? response.status : undefined;

  if (status === 409) {
    return "A maintenance cleanup pass is already running. Please try again shortly.";
  }
  if (status === 429) {
    return "Too many requests right now. Please wait a moment before trying again.";
  }
  if (status === 401 || status === 403) {
    return "Admin session required to access system monitor.";
  }

  if (
    code === "ECONNABORTED" ||
    code === "ETIMEDOUT" ||
    /timeout/i.test(rawMsg)
  ) {
    return "Server request timed out. Please try again.";
  }

  const responseData = isPlainRecord(response?.data) ? response.data : null;
  const serverMessage =
    typeof responseData?.message === "string"
      ? responseData.message.trim()
      : "";
  if (
    serverMessage &&
    (status === undefined || status < 500) &&
    !isLikelyHtmlOrProxyNoise(serverMessage)
  ) {
    return serverMessage;
  }

  return fallback;
}
