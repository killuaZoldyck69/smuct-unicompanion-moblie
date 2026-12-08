export interface PostgresDiagnostics {
  status: "healthy" | "degraded" | "error";
  usedBytes: number;
  usedFormatted: string;
  limitBytes: number;
  limitFormatted: string;
  remainingBytes: number;
  remainingFormatted: string;
  percentUsed: number;
  activeConnections: number;
  totalTables: number;
  latencyMs: number;
  error?: string;
}

export interface CloudinaryDiagnostics {
  status: "healthy" | "degraded" | "unconfigured" | "error";
  plan?: string;
  storageUsedBytes: number;
  storageUsedFormatted: string;
  creditsUsed: number;
  creditsLimit: number;
  creditsRemaining: number;
  creditsPercentUsed: number;
  objectsCount: number;
  bandwidthUsedBytes: number;
  bandwidthUsedFormatted: string;
  error?: string;
}

export interface BrevoDiagnostics {
  status: "healthy" | "degraded" | "unconfigured" | "error";
  planType?: string;
  dailyCreditLimit: number;
  creditsRemaining: number;
  creditsUsed: number;
  creditsPercentUsed: number;
  accountEmail?: string;
  relayStatus?: string;
  error?: string;
}

export interface RuntimeDiagnostics {
  status: "healthy" | "degraded";
  uptimeSeconds: number;
  uptimeFormatted: string;
  nodeVersion: string;
  platform: string;
  arch: string;
  memory: {
    rssBytes: number;
    rssFormatted: string;
    containerLimitBytes: number;
    containerLimitFormatted: string;
    percentContainerRam: number;
    headroomFormatted: string;
    heapUsedBytes: number;
    heapUsedFormatted: string;
    heapTotalBytes: number;
    heapTotalFormatted: string;
    heapLimitBytes: number;
    heapLimitFormatted: string;
    percentHeapUsed: number;
  };
}

export interface SystemLogItem {
  id: string;
  level: "INFO" | "SUCCESS" | "WARN" | "SYSTEM";
  service: "API" | "DATABASE" | "STORAGE" | "EMAIL" | "AUTH";
  message: string;
  timestamp: string;
}

export interface ServiceMatrixItem {
  name: string;
  category: string;
  status: "OPERATIONAL" | "DEGRADED" | "STANDBY";
  latencyMs?: number;
  info: string;
}

export interface SystemDiagnosticsResponse {
  timestamp: string;
  isOverallHealthy: boolean;
  overallLatencyMs: number;
  environment: string;
  hostNode: string;
  database: PostgresDiagnostics;
  cloudinary: CloudinaryDiagnostics;
  brevo: BrevoDiagnostics;
  runtime: RuntimeDiagnostics;
  servicesMatrix: ServiceMatrixItem[];
  systemLogs: SystemLogItem[];
}

export interface SystemReadinessResult {
  isOnline: boolean;
  isDegraded: boolean;
  dbStatus: "connected" | "unavailable" | "unknown";
  latencyMs: number;
  status: string;
  timestamp?: string;
}

export interface MaintenanceCleanupResult {
  unverifiedUsersDeleted: number;
  expiredVerificationsDeleted: number;
  expiredSessionsDeleted: number;
  cutoffTime: string;
}

export type LogFilter = "ALL" | "DATABASE" | "API" | "STORAGE" | "EMAIL" | "AUTH";

export type ClusterHealthState =
  | "checking"
  | "operational"
  | "degraded"
  | "unreachable";
