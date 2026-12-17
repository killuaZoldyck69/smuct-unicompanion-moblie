import React from "react";
import { Redirect } from "expo-router";

export {
  BENTO_COLORS,
  CATEGORY_CONFIG,
  formatEventDate,
  getMonthAndDay,
} from "@/screens/academic-calendar";

export default function AcademicCalendarLegacyRedirectScreen() {
  return <Redirect href="/(tabs)/academic_calendar" />;
}
