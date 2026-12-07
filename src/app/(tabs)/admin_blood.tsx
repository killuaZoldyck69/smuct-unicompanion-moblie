import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Blood } from "@/screens/blood";
import { BLOOD_THEME } from "@/screens/blood/constants";

/**
 * Admin Blood Bank Tab Route
 *
 * Waits for session resolution and blocks unauthenticated or non-admin
 * callers before mounting the Blood Bank management screen.
 */
export default function AdminBloodTabRoute() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={BLOOD_THEME.crimson} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Blood
      isStackScreen={false}
      headerTitle="Blood Bank"
      headerSubtitle="Admin Management & Emergency Requests"
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.background,
  },
});
