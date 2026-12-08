import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useCurrentUser } from "@/hooks/use-current-user";
import {
  getSystemDiagnostics,
  getSystemReadiness,
  runMaintenanceCleanup,
} from "@/services/system-monitor-service";
import {
  isSystemMonitorCanceledError,
  SYSTEM_MONITOR_LIMITS,
} from "./system-monitor-logic";
import type {
  MaintenanceCleanupResult,
  SystemDiagnosticsResponse,
  SystemReadinessResult,
} from "./types";

export const systemMonitorKeys = {
  all: ["admin-system-monitor"] as const,
  readiness: () => [...systemMonitorKeys.all, "readiness"] as const,
  diagnostics: () => [...systemMonitorKeys.all, "diagnostics"] as const,
};

export function shouldRetrySystemMonitorQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 1) return false;
  if (isSystemMonitorCanceledError(error)) {
    return false;
  }
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    const response =
      record.response && typeof record.response === "object"
        ? (record.response as Record<string, unknown>)
        : null;
    const status = typeof response?.status === "number" ? response.status : 0;
    if (status >= 400 && status < 500) {
      return false;
    }
  }
  return true;
}

export function useSystemReadiness(options?: {
  enabled?: boolean;
  pollEnabled?: boolean;
}) {
  const { user, isPending, isAuthenticated } = useCurrentUser();
  const isAuthorizedAdmin =
    !isPending && isAuthenticated && user?.role === "ADMIN";
  const isEnabled = isAuthorizedAdmin && (options?.enabled ?? true);
  const pollEnabled = isEnabled && (options?.pollEnabled ?? false);

  return useQuery<SystemReadinessResult>({
    queryKey: systemMonitorKeys.readiness(),
    queryFn: ({ signal }) => getSystemReadiness(signal),
    enabled: isEnabled,
    refetchInterval: pollEnabled
      ? SYSTEM_MONITOR_LIMITS.pollIntervalMs
      : false,
    refetchIntervalInBackground: false,
    refetchOnReconnect: true,
    staleTime: 10_000,
    retry: shouldRetrySystemMonitorQuery,
  });
}

export function useSystemDiagnostics(options?: {
  enabled?: boolean;
  pollEnabled?: boolean;
}) {
  const { user, isPending, isAuthenticated } = useCurrentUser();
  const isAuthorizedAdmin =
    !isPending && isAuthenticated && user?.role === "ADMIN";
  const isEnabled = isAuthorizedAdmin && (options?.enabled ?? true);
  const pollEnabled = isEnabled && (options?.pollEnabled ?? false);

  return useQuery<SystemDiagnosticsResponse>({
    queryKey: systemMonitorKeys.diagnostics(),
    queryFn: ({ signal }) => getSystemDiagnostics({ signal }),
    enabled: isEnabled,
    refetchInterval: pollEnabled
      ? SYSTEM_MONITOR_LIMITS.pollIntervalMs
      : false,
    refetchIntervalInBackground: false,
    refetchOnReconnect: true,
    staleTime: 10_000,
    retry: shouldRetrySystemMonitorQuery,
  });
}

export function useRunMaintenanceCleanup() {
  const queryClient = useQueryClient();

  return useMutation<MaintenanceCleanupResult, unknown, number | undefined>({
    mutationFn: (hours) => runMaintenanceCleanup(hours),
    onSuccess: () => {
      return Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] }),
        queryClient.invalidateQueries({ queryKey: ["adminUsers"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-health"] }),
      ]);
    },
  });
}
