import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useCurrentUser } from "@/hooks/use-current-user";
import { NotificationsScreen } from "@/screens/notifications";
import { colors } from "@/theme/colors";

export default function NotificationsTabScreen() {
  const { isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ExpoStatusBar style="dark" />
        <ActivityIndicator
          size="large"
          color={colors.semantic.indigo.solid}
          accessibilityLabel="Loading notifications"
        />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <NotificationsScreen />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.homeBackground,
  },
});
