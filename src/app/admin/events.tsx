import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";

/**
 * Admin Campus Event Management Screen Redirect
 *
 * Redirects to the unified campus events tab screen (/(tabs)/events)
 * while preserving any deep-link query params (eventId, tab, category, search).
 */
export default function AdminEventsManageScreen() {
  const params = useLocalSearchParams();
  return <Redirect href={{ pathname: "/(tabs)/events", params }} />;
}
