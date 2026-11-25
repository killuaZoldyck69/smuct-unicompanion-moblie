import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export { fontFamily, titleFontFamily };

export const EXAM_THEME = {
  background: colors.background,
  surface: colors.white,
  surfaceMuted: colors.slate100,
  surfaceHighlight: colors.slate50,

  cardBorder: colors.borderCard,
  divider: colors.borderSubtle,
  slateBorder: colors.slate300,

  textPrimary: colors.navyInk,
  textSecondary: colors.slate500,
  textMuted: colors.slate400,

  deepNavy: colors.navyInk,
  white: colors.white,

  tabBarBg: colors.softNeutralSurface,
  tabActiveBg: colors.navyInk,
  tabActiveText: colors.white,
  tabInactiveText: colors.slate500,

  mint: colors.semantic.teal.solid,
  mintHero: colors.semantic.emerald.accent,
  mintBg: colors.semantic.emerald.tint,
  mintHeroSurface: colors.semantic.emerald.softSurface,
  mintBorder: colors.semantic.emerald.border,
  mintDivider: colors.semantic.teal.alpha18,
  mintText: colors.semantic.emerald.darkText,
  emeraldLight: colors.semantic.emerald.light,

  softBlue: colors.semantic.blue.accent,
  softBlueBg: colors.semantic.blue.tint,
  softBlueSoft: colors.semantic.blue.soft,
  softBlueBorder: colors.semantic.blue.border,
  softBlueText: colors.semantic.blue.darker,

  skySoft: colors.semantic.sky.soft,

  amber: colors.semantic.amber.accent,
  amberBg: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberText: colors.semantic.amber.deep,

  lavender: colors.semantic.violet.accent,
  lavenderBg: colors.semantic.violet.tint,
  lavenderBorder: colors.semantic.violet.border,
  lavenderText: colors.semantic.violet.deep,

  danger: colors.semantic.red.accent,
  dangerBg: colors.semantic.red.softBorder,
  dangerBorder: colors.semantic.red.border,
  dangerText: colors.semantic.red.darkText,

  completedBg: colors.slate100,
  completedText: colors.slate600,

  cardRadius: 20,
  pillRadius: 9999,
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 14,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
} as const;

export type ExamTheme = typeof EXAM_THEME;
