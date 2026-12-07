import { colors } from "@/theme/colors";
import { rounded, shadows } from "@/theme/layout";
import { CAMPUS_HUB_COLORS } from "@/screens/campus-hub/shared/design-tokens";

export const COMPLAINT_THEME = {
  background: colors.homeBackground,
  surface: colors.white,
  surfaceSubtle: colors.slate50,
  surfaceMuted: colors.slate100,
  borderSubtle: colors.borderSubtle,
  borderCard: colors.borderCard,
  borderInput: colors.slate200,
  borderStrong: colors.slate300,
  scrim: colors.scrimDark,

  navyDeep: colors.navyDeep,
  textPrimary: colors.navyDeep,
  textBody: colors.onBackground,
  textMuted: colors.slate500,
  textSecondary: colors.slate600,
  white: colors.white,
  whiteAlpha20: colors.whiteAlpha20,

  accent: CAMPUS_HUB_COLORS.complaintAccent,
  accentLight: CAMPUS_HUB_COLORS.complaintAccentLight,
  accentText: CAMPUS_HUB_COLORS.complaintAccentText,

  anonymousBg: colors.semantic.indigo.tint,
  anonymousBorder: colors.semantic.indigo.border,
  anonymousSolid: colors.semantic.indigo.soft,
  anonymousTrackOn: colors.semantic.indigo.alpha14,
  anonymousBannerBg: colors.semantic.violet.tint,
  anonymousBannerBorder: colors.semantic.violet.border,
  anonymousBannerTitle: colors.semantic.violet.darkText,
  anonymousBannerDesc: colors.semantic.violet.accent,

  statusAll: {
    color: colors.navyDeep,
    bg: colors.slate100,
    border: colors.slate300,
  },
  statusPending: {
    color: colors.semantic.amber.deep,
    text: colors.semantic.amber.darkText,
    bg: colors.semantic.amber.soft,
    surface: colors.semantic.amber.tint,
    border: colors.semantic.amber.border,
  },
  statusAccepted: {
    color: colors.semantic.sky.accent,
    text: colors.semantic.sky.deep,
    bg: colors.semantic.sky.soft,
    surface: colors.semantic.sky.tint,
    border: colors.semantic.sky.border,
    darkText: colors.navyInk,
  },
  statusResolved: {
    color: colors.semantic.emerald.darker,
    bg: colors.semantic.emerald.border,
    surface: colors.semantic.emerald.tint,
    border: colors.semantic.emerald.mintBorderStrong,
    fill: colors.semantic.emerald.accent,
  },
  statusRejected: {
    color: colors.semantic.red.deep,
    bg: colors.semantic.red.softBorder,
    surface: colors.semantic.red.tint,
    border: colors.semantic.red.border,
    accent: colors.semantic.red.accent,
  },

  danger: colors.semantic.rose.solid,
  dangerBg: colors.semantic.rose.tint,
  dangerSoft: colors.semantic.rose.softBorder,
  dangerBorder: colors.semantic.rose.softBorder,

  offlineBg: colors.semantic.amber.tint,
  offlineBorder: colors.semantic.amber.border,
  offlineText: colors.semantic.amber.darkText,
  offlineAccent: colors.semantic.amber.deep,

  skeletonBase: colors.slate200,
  skeletonStrong: colors.slate300,
  skeletonDivider: colors.slate100,

  pillRadius: rounded.full,
  shadow: {
    ...shadows.level1,
    shadowColor: colors.black,
    shadowRadius: 16,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
  },
  contentMaxWidth: 780,
} as const;
