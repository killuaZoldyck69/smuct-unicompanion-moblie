import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export { fontFamily, titleFontFamily };
export {
  DAYS_ORDER,
  DAY_ABBREVIATIONS,
  type CanonicalWeekday,
  type ClassNoticeType,
  type ClassNoticeSummary,
  type ClassRoutineItem,
  type TodayStats,
  type DayScheduleSection,
  type RoutineDayFilterItem,
} from "./schedule-logic";

export const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  white: colors.white,
  neutralText: colors.onBackground,
  subtleText: colors.slate500,
  cardRadius: 20,
  pillRadius: 9999,
  subtleBorder: colors.borderSubtle,
  accentBlue: colors.semantic.sky.accent,
  accentEmerald: colors.semantic.emerald.accent,
  accentAmber: colors.semantic.amber.accent,
  accentRose: colors.semantic.rose.solid,
  accentPurple: colors.semantic.violet.accent,
  shadow: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 4,
  },
} as const;

export interface PastelTheme {
  cardBg: string;
  codePillBg: string;
  codePillText: string;
  tagBg: string;
  tagText: string;
  accent: string;
  halo: string;
}

export const PASTEL_THEMES: Record<string, PastelTheme> = {
  blue: {
    cardBg: colors.white,
    codePillBg: colors.semantic.sky.soft,
    codePillText: colors.semantic.sky.deep,
    tagBg: colors.semantic.sky.tint,
    tagText: colors.semantic.sky.accent,
    accent: colors.semantic.sky.accent,
    halo: colors.semantic.sky.border,
  },
  mint: {
    cardBg: colors.white,
    codePillBg: colors.semantic.emerald.soft,
    codePillText: colors.semantic.emerald.darker,
    tagBg: colors.semantic.emerald.softTint,
    tagText: colors.semantic.emerald.accent,
    accent: colors.semantic.emerald.accent,
    halo: colors.semantic.emerald.mintBorderStrong,
  },
  yellow: {
    cardBg: colors.white,
    codePillBg: colors.semantic.amber.soft,
    codePillText: colors.semantic.amber.deep,
    tagBg: colors.semantic.amber.tint,
    tagText: colors.semantic.amber.accent,
    accent: colors.semantic.amber.accent,
    halo: colors.semantic.amber.border,
  },
  rose: {
    cardBg: colors.white,
    codePillBg: colors.semantic.rose.softBorder,
    codePillText: colors.semantic.rose.deep,
    tagBg: colors.semantic.rose.tint,
    tagText: colors.semantic.rose.solid,
    accent: colors.semantic.rose.solid,
    halo: colors.semantic.rose.border,
  },
  purple: {
    cardBg: colors.white,
    codePillBg: colors.semantic.violet.soft,
    codePillText: colors.semantic.violet.deepest,
    tagBg: colors.semantic.violet.softTint,
    tagText: colors.semantic.violet.accent,
    accent: colors.semantic.violet.accent,
    halo: colors.semantic.violet.halo,
  },
  white: {
    cardBg: colors.white,
    codePillBg: colors.slate100,
    codePillText: colors.slate700,
    tagBg: colors.slate50,
    tagText: colors.slate600,
    accent: colors.slate500,
    halo: colors.slate200,
  },
};
