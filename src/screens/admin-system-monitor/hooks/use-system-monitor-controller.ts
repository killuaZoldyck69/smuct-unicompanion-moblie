import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  deriveClusterHealthState,
  extractSystemMonitorErrorMessage,
  filterSystemLogs,
  SYSTEM_MONITOR_LIMITS,
} from "@/features/system-monitor/system-monitor-logic";
import {
  systemMonitorKeys,
  useRunMaintenanceCleanup,
  useSystemDiagnostics,
  useSystemReadiness,
} from "@/features/system-monitor/useSystemMonitor";
import type {
  LogFilter,
  MaintenanceCleanupResult,
} from "@/features/system-monitor/types";
import { getSystemDiagnostics } from "@/services/system-monitor-service";

export function useSystemMonitorController() {
  const queryClient = useQueryClient();
  const { user, isPending: isUserPending, isAuthenticated } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const isAuthorizedAdmin =
    !isUserPending && isAuthenticated && user?.role === "ADMIN";

  const [isFocused, setIsFocused] = useState(true);
  const [selectedLogFilter, setSelectedLogFilter] = useState<LogFilter>("ALL");
  const [isCleanupModalVisible, setIsCleanupModalVisible] = useState(false);
  const [lastCleanupResult, setLastCleanupResult] =
    useState<MaintenanceCleanupResult | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const refreshingRef = useRef(false);
  const cleanupLockRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, []),
  );

  const pollEnabled = isAuthorizedAdmin && isFocused && !isOffline;

  const {
    data: readiness,
    isFetching: isReadinessFetching,
    refetch: refetchReadiness,
  } = useSystemReadiness({
    enabled: isAuthorizedAdmin,
    pollEnabled,
  });

  const {
    data: diagnostics,
    error: diagnosticsError,
    isLoading: isDiagnosticsLoading,
    isError: isDiagnosticsError,
    isFetching: isDiagnosticsFetching,
  } = useSystemDiagnostics({
    enabled: isAuthorizedAdmin,
    pollEnabled,
  });

  const { mutateAsync: runCleanupAsync, isPending: isCleaningUp } =
    useRunMaintenanceCleanup();

  const logs = useMemo(
    () => diagnostics?.systemLogs ?? [],
    [diagnostics?.systemLogs],
  );

  const filteredLogs = useMemo(
    () => filterSystemLogs(logs, selectedLogFilter),
    [logs, selectedLogFilter],
  );

  const clusterHealth = useMemo(
    () =>
      deriveClusterHealthState({
        readiness,
        diagnostics,
        isLoading: isDiagnosticsLoading && !diagnostics,
        isOffline,
      }),
    [readiness, diagnostics, isDiagnosticsLoading, isOffline],
  );

  const diagnosticsErrorMessage = useMemo(() => {
    if (!isDiagnosticsError || !diagnosticsError) return "";
    return extractSystemMonitorErrorMessage(
      diagnosticsError,
      "Unable to load system diagnostics.",
      isOffline,
    );
  }, [isDiagnosticsError, diagnosticsError, isOffline]);

  const hasInitialError =
    isDiagnosticsError && !diagnostics && !isDiagnosticsLoading;
  const hasCachedError =
    isDiagnosticsError && Boolean(diagnostics) && !isOffline;
  const isRefreshing =
    isManualRefreshing || isReadinessFetching || isDiagnosticsFetching;

  const handleManualRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Reconnect to refresh live cluster telemetry.",
      });
      return;
    }
    if (!isAuthorizedAdmin || refreshingRef.current) return;

    refreshingRef.current = true;
    setIsManualRefreshing(true);
    try {
      const results = await Promise.allSettled([
        refetchReadiness(),
        queryClient.fetchQuery({
          queryKey: systemMonitorKeys.diagnostics(),
          queryFn: ({ signal }) =>
            getSystemDiagnostics({ refresh: true, signal }),
          staleTime: 0,
        }),
      ]);

      const diagResult = results[1];
      if (diagResult.status === "rejected") {
        const msg = extractSystemMonitorErrorMessage(
          diagResult.reason,
          "Could not refresh system diagnostics.",
          isOffline,
        );
        if (msg) {
          Toast.show({
            type: "error",
            text1: "Refresh Failed",
            text2: msg,
          });
        }
      }
    } finally {
      refreshingRef.current = false;
      setIsManualRefreshing(false);
    }
  }, [isOffline, isAuthorizedAdmin, refetchReadiness, queryClient]);

  const handleRetryDiagnostics = useCallback(() => {
    void handleManualRefresh();
  }, [handleManualRefresh]);

  const openCleanupModal = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "Offline Mode",
        text2: "Reconnect to run security maintenance cleanup.",
      });
      return;
    }
    if (isCleaningUp || cleanupLockRef.current) return;
    setIsCleanupModalVisible(true);
  }, [isOffline, isCleaningUp]);

  const closeCleanupModal = useCallback(() => {
    if (isCleaningUp || cleanupLockRef.current) return;
    setIsCleanupModalVisible(false);
  }, [isCleaningUp]);

  const handleConfirmCleanup = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "Offline Mode",
        text2: "Reconnect before running maintenance cleanup.",
      });
      return;
    }
    if (cleanupLockRef.current || isCleaningUp) return;

    cleanupLockRef.current = true;
    try {
      const result = await runCleanupAsync(
        SYSTEM_MONITOR_LIMITS.defaultCleanupHours,
      );
      setLastCleanupResult(result);
      setIsCleanupModalVisible(false);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null;
        Toast.show({
          type: "success",
          text1: "Cleanup Completed",
          text2: `Purged ${result.unverifiedUsersDeleted} stale users, ${result.expiredVerificationsDeleted} OTPs, ${result.expiredSessionsDeleted} sessions.`,
          visibilityTime: 4000,
        });
      }, 150);

      void Promise.allSettled([
        refetchReadiness(),
        queryClient.fetchQuery({
          queryKey: systemMonitorKeys.diagnostics(),
          queryFn: ({ signal }) =>
            getSystemDiagnostics({ refresh: true, signal }),
          staleTime: 0,
        }),
      ]);
    } catch (error) {
      const msg = extractSystemMonitorErrorMessage(
        error,
        "Maintenance cleanup failed.",
        isOffline,
      );
      if (msg) {
        Toast.show({
          type: "error",
          text1: "Maintenance Failed",
          text2: msg,
        });
      }
    } finally {
      cleanupLockRef.current = false;
    }
  }, [
    isOffline,
    isCleaningUp,
    runCleanupAsync,
    refetchReadiness,
    queryClient,
  ]);

  return {
    isFocused,
    isOffline,
    isDiagnosticsLoading,
    isManualRefreshing,
    isRefreshing,
    hasInitialError,
    hasCachedError,
    diagnosticsErrorMessage,
    readiness,
    diagnostics,
    clusterHealth,
    logs,
    filteredLogs,
    selectedLogFilter,
    setSelectedLogFilter,
    isCleanupModalVisible,
    isCleaningUp,
    lastCleanupResult,
    handleManualRefresh,
    handleRetryDiagnostics,
    openCleanupModal,
    closeCleanupModal,
    handleConfirmCleanup,
  };
}
