import { colors } from "@/theme/colors";
import { rounded, shadows } from "@/theme/layout";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export const BUS_UI_THEME = {
  cardRadius: 24,
  pillRadius: rounded.full,
  tabletMaxWidth: 780,
  cardShadow: {
    ...shadows.level1,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 4,
  },
} as const;

export { fontFamily, titleFontFamily };
