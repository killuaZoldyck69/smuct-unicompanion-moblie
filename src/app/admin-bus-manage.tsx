import React from "react";
import { Redirect } from "expo-router";

export default function LegacyAdminBusManageRedirect() {
  return <Redirect href="/(tabs)/admin_bus" />;
}
