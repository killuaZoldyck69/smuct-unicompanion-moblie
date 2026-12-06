import React from "react";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import type {
  EventCategory,
  EventTabType,
} from "@/features/events/event-logic";

export type { EventCategory, EventTabType };
export { fontFamily, titleFontFamily };

export type FeatherIconName = React.ComponentProps<typeof Feather>["name"];

export const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  ink: colors.navyInk,
  white: colors.white,
  black: colors.black,
  neutralText: colors.onBackground,
  subtleText: colors.slate500,
  slate800: colors.slate800,
  slate700: colors.slate700,
  slate600: colors.slate600,
  slate400: colors.slate400,
  slate300: colors.slate300,
  slate200: colors.slate200,
  slate100: colors.slate100,
  slate50: colors.slate50,
  cardRadius: 24,
  pillRadius: 9999,
  searchRadius: 14,
  subtleBorder: colors.borderSubtle,
  cardBorder: colors.borderCard,
  scrimDark: colors.scrimDark,
  navyScrim: colors.inkAlpha40,
  whiteAlpha20: colors.whiteAlpha20,
  blueTint: colors.semantic.blue.tint,
  blueSoft: colors.semantic.blue.soft,
  blueBorder: colors.semantic.blue.border,
  blueAccent: colors.semantic.blue.accent,
  blueDarker: colors.semantic.blue.darker,
  blueSolid: colors.semantic.blue.solid,
  blueAlpha15: colors.semantic.blue.alpha15,
  blueAlpha20: colors.semantic.blue.alpha20,
  indigoTint: colors.semantic.indigo.tint,
  indigoBorder: colors.semantic.indigo.border,
  indigoDeep: colors.semantic.indigo.deep,
  skyLight: colors.semantic.sky.light,
  emeraldTint: colors.semantic.emerald.tint,
  emeraldSoftTint: colors.semantic.emerald.softTint,
  emeraldBorder: colors.semantic.emerald.mintBorderStrong,
  emeraldAccent: colors.semantic.emerald.accent,
  emeraldDarkText: colors.semantic.emerald.darkText,
  tealTint: colors.semantic.teal.tint,
  tealSolid: colors.semantic.teal.solid,
  tealDeep: colors.semantic.teal.deep,
  amberTint: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberText: colors.semantic.amber.deep,
  roseTint: colors.semantic.rose.tint,
  roseSoftBorder: colors.semantic.rose.softBorder,
  roseBorder: colors.semantic.rose.border,
  roseSolid: colors.semantic.rose.solid,
  roseDeep: colors.semantic.rose.deep,
  roseDarkText: colors.semantic.rose.darkText,
  violetTint: colors.semantic.violet.tint,
  violetAccent: colors.semantic.violet.accent,
  redTint: colors.semantic.red.tint,
  redSoftBorder: colors.semantic.red.softBorder,
  redBorder: colors.semantic.red.border,
  redAccent: colors.semantic.red.accent,
  redText: colors.semantic.red.deep,
  shadow: {
    shadowColor: colors.black,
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

export interface EventTabCounts {
  all: number;
  today: number;
  upcoming: number;
  past: number;
}

export interface EventCategoryConfig {
  key: EventCategory | string;
  label: string;
  icon: FeatherIconName;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}

export const EVENT_CATEGORIES: EventCategoryConfig[] = [
  {
    key: "WORKSHOP",
    label: "Workshop",
    icon: "tool",
    badgeBg: colors.semantic.blue.tint,
    badgeText: colors.semantic.blue.accent,
    badgeBorder: colors.semantic.blue.alpha20,
  },
  {
    key: "TECH",
    label: "Tech & Coding",
    icon: "code",
    badgeBg: colors.semantic.indigo.border,
    badgeText: colors.semantic.indigo.deep,
    badgeBorder: colors.semantic.indigo.alpha14,
  },
  {
    key: "ACADEMIC",
    label: "Academic",
    icon: "book-open",
    badgeBg: colors.semantic.emerald.tint,
    badgeText: colors.semantic.emerald.darker,
    badgeBorder: colors.semantic.emerald.alpha15,
  },
  {
    key: "CULTURAL",
    label: "Cultural Fest",
    icon: "music",
    badgeBg: colors.semantic.rose.softSurface,
    badgeText: colors.semantic.rose.deep,
    badgeBorder: colors.semantic.rose.alpha14,
  },
  {
    key: "SEMINAR",
    label: "Seminar",
    icon: "mic",
    badgeBg: colors.semantic.amber.soft,
    badgeText: colors.semantic.amber.deep,
    badgeBorder: colors.semantic.amber.brownAlpha14,
  },
  {
    key: "SPORTS",
    label: "Sports",
    icon: "activity",
    badgeBg: colors.semantic.orange.soft,
    badgeText: colors.semantic.orange.deep,
    badgeBorder: colors.semantic.amber.brownAlpha14,
  },
  {
    key: "CLUB",
    label: "Club & Society",
    icon: "users",
    badgeBg: colors.semantic.violet.tint,
    badgeText: colors.semantic.violet.accent,
    badgeBorder: colors.semantic.violet.border,
  },
  {
    key: "GENERAL",
    label: "General",
    icon: "calendar",
    badgeBg: colors.slate100,
    badgeText: colors.slate600,
    badgeBorder: colors.borderCard,
  },
];

export const getCategoryConfig = (key?: string | null): EventCategoryConfig => {
  const normalized = (key || "GENERAL").toUpperCase().trim();
  const found = EVENT_CATEGORIES.find((c) => c.key === normalized);
  return (
    found || {
      key: normalized,
      label: key || "General",
      icon: "calendar",
      badgeBg: colors.slate100,
      badgeText: colors.slate600,
      badgeBorder: colors.borderCard,
    }
  );
};
