import React from "react";
import { Redirect } from "expo-router";
import { AdminCourseHubsScreen } from "@/screens/admin-course-hubs";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function AdminCourseHubsTabScreen() {
  const { role, isPending } = useCurrentUser();

  if (!isPending && role !== "ADMIN") {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return <AdminCourseHubsScreen />;
}

