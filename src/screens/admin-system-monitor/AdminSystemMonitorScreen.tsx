import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SYSTEM_MONITOR_THEME } from "./constants";
import { useSystemMonitorController } from "./hooks/use-system-monitor-controller";
import { MonitorHeader } from "./components/monitor-header";
import {
  MonitorErrorState,
  MonitorStatusBanners,
} from "./components/monitor-status-banners";
import { ClusterHeroCard } from "./components/cluster-hero-card";
import { ObservabilityConsoleCard } from "./components/observability-console-card";
import { InfrastructureQuotasSection } from "./components/infrastructure-quotas-section";
import { RuntimeMemoryCard } from "./components/runtime-memory-card";
import { MaintenanceCleanupCard } from "./components/maintenance-cleanup-card";
import { CleanupConfirmModal } from "./components/cleanup-confirm-modal";

export function AdminSystemMonitorScreen() {
  const insets = useSafeAreaInsets();
  const {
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
  } = useSystemMonitorController();

  const bottomScrollPadding = Math.max(insets.bottom + 110, 130);

  return (
    <View style={styles.container}>
      {isFocused && <ExpoStatusBar style="dark" />}

      <MonitorHeader
        topInset={insets.top}
        isRefreshing={isRefreshing}
        isOffline={isOffline}
        onRefresh={handleManualRefresh}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomScrollPadding },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={handleManualRefresh}
            colors={[SYSTEM_MONITOR_THEME.navy]}
            tintColor={SYSTEM_MONITOR_THEME.navy}
          />
        }
      >
        <View style={styles.innerContent}>
          <MonitorStatusBanners
            isOffline={isOffline}
            hasCachedError={hasCachedError}
            errorMessage={diagnosticsErrorMessage}
            onRetry={handleRetryDiagnostics}
          />

          <ClusterHeroCard
            clusterHealth={clusterHealth}
            readiness={readiness}
            diagnostics={diagnostics}
          />

          {hasInitialError ? (
            <MonitorErrorState
              isOffline={isOffline}
              errorMessage={diagnosticsErrorMessage}
              onRetry={handleRetryDiagnostics}
            />
          ) : (
            <>
              <ObservabilityConsoleCard
                logs={logs}
                filteredLogs={filteredLogs}
                selectedLogFilter={selectedLogFilter}
                onSelectFilter={setSelectedLogFilter}
                isLoading={isDiagnosticsLoading}
                isError={Boolean(diagnosticsErrorMessage)}
                isOffline={isOffline}
              />

              <InfrastructureQuotasSection
                database={diagnostics?.database}
                cloudinary={diagnostics?.cloudinary}
                brevo={diagnostics?.brevo}
                isLoading={isDiagnosticsLoading}
              />

              <RuntimeMemoryCard
                runtime={diagnostics?.runtime}
                database={diagnostics?.database}
              />
            </>
          )}

          <MaintenanceCleanupCard
            isCleaningUp={isCleaningUp}
            isOffline={isOffline}
            lastCleanupResult={lastCleanupResult}
            onPressRunCleanup={openCleanupModal}
          />
        </View>
      </ScrollView>

      <CleanupConfirmModal
        visible={isCleanupModalVisible}
        isCleaningUp={isCleaningUp}
        isOffline={isOffline}
        onClose={closeCleanupModal}
        onConfirm={handleConfirmCleanup}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SYSTEM_MONITOR_THEME.canvas,
  },
  content: {
    paddingHorizontal: SYSTEM_MONITOR_THEME.gutter,
    paddingTop: 16,
  },
  innerContent: {
    width: "100%",
    maxWidth: SYSTEM_MONITOR_THEME.contentMaxWidth,
    alignSelf: "center",
  },
});

export default AdminSystemMonitorScreen;
