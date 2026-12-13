import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export const ADMIN_BUS_THEME = {
  background: colors.homeBackground,
  surface: colors.white,
  deepNavy: colors.navyDeep,
  textPrimary: colors.onSurface,
  textSecondary: colors.slate600,
  textMuted: colors.slate500,
  borderSubtle: colors.borderSubtle,
  borderMuted: colors.slate200,
  cardRadius: 24,
  pillRadius: 9999,
  cardShadow: {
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

export { fontFamily, titleFontFamily };
