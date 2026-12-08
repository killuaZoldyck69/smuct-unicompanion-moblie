import { Platform } from "react-native";
import { colors } from "@/theme/colors";
import { shadows, spacing } from "@/theme/layout";

export const monoFont = Platform.select({
  ios: "Courier New",
  android: "monospace",
  default: "monospace",
});

export const SYSTEM_MONITOR_THEME = {
  canvas: colors.homeBackground,
  card: colors.white,
  cardSubtle: colors.slate50,
  surfaceMuted: colors.slate100,
  headerBorder: colors.softNeutralSurface,
  border: colors.slate200,
  borderSubtle: colors.slate100,
  divider: colors.slate100,

  navy: colors.navyDeep,
  ink: colors.navyInk,
  slate700: colors.slate700,
  slate600: colors.slate600,
  slate: colors.slate500,
  slateMuted: colors.slate400,
  white: colors.white,

  primaryShadow: shadows.level1,
  contentMaxWidth: 760,
  gutter: spacing.marginMobile,

  // Status semantics
  healthyBg: colors.semantic.emerald.tint,
  healthyBorder: colors.semantic.emerald.border,
  healthySolid: colors.semantic.emerald.solid,
  healthyAccent: colors.semantic.emerald.accent,
  healthyText: colors.semantic.emerald.darker,

  degradedBg: colors.semantic.amber.tint,
  degradedBorder: colors.semantic.amber.border,
  degradedSolid: colors.semantic.amber.solid,
  degradedAccent: colors.semantic.amber.accent,
  degradedText: colors.semantic.amber.darkText,

  errorBg: colors.semantic.red.tint,
  errorBorder: colors.semantic.red.border,
  errorSolid: colors.semantic.red.solid,
  errorAccent: colors.semantic.red.accent,
  errorText: colors.semantic.red.deep,

  offlineBg: colors.semantic.amber.tint,
  offlineBorder: colors.semantic.amber.border,
  offlineAccent: colors.semantic.amber.deep,
  offlineText: colors.semantic.amber.darkest,

  // Subsystem card accents
  blueBg: colors.semantic.blue.tint,
  blueBorder: colors.semantic.blue.border,
  blueSolid: colors.semantic.blue.solid,
  blueAccent: colors.semantic.blue.accent,

  indigoAccent: colors.semantic.indigo.soft,

  orangeBg: colors.semantic.orange.tint,
  orangeAccent: colors.semantic.orange.accent,

  violetBg: colors.semantic.violet.tint,
  violetBorder: colors.semantic.violet.border,
  violetAccent: colors.semantic.violet.accent,
  purpleSolid: colors.auth.accentPurple,
  skySolid: colors.semantic.sky.light,

  // Dark terminal observability console tokens
  terminalBg: colors.avatarDark,
  terminalHeaderBg: colors.navyInk,
  terminalSubBarBg: colors.navyDeep,
  terminalBorder: colors.slate800,
  terminalChipBg: colors.slate800,
  terminalChipActiveBg: colors.semantic.blue.accent,
  terminalText: colors.slate200,
  terminalMuted: colors.slate400,
  terminalSubtle: colors.slate500,

  scrim: colors.scrimDark,
} as const;
