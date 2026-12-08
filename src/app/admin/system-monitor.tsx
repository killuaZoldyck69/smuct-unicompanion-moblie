import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";

import { useCurrentUser } from "@/hooks/use-current-user";
import { SYSTEM_MONITOR_THEME } from "@/screens/admin-system-monitor/constants";

/**
 * Admin System Monitor Route Redirect
 *
 * Verifies session & ADMIN role before redirecting to the unified
 * system monitor tab screen (/(tabs)/admin_system_monitor).
 */
export default function AdminSystemMonitorRoute() {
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

  return <Redirect href="/(tabs)/admin_system_monitor" />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.canvas,
  },
});
