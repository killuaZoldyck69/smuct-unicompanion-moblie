import { colors } from "@/theme/colors";
import { FloatingDotConfig } from "./types";

export const SPLASH_DURATION_MS = 5000;

export const SPLASH_STRINGS = {
  TITLE: "UniCompanion",
  SUBTITLE: "Your campus life,\norganized in one place.",
  ACCESSIBILITY_LABEL: "UniCompanion Splash Screen Loading",
};

export const SPLASH_COLORS = {
  background: colors.auth.background,
  titleText: colors.auth.titleText,
  subtitleText: colors.auth.subtitleText,

  // Progress bar
  progressTrack: colors.slate200,
  progressBar: colors.auth.accentBlue,

  // Corner decorations & signature arcs
  cornerBlue: colors.auth.cornerBlue,
  cornerGreen: colors.auth.cornerGreen,
  cornerPurple: colors.auth.cornerPurple,
  cornerPurpleDark: colors.semantic.violet.halo,
  arcBlue: colors.auth.dotInactive,
  arcPurple: colors.auth.dotPurple,
};

/**
 * Animated Floating Dots configurations matching the design mockup:
 * Circle light red, yellow, blue, green, and purple dots with varied
 * physics-like floating movement intervals and offsets.
 */
export const FLOATING_DOTS: FloatingDotConfig[] = [
  {
    id: "dot-purple-tl",
    color: colors.semantic.violet.halo,
    size: 22,
    top: "14%",
    left: "8%",
    durationY: 2000,
    distanceY: -10,
    durationX: 2400,
    distanceX: 6,
    opacity: 0.9,
  },
  {
    id: "dot-yellow-tr",
    color: colors.auth.dotSun,
    size: 18,
    top: "18%",
    right: "8%",
    durationY: 2200,
    distanceY: 10,
    durationX: 1900,
    distanceX: -5,
    opacity: 0.9,
  },
  {
    id: "dot-green-ml",
    color: colors.auth.dotGreen,
    size: 14,
    top: "38%",
    left: "6%",
    durationY: 1800,
    distanceY: -8,
    durationX: 2300,
    distanceX: 5,
    opacity: 0.85,
  },
  {
    id: "dot-blue-le",
    color: colors.auth.dotInactive,
    size: 26,
    top: "43%",
    left: "-2%",
    durationY: 2500,
    distanceY: 12,
    durationX: 2700,
    distanceX: 7,
    opacity: 0.85,
  },
  {
    id: "dot-red-mr",
    color: colors.semantic.rose.border,
    size: 16,
    top: "42%",
    right: "5%",
    durationY: 2100,
    distanceY: -9,
    durationX: 2000,
    distanceX: -6,
    opacity: 0.9,
  },
  {
    id: "dot-purple-re",
    color: colors.semantic.violet.halo,
    size: 30,
    top: "48%",
    right: "-4%",
    durationY: 2600,
    distanceY: 13,
    durationX: 2200,
    distanceX: -8,
    opacity: 0.85,
  },
  {
    id: "dot-green-lr",
    color: colors.auth.dotGreen,
    size: 15,
    top: "81%",
    right: "8%",
    durationY: 2200,
    distanceY: -10,
    durationX: 1900,
    distanceX: 6,
    opacity: 0.85,
  },
  {
    id: "dot-yellow-bl",
    color: colors.semantic.amber.border,
    size: 18,
    bottom: "5%",
    left: "38%",
    durationY: 2300,
    distanceY: 8,
    durationX: 2500,
    distanceX: -6,
    opacity: 0.85,
  },
  {
    id: "dot-red-ll",
    color: colors.semantic.red.borderStrong,
    size: 14,
    bottom: "22%",
    left: "5%",
    durationY: 2400,
    distanceY: -8,
    durationX: 2100,
    distanceX: 5,
    opacity: 0.85,
  },
  {
    id: "dot-blue-br",
    color: colors.semantic.sky.border,
    size: 20,
    bottom: "16%",
    right: "12%",
    durationY: 2000,
    distanceY: 9,
    durationX: 2600,
    distanceX: -7,
    opacity: 0.85,
  },
];
