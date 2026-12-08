import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { FIELD_THEME } from "@/screens/field-booking/constants";

export default function AdminFieldBookingScreen() {
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={FIELD_THEME.navy} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(tabs)/field-booking" />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: FIELD_THEME.canvas,
  },
});
