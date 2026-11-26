import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import type { CgpaToneKey } from "./utils";

export { fontFamily, titleFontFamily };

export const CGPA_THEME = {
  background: colors.adminBackground,
  white: colors.white,
  deepNavy: colors.navyDeep,
  neutralText: colors.navyInk,
  subtleText: colors.slate600,
  mutedText: colors.slate500,
  borderColor: colors.slate200,
  softSurface: colors.slate50,
  surfaceMuted: colors.slate100,
  disabledSurface: colors.slate200,
  disabledBorder: colors.slate300,
  scrim: colors.scrimDark,
  ripple: colors.inkAlpha08,

  primaryBlue: colors.semantic.blue.accent,
  primaryBlueDark: colors.semantic.blue.darker,
  primaryBlueTint: colors.semantic.blue.tint,

  indigoTint: colors.semantic.indigo.tint,
  indigoSurface: colors.semantic.indigo.softSurface,
  indigoBorder: colors.semantic.indigo.border,
  indigoSolid: colors.semantic.indigo.solid,
  indigoDark: colors.semantic.indigo.darker,

  amberTint: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberDarkText: colors.semantic.amber.darkText,

  redTint: colors.semantic.red.tint,
  redBorder: colors.semantic.red.border,
  redAccent: colors.semantic.red.accent,
  redDeep: colors.semantic.red.deep,

  cardRadius: 24,
  innerCardRadius: 20,
  pillRadius: 9999,
  shadow: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: colors.semantic.blue.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 22,
    elevation: 3,
  },
} as const;

export interface CgpaToneStyle {
  text: string;
  ring: string;
  surface: string;
  border: string;
  dot: string;
}

export const CGPA_TONE_STYLES: Record<CgpaToneKey, CgpaToneStyle> = {
  neutral: {
    text: colors.semantic.indigo.darker,
    ring: colors.semantic.indigo.solid,
    surface: colors.semantic.indigo.tint,
    border: colors.semantic.indigo.border,
    dot: colors.semantic.indigo.solid,
  },
  emerald: {
    text: colors.semantic.emerald.darker,
    ring: colors.semantic.emerald.accent,
    surface: colors.semantic.emerald.tint,
    border: colors.semantic.emerald.border,
    dot: colors.semantic.emerald.accent,
  },
  blue: {
    text: colors.semantic.blue.darker,
    ring: colors.semantic.blue.accent,
    surface: colors.semantic.blue.tint,
    border: colors.semantic.blue.border,
    dot: colors.semantic.blue.accent,
  },
  sky: {
    text: colors.semantic.sky.deep,
    ring: colors.semantic.sky.accent,
    surface: colors.semantic.sky.tint,
    border: colors.semantic.sky.border,
    dot: colors.semantic.sky.accent,
  },
  amber: {
    text: colors.semantic.amber.deep,
    ring: colors.semantic.amber.deep,
    surface: colors.semantic.amber.tint,
    border: colors.semantic.amber.border,
    dot: colors.semantic.amber.deep,
  },
  rose: {
    text: colors.semantic.rose.deep,
    ring: colors.semantic.rose.solid,
    surface: colors.semantic.rose.tint,
    border: colors.semantic.rose.border,
    dot: colors.semantic.rose.solid,
  },
  red: {
    text: colors.semantic.red.deep,
    ring: colors.semantic.red.accent,
    surface: colors.semantic.red.tint,
    border: colors.semantic.red.border,
    dot: colors.semantic.red.accent,
  },
};
