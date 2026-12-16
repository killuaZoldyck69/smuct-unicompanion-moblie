import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { AdminCourseHubsScreen } from "@/screens/admin-course-hubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { colors } from "@/theme/colors";

export default function AdminCourseHubsTabScreen() {
  const { role, isPending } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.navyDeep} />
      </View>
    );
  }

  if (role !== "ADMIN") {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return <AdminCourseHubsScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.homeBackground,
  },
});

