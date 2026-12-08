import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect } from "expo-router";
import { useCurrentUser } from "@/hooks/use-current-user";
import { FieldBooking } from "@/screens/field-booking";
import { FIELD_THEME } from "@/screens/field-booking/constants";

export default function FieldBookingTabRoute() {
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

  if (
    user?.role !== "STUDENT" &&
    user?.role !== "TEACHER" &&
    user?.role !== "ADMIN"
  ) {
    return <Redirect href="/(tabs)" />;
  }

  return <FieldBooking />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: FIELD_THEME.canvas,
  },
});
