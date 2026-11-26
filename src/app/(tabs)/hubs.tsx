import React from "react";
import { Redirect } from "expo-router";
import { Hubs } from "@/screens/hubs";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function HubsDashboardScreen() {
  const { role } = useCurrentUser();

  if (role === "ADMIN") {
    return <Redirect href="/(tabs)/admin_course_hubs" />;
  }

  return <Hubs />;
}
