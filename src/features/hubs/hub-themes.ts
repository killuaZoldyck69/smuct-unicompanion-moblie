import { colors } from "@/theme/colors";

export interface HubCardTheme {
  bg: string;
  tagBg: string;
  caughtUpBg: string;
  caughtUpText: string;
}

export const CARD_THEMES: HubCardTheme[] = [
  {
    bg: colors.semantic.emerald.border,
    tagBg: colors.white,
    caughtUpBg: colors.semantic.emerald.mintBorderStrong,
    caughtUpText: colors.semantic.emerald.darkText,
  },
  {
    bg: colors.semantic.sky.soft,
    tagBg: colors.white,
    caughtUpBg: colors.semantic.sky.border,
    caughtUpText: colors.semantic.sky.deep,
  },
  {
    bg: colors.semantic.violet.soft,
    tagBg: colors.white,
    caughtUpBg: colors.semantic.violet.halo,
    caughtUpText: colors.semantic.violet.darkText,
  },
  {
    bg: colors.semantic.yellow.bg,
    tagBg: colors.white,
    caughtUpBg: colors.semantic.yellow.border,
    caughtUpText: colors.semantic.yellow.darkText,
  },
  {
    bg: colors.semantic.orange.soft,
    tagBg: colors.white,
    caughtUpBg: colors.semantic.orange.border,
    caughtUpText: colors.semantic.orange.darkText,
  },
];

/**
 * Returns a consistent HubCardTheme based on an explicit index,
 * or by deterministically hashing an identifier (e.g. hubId).
 */
export function getHubTheme(
  identifier?: string | number | null,
  colorIndex?: string | number | null
): HubCardTheme {
  // 1. Explicit colorIndex provided
  if (
    colorIndex !== undefined &&
    colorIndex !== null &&
    !isNaN(Number(colorIndex))
  ) {
    const idx = Math.abs(Number(colorIndex)) % CARD_THEMES.length;
    return CARD_THEMES[idx];
  }

  // 2. Numeric identifier (e.g. list index)
  if (typeof identifier === "number") {
    const idx = Math.abs(identifier) % CARD_THEMES.length;
    return CARD_THEMES[idx];
  }

  // 3. String identifier (e.g. hubId hash)
  if (typeof identifier === "string" && identifier.trim().length > 0) {
    let hash = 0;
    for (let i = 0; i < identifier.length; i++) {
      hash = (hash << 5) - hash + identifier.charCodeAt(i);
      hash |= 0;
    }
    const idx = Math.abs(hash) % CARD_THEMES.length;
    return CARD_THEMES[idx];
  }

  // 4. Default to first theme
  return CARD_THEMES[0];
}
