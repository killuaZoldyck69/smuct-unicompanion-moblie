import { colors } from "@/theme/colors";
import { rounded } from "@/theme/layout";

export const FIELD_THEME = {
  canvas: colors.adminBackground,
  card: colors.white,
  white: colors.white,
  black: colors.black,
  whiteAlpha20: colors.whiteAlpha20,
  deepNavy: colors.navyDeep,
  navy: colors.navyInk,
  navySecondary: colors.slate800,
  navyMuted: colors.slate700,
  slate: colors.slate500,
  slateLight: colors.slate400,
  slateSubtle: colors.slate100,
  slateBorder: colors.slate300,
  border: colors.inkAlpha08,
  borderSubtle: colors.borderSubtle,
  borderCard: colors.borderCard,
  dividerSubtle: colors.navyAlpha05,
  borderFocus: colors.semantic.blue.solid,
  primary: colors.navyInk,
  primaryLight: colors.semantic.blue.tint,
  scrim: colors.scrimDark,

  trackBg: colors.slate200,
  trackBorder: colors.navyAlpha05,
  badgeInactiveBg: colors.slate300,
  timelineLine: colors.slate300,
  dotSelected: colors.semantic.emerald.light,

  // Semantic Status Tokens
  emerald: colors.semantic.emerald.accent,
  emeraldBg: colors.semantic.emerald.tint,
  emeraldBorder: colors.semantic.emerald.mintBorderStrong,

  amber: colors.semantic.amber.accent,
  amberBg: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,

  rose: colors.semantic.rose.solid,
  roseBg: colors.semantic.rose.tint,
  roseBorder: colors.semantic.rose.border,
  noticeText: colors.semantic.red.darkText,

  indigo: colors.semantic.indigo.deep,
  indigoBg: colors.semantic.indigo.tint,
  indigoBorder: colors.semantic.indigo.border,

  lavenderBg: colors.semantic.violet.tint,
  lavenderText: colors.semantic.violet.darkText,
  lavenderBorder: colors.semantic.violet.border,
  adminAccent: colors.semantic.violet.accent,
  adminBadgeBg: colors.semantic.violet.tint,
  adminBadgeBorder: colors.semantic.violet.border,

  skeletonBase: colors.slate200,
  skeletonStrong: colors.slate300,
  skeletonSubtle: colors.slate100,

  offlineBg: colors.semantic.amber.tint,
  offlineBorder: colors.semantic.amber.border,
  offlineText: colors.semantic.amber.darkText,
  offlineAccent: colors.semantic.amber.deep,

  errorBg: colors.semantic.red.tint,
  errorBorder: colors.semantic.red.border,
  errorText: colors.semantic.red.deep,
  errorAccent: colors.semantic.red.accent,

  selectedRowBg: colors.navyAlpha05,
  switchTrackClosed: colors.semantic.rose.border,
  switchTrackOpen: colors.semantic.emerald.mintBorderStrong,

  artFieldStart: colors.semantic.emerald.mintBorderStrong,
  artFieldEnd: colors.semantic.emerald.light,
  artSkyStart: colors.semantic.sky.soft,
  artSkyEnd: colors.semantic.emerald.softTint,
  artBuildingBase: colors.slate300,
  artBuildingMid: colors.slate400,
  artBuildingDark: colors.slate500,
  artWindow: colors.slate50,
  artTreeLight: colors.semantic.emerald.mintBorder,
  artTreeMid: colors.semantic.emerald.light,
  artPole: colors.slate500,
  artLightHead: colors.slate600,
  artLightBulb: colors.semantic.amber.border,
  artLine: colors.white,

  pillRadius: rounded.full,
  contentMaxWidth: 780,
} as const;

export const PURPOSE_SUGGESTIONS = [
  "🏏 Cricket Match",
  "⚽ Football Match",
  "🏸 Badminton",
  "🎉 Cultural / Fest",
  "🏃 Sports Day",
  "📸 Photography",
] as const;

export const TIME_SLOT_PRESETS = [
  { label: "Morning", start: "08:00", end: "11:00", icon: "sun" as const },
  { label: "Afternoon", start: "14:00", end: "16:30", icon: "sunset" as const },
  { label: "Evening", start: "16:30", end: "19:00", icon: "cloud" as const },
  { label: "Night Lights", start: "19:00", end: "21:30", icon: "moon" as const },
] as const;
