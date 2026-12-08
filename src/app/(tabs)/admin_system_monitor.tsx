import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";

import { useCurrentUser } from "@/hooks/use-current-user";
import { AdminSystemMonitorScreen } from "@/screens/admin-system-monitor";
import { SYSTEM_MONITOR_THEME } from "@/screens/admin-system-monitor/constants";

/**
 * Admin System Monitor Tab Route
 *
 * Waits for session resolution and redirects unauthenticated or non-admin
 * callers before mounting AdminSystemMonitorScreen or firing diagnostics queries.
 */
export default function AdminSystemMonitorTabScreen() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={SYSTEM_MONITOR_THEME.navy} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return <AdminSystemMonitorScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.canvas,
  },
});
