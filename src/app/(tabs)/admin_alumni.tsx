import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { AlumniScreen } from "@/screens/alumni";
import { colors } from "@/theme/colors";

/**
 * Admin Alumni Tab Route
 *
 * Enforces client-side role gating before mounting AlumniScreen
 * so non-admin deep links redirect cleanly to /(tabs).
 */
export default function AdminAlumniTabRoute() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.navyDeep} />
      </View>
    );
  }

  if (!isAuthenticated || user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <AlumniScreen
      headerTitle="Alumni Network"
      headerSubtitle="Admin Management & Directory"
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.homeBackground,
  },
});
