import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export { fontFamily, titleFontFamily };

export const THEME = {
  bg: colors.adminBackground,
  headerBg: colors.adminBackground,
  cardBg: colors.white,
  cardBorder: colors.slate100,
  textPrimary: colors.navyInk,
  textSecondary: colors.slate500,
  textMuted: colors.slate400,
  inputBg: colors.white,
  inputBorder: colors.slate200,
  primary: colors.semantic.indigo.deep,
  primaryBg: colors.semantic.indigo.tint,
  pillActive: colors.semantic.indigo.deep,
  pillInactive: colors.auth.cornerPurple,
};

export const AVATAR_PASTELS = [
  { bg: colors.semantic.emerald.tint, border: colors.semantic.emerald.border },
  { bg: colors.semantic.blue.tint, border: colors.semantic.blue.soft },
  { bg: colors.semantic.violet.tint, border: colors.semantic.violet.border },
  { bg: colors.semantic.amber.tint, border: colors.semantic.amber.soft },
  { bg: colors.semantic.rose.tint, border: colors.semantic.rose.softBorder },
];
