import { colors } from "@/theme/colors";
import { parseOrdinalParts } from "@/utils/academic-ordinal";
import { fontFamily, titleFontFamily } from "@/theme/typography";
export { fontFamily, titleFontFamily };

export const BENTO_COLORS = {
  // Base Surfaces
  background: colors.homeBackground,
  surface: colors.white,
  surfaceElevated: colors.white,
  surfaceSubtle: colors.slate100,

  // Typography
  textPrimary: colors.navyDeep,
  textSecondary: colors.slate500,
  textMuted: colors.slate400,

  // Brand / Accents
  deepNavy: colors.navyDeep,
  primary: colors.secondary,
  secondary: colors.semantic.sky.accent,

  // Borders
  border: colors.navyAlpha08,
  borderColor: colors.slate200,
  subtleBorder: colors.navyAlpha05,

  // Feedback
  success: colors.semantic.emerald.accent,
  warning: colors.semantic.amber.accent,
  danger: colors.semantic.red.accent,

  // Pastels
  pastelMint: colors.semantic.emerald.border,
  pastelBlue: colors.semantic.sky.soft,
  pastelIndigo: colors.semantic.indigo.border,
  pastelLavender: colors.semantic.violet.soft,
  pastelPink: colors.semantic.rose.soft,
  pastelYellow: colors.auth.cornerYellow,
  pastelPeach: colors.semantic.orange.soft,
  pastelRose: colors.semantic.rose.softBorder,
  pastelSage: colors.semantic.emerald.soft,
  pastelTeal: colors.semantic.teal.soft,

  // Geometry
  cardRadius: 24,
  pillRadius: 9999,
  innerRadius: 14,

  // Shadows
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 14,
    elevation: 2,
  },
  cardShadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 22,
    elevation: 4,
  },
} as const;

/**
 * Helper to get ordinal suffix for numbers (e.g. 1 -> 1st, 2 -> 2nd, 3 -> 3rd)
 */
export const getOrdinalSuffix = (num: number | string): string => {
  const parts = parseOrdinalParts(num);
  return `${parts.numberPart}${parts.suffix}`;
};

/**
 * Helper to split a number or ordinal string into number and suffix for superscript styling
 */
export const splitOrdinal = (
  val?: number | string | null,
): { number: string; suffix: string } => {
  const parts = parseOrdinalParts(val);
  return { number: parts.numberPart, suffix: parts.suffix };
};
