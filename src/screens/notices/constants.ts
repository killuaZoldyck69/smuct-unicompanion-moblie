import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { NoticeCategory } from "@/features/notices/notice-logic";
import { NoticeCategoryKey, NoticeCategoryTheme } from "./types";

export const NOTICE_COLORS = {
  background: colors.homeBackground,
  surface: colors.white,
  surfaceMuted: colors.slate100,
  surfaceSubtle: colors.slate50,
  deepNavy: colors.navyDeep,
  neutralText: colors.onSurface,
  bodyText: colors.slate700,
  subtleText: colors.slate500,
  mutedBorder: colors.inkAlpha08,
  subtleBorder: colors.borderCard,
  divider: colors.inkAlpha08,
  white: colors.white,
  black: colors.black,
  whiteAlpha20: colors.whiteAlpha20,
  skyTint: colors.semantic.sky.tint,
  skyBorder: colors.semantic.sky.border,
  skyAccent: colors.semantic.sky.solid,
  blueTint: colors.semantic.blue.tint,
  blueAccent: colors.semantic.blue.accent,
  blueAlpha15: colors.semantic.blue.alpha15,
  redTint: colors.semantic.red.tint,
  redBorder: colors.semantic.red.border,
  redAccent: colors.semantic.red.accent,
  redText: colors.semantic.red.deep,
  redAlpha15: colors.semantic.red.alpha20,
  emeraldTint: colors.semantic.emerald.tint,
  emeraldText: colors.semantic.emerald.darkText,
  emeraldAlpha20: colors.semantic.emerald.alpha15,
  amberTint: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberText: colors.semantic.amber.deep,
  slate300: colors.slate300,
  slate400: colors.slate400,
  cardRadius: 18,
  pillRadius: 9999,
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 3,
  },
} as const;

export const CATEGORY_THEMES: Record<NoticeCategory, NoticeCategoryTheme> = {
  ACADEMIC: {
    key: "ACADEMIC",
    label: "Academic",
    description: "Exams, class routines, registration, and academic circulars",
    badgeBg: colors.semantic.indigo.border,
    badgeText: colors.semantic.indigo.darker,
    badgeBorder: colors.semantic.indigo.alpha14,
    accentBarColor: colors.semantic.indigo.soft,
    icon: "book-open",
    iconBg: colors.semantic.indigo.alpha14,
  },
  HOLIDAY: {
    key: "HOLIDAY",
    label: "Holiday",
    description: "Campus closures, national holidays, and semester breaks",
    badgeBg: colors.semantic.emerald.border,
    badgeText: colors.semantic.emerald.darkText,
    badgeBorder: colors.semantic.emerald.alpha15,
    accentBarColor: colors.semantic.emerald.solid,
    icon: "sun",
    iconBg: colors.semantic.emerald.alpha15,
  },
  TRANSPORT: {
    key: "TRANSPORT",
    label: "Transport",
    description: "University shuttle routes, bus schedules, and transit updates",
    badgeBg: colors.semantic.sky.soft,
    badgeText: colors.semantic.sky.deep,
    badgeBorder: colors.semantic.sky.border,
    accentBarColor: colors.semantic.sky.solid,
    icon: "truck",
    iconBg: colors.semantic.sky.tint,
  },
  GENERAL: {
    key: "GENERAL",
    label: "General",
    description: "Administrative circulars, events, and general campus updates",
    badgeBg: colors.slate100,
    badgeText: colors.slate600,
    badgeBorder: colors.slate200,
    accentBarColor: colors.slate500,
    icon: "file-text",
    iconBg: colors.slate100,
  },
};

export const DEFAULT_CATEGORY_THEME: NoticeCategoryTheme = CATEGORY_THEMES.GENERAL;

export const NOTICE_FILTER_OPTIONS: Array<{
  key: NoticeCategoryKey;
  label: string;
  description: string;
}> = [
  {
    key: "ALL",
    label: "All Notices",
    description: "View every official campus notice and circular",
  },
  {
    key: "ACADEMIC",
    label: CATEGORY_THEMES.ACADEMIC.label,
    description: CATEGORY_THEMES.ACADEMIC.description,
  },
  {
    key: "HOLIDAY",
    label: CATEGORY_THEMES.HOLIDAY.label,
    description: CATEGORY_THEMES.HOLIDAY.description,
  },
  {
    key: "TRANSPORT",
    label: CATEGORY_THEMES.TRANSPORT.label,
    description: CATEGORY_THEMES.TRANSPORT.description,
  },
  {
    key: "GENERAL",
    label: CATEGORY_THEMES.GENERAL.label,
    description: CATEGORY_THEMES.GENERAL.description,
  },
];

export const NOTICE_CREATION_CATEGORIES: Array<{
  key: NoticeCategory;
  label: string;
  theme: NoticeCategoryTheme;
}> = [
  { key: "ACADEMIC", label: "Academic", theme: CATEGORY_THEMES.ACADEMIC },
  { key: "HOLIDAY", label: "Holiday", theme: CATEGORY_THEMES.HOLIDAY },
  { key: "TRANSPORT", label: "Transport", theme: CATEGORY_THEMES.TRANSPORT },
  { key: "GENERAL", label: "General", theme: CATEGORY_THEMES.GENERAL },
];

export { fontFamily, titleFontFamily };
