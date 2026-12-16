import type { CourseHubDetails } from "@/features/hubs/types";
import { colors } from "@/theme/colors";
import type { CourseVisualTheme, CourseVisualThemeIcon } from "./course-theme-types";

export const CANONICAL_THEMES: CourseVisualTheme[] = [
  {
    category: "Computer Science",
    bg: colors.semantic.emerald.soft,
    cardBorderColor: colors.semantic.emerald.alpha22,
    accent: colors.semantic.emerald.accent,
    squircleBg: colors.semantic.emerald.solid,
    codeBadgeText: colors.semantic.emerald.darkText,
    caughtUpBg: colors.semantic.emerald.border,
    caughtUpText: colors.semantic.emerald.darkText,
    iconFamily: "MaterialCommunityIcons",
    iconName: "database",
    motif: "grid-terminal",
    colorIndex: 0,
  },
  {
    category: "Mobile & Systems",
    bg: colors.semantic.sky.soft,
    cardBorderColor: colors.semantic.sky.alpha22,
    accent: colors.semantic.sky.accent,
    squircleBg: colors.semantic.sky.accent,
    codeBadgeText: colors.semantic.sky.deep,
    caughtUpBg: colors.semantic.sky.border,
    caughtUpText: colors.semantic.sky.deep,
    iconFamily: "Feather",
    iconName: "smartphone",
    motif: "circuits-waves",
    colorIndex: 1,
  },
  {
    category: "Design & Theory",
    bg: colors.semantic.violet.soft,
    cardBorderColor: colors.semantic.violet.alpha22,
    accent: colors.semantic.violet.accent,
    squircleBg: colors.semantic.violet.solid,
    codeBadgeText: colors.semantic.violet.darkText,
    caughtUpBg: colors.semantic.violet.halo,
    caughtUpText: colors.semantic.violet.darkText,
    iconFamily: "Feather",
    iconName: "layout",
    motif: "creative-organic",
    colorIndex: 2,
  },
  {
    category: "Business & Commerce",
    bg: colors.semantic.yellow.soft,
    cardBorderColor: colors.semantic.yellow.alpha25,
    accent: colors.semantic.yellow.accent,
    squircleBg: colors.semantic.yellow.solid,
    codeBadgeText: colors.semantic.yellow.darkText,
    caughtUpBg: colors.semantic.yellow.bg,
    caughtUpText: colors.semantic.yellow.darkText,
    iconFamily: "Feather",
    iconName: "terminal",
    motif: "growth-charts",
    colorIndex: 3,
  },
  {
    category: "Humanities & Language",
    bg: colors.semantic.orange.soft,
    cardBorderColor: colors.semantic.orange.alpha22,
    accent: colors.semantic.orange.accent,
    squircleBg: colors.semantic.orange.solid,
    codeBadgeText: colors.semantic.orange.darkText,
    caughtUpBg: colors.semantic.orange.border,
    caughtUpText: colors.semantic.orange.darkText,
    iconFamily: "MaterialCommunityIcons",
    iconName: "school",
    motif: "academic-book",
    colorIndex: 4,
  },
];

/**
 * Deterministically maps any identifier to an index 0..4
 */
function hashStringToIndex(str: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % max;
}

/**
 * Procedurally resolves a rich CourseVisualTheme based on course metadata.
 * Uses the 5 campus colors (Light Green, Blue, Purple, Yellow, Orange) distributed
 * evenly across cards, while dynamically detecting subject-specific icons.
 */
export type CourseThemeInput = Partial<
  Pick<
    CourseHubDetails,
    "id" | "colorIndex" | "courseCode" | "code" | "courseName" | "name" | "title"
  >
>;

export function resolveCourseTheme(
  hub?: CourseThemeInput | null,
  indexFallback = 0,
): CourseVisualTheme {
  let paletteIndex: number;
  if (
    hub?.colorIndex !== undefined &&
    hub?.colorIndex !== null &&
    !isNaN(Number(hub.colorIndex))
  ) {
    paletteIndex = Math.abs(Number(hub.colorIndex)) % CANONICAL_THEMES.length;
  } else if (typeof indexFallback === "number" && indexFallback >= 0) {
    paletteIndex = Math.abs(indexFallback) % CANONICAL_THEMES.length;
  } else {
    const fallbackIdentifier =
      hub?.id || hub?.courseCode || hub?.courseName || "0";
    paletteIndex = hashStringToIndex(fallbackIdentifier, CANONICAL_THEMES.length);
  }

  const base = CANONICAL_THEMES[paletteIndex];

  if (!hub) {
    return base;
  }

  const code = (hub.courseCode || hub.code || "").toUpperCase().trim();
  const name = (hub.courseName || hub.name || hub.title || "").toLowerCase().trim();

  let category = base.category;
  let icon: CourseVisualThemeIcon =
    base.iconFamily === "MaterialCommunityIcons"
      ? { iconFamily: "MaterialCommunityIcons", iconName: base.iconName }
      : { iconFamily: "Feather", iconName: base.iconName };
  let motif = base.motif;

  if (
    name.includes("data structure") ||
    name.includes("algorithm") ||
    name.includes("database") ||
    name.includes("sql") ||
    name.includes("nosql")
  ) {
    category = "Computer Science";
    icon = { iconFamily: "MaterialCommunityIcons", iconName: "database" };
    motif = "grid-terminal";
  } else if (
    name.includes("mobile") ||
    name.includes("android") ||
    name.includes("ios") ||
    name.includes("react native") ||
    name.includes("flutter") ||
    code.includes("4114")
  ) {
    category = "Mobile Engineering";
    icon = { iconFamily: "Feather", iconName: "smartphone" };
    motif = "circuits-waves";
  } else if (
    name.includes("javafx") ||
    name.includes("ui") ||
    name.includes("ux") ||
    name.includes("interface") ||
    name.includes("design")
  ) {
    category = "Software & UI";
    icon = { iconFamily: "Feather", iconName: "layout" };
    motif = "creative-organic";
  } else if (
    name.includes("python") ||
    name.includes("terminal") ||
    name.includes("script")
  ) {
    category = "Programming";
    icon = { iconFamily: "Feather", iconName: "terminal" };
    motif = "grid-terminal";
  } else if (
    name.includes("thesis") ||
    name.includes("research") ||
    name.includes("project") ||
    name.includes("capstone") ||
    name.includes("dissertation")
  ) {
    category = "Academic Research";
    icon = { iconFamily: "MaterialCommunityIcons", iconName: "school" };
    motif = "academic-book";
  } else if (
    name.includes("network") ||
    name.includes("security") ||
    name.includes("cloud") ||
    name.includes("telecom") ||
    name.includes("system") ||
    name.includes("operating system")
  ) {
    category = "Systems & Networks";
    icon = { iconFamily: "Feather", iconName: "cpu" };
    motif = "circuits-waves";
  } else if (
    name.includes("math") ||
    name.includes("calculus") ||
    name.includes("discrete") ||
    name.includes("linear") ||
    name.includes("stat")
  ) {
    category = "Mathematics";
    icon = { iconFamily: "Feather", iconName: "hash" };
    motif = "circles-formula";
  } else if (
    name.includes("java") ||
    name.includes("c++") ||
    name.includes("compiler") ||
    name.includes("programming") ||
    name.includes("software") ||
    code.startsWith("CSE")
  ) {
    category = "Computer Science";
    icon = { iconFamily: "Feather", iconName: "code" };
    motif = "grid-terminal";
  } else if (
    name.includes("business") ||
    name.includes("account") ||
    name.includes("finance") ||
    name.includes("market") ||
    name.includes("manage") ||
    code.startsWith("BBA")
  ) {
    category = "Business & Commerce";
    icon = { iconFamily: "Feather", iconName: "trending-up" };
    motif = "growth-charts";
  } else if (
    name.includes("english") ||
    name.includes("communication") ||
    name.includes("literature") ||
    name.includes("law") ||
    code.startsWith("ENG")
  ) {
    category = "Humanities & Language";
    icon = { iconFamily: "Feather", iconName: "book-open" };
    motif = "academic-book";
  }

  if (icon.iconFamily === "MaterialCommunityIcons") {
    return {
      ...base,
      category,
      motif,
      iconFamily: "MaterialCommunityIcons",
      iconName: icon.iconName,
    };
  }

  return {
    ...base,
    category,
    motif,
    iconFamily: "Feather",
    iconName: icon.iconName,
  };
}
