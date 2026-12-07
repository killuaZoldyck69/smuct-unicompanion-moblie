import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { AdminComplaintsScreen } from "@/screens/complaints/admin-complaints";
import { COMPLAINT_THEME } from "@/screens/complaints/constants";

/**
 * Admin Complaints Tab Route
 *
 * Waits for session resolution, redirects unauthenticated or non-admin
 * callers before mounting AdminComplaintsScreen or triggering admin queries.
 */
export default function AdminComplaintsTabRoute() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COMPLAINT_THEME.accent} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return <AdminComplaintsScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COMPLAINT_THEME.background,
  },
});
