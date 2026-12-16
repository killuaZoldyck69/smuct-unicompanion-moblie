import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";

import { useCurrentUser } from "@/hooks/use-current-user";
import { BusScheduleScreen } from "@/screens/bus-schedule";
import { colors } from "@/theme/colors";

export default function BusScheduleRoute() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.navyDeep} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (
    user?.role !== "STUDENT" &&
    user?.role !== "TEACHER" &&
    user?.role !== "ADMIN"
  ) {
    return <Redirect href="/(tabs)" />;
  }

  return <BusScheduleScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.homeBackground,
  },
});
