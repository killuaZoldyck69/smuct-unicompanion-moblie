import { Feather } from "@expo/vector-icons";
import { EventCategory } from "@/services/calendar-service";

import { colors } from "@/theme/colors";

export const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  white: colors.white,
  neutralText: colors.onBackground,
  subtleText: colors.slate600,
  cardRadius: 20,
  pillRadius: 9999,
  subtleBorder: colors.borderSubtle,
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 24,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 6,
  },
} as const;

import { fontFamily, titleFontFamily } from "@/theme/typography";
export { fontFamily, titleFontFamily };

export interface CategoryStyleConfig {
  label: string;
  bg: string;
  surfaceBg: string;
  text: string;
  pillBg: string;
  pillText: string;
  icon: keyof typeof Feather.glyphMap;
}

export const CATEGORY_CONFIG: Record<EventCategory, CategoryStyleConfig> = {
  CLASS: {
    label: "Class",
    bg: colors.semantic.sky.soft,
    surfaceBg: colors.semantic.sky.tint,
    text: colors.semantic.sky.deep,
    pillBg: colors.semantic.sky.soft,
    pillText: colors.semantic.sky.deep,
    icon: "book-open",
  },
  REGISTRATION: {
    label: "Registration",
    bg: "#ede9fe",
    surfaceBg: colors.semantic.violet.tint,
    text: colors.semantic.violet.deep,
    pillBg: colors.semantic.violet.border,
    pillText: colors.semantic.violet.deep,
    icon: "edit-3",
  },
  DEADLINE: {
    label: "Deadline",
    bg: colors.semantic.rose.softBorder,
    surfaceBg: colors.semantic.rose.tint,
    text: colors.semantic.rose.deep,
    pillBg: colors.semantic.rose.border,
    pillText: colors.semantic.rose.darkText,
    icon: "alert-circle",
  },
  EXAM: {
    label: "Exam",
    bg: colors.semantic.amber.soft,
    surfaceBg: colors.semantic.amber.tint,
    text: colors.semantic.amber.deep,
    pillBg: colors.semantic.amber.border,
    pillText: colors.semantic.amber.darkText,
    icon: "award",
  },
  HOLIDAY: {
    label: "Holiday",
    bg: colors.semantic.emerald.border,
    surfaceBg: colors.semantic.emerald.tint,
    text: colors.semantic.emerald.darker,
    pillBg: colors.semantic.emerald.mintBorderStrong,
    pillText: colors.semantic.emerald.darkText,
    icon: "sun",
  },
  MAKEUP_CLASS: {
    label: "Makeup",
    bg: "#cffafe",
    surfaceBg: "#ecfeff",
    text: "#0e7490",
    pillBg: "#a5f3fc",
    pillText: "#155e75",
    icon: "repeat",
  },
  RESULT: {
    label: "Result",
    bg: "#ede9fe",
    surfaceBg: colors.semantic.violet.tint,
    text: colors.semantic.violet.deep,
    pillBg: colors.semantic.violet.border,
    pillText: colors.semantic.violet.deep,
    icon: "check-circle",
  },
  ACADEMIC: {
    label: "Academic",
    bg: colors.slate100,
    surfaceBg: colors.slate50,
    text: colors.slate700,
    pillBg: colors.slate200,
    pillText: colors.slate700,
    icon: "bookmark",
  },
  OTHER: {
    label: "Other",
    bg: "#f3f4f6",
    surfaceBg: "#f9fafb",
    text: "#374151",
    pillBg: "#e5e7eb",
    pillText: "#374151",
    icon: "tag",
  },
};
