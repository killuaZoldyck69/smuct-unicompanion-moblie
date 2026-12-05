import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";

/**
 * Admin Campus Notice Management Screen Redirect
 *
 * Redirects to the unified noticeboard tab screen (/(tabs)/notices)
 * while preserving any deep-link query params (noticeId, category, search).
 */
export default function AdminNoticesManageScreen() {
  const params = useLocalSearchParams();
  return <Redirect href={{ pathname: "/(tabs)/notices", params }} />;
}
