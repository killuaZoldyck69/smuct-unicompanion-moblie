import React from "react";
import { Redirect } from "expo-router";

export default function LegacyBusScheduleRedirect() {
  return <Redirect href="/(tabs)/bus-schedule" />;
}
