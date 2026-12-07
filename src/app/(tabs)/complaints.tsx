import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ComplaintsScreen } from "@/screens/complaints";
import { COMPLAINT_THEME } from "@/screens/complaints/constants";

/**
 * Student/Teacher Complaints Tab Route
 *
 * Waits for session resolution before rendering ComplaintsScreen,
 * redirects unauthenticated callers to login, and forwards ADMINs
 * to /(tabs)/admin_complaints so /api/complaints/my* never fires 403.
 */
export default function ComplaintsTabScreen() {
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

  if (user?.role === "ADMIN") {
    return <Redirect href="/(tabs)/admin_complaints" />;
  }

  if (user?.role !== "STUDENT" && user?.role !== "TEACHER") {
    return <Redirect href="/(tabs)" />;
  }

  return <ComplaintsScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COMPLAINT_THEME.background,
  },
});
