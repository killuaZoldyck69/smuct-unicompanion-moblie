import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import type {
  BusDirectionFilter,
  BusScheduleCounts,
} from "@/features/bus/types";

export const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  white: colors.white,
  neutralText: colors.onSurface,
  subtleText: colors.slate500,
  subtleBorder: colors.borderSubtle,
  cardRadius: 24,
  pillRadius: 9999,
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

export { fontFamily, titleFontFamily };

export type DirectionFilter = BusDirectionFilter;
export type { BusScheduleCounts };
