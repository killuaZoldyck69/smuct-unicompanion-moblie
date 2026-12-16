import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { HubDetail } from "@/screens/hub-detail";
import { colors } from "@/theme/colors";

export default function CourseHubScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const { isAuthenticated, isPending } = useCurrentUser();
  const rawId = Array.isArray(id) ? id[0] : id;
  const hubId = rawId?.trim() ?? "";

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

  if (!hubId) {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return <HubDetail hubId={hubId} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.homeBackground,
  },
});
