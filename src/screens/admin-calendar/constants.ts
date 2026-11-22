import { EventCategory } from "@/services/calendar-service";
import { Feather } from "@expo/vector-icons";
import { universityPrograms } from "@/data/programs";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
export { fontFamily, titleFontFamily };

export interface FacultyDefinition {
  id: string;
  name: string;
  shortName: string;
  rawFaculty: string;
  programs: string[];
}

const facultyConfig: Record<string, { id: string; shortName: string; displayName: string }> = {
  "FACULTY OF ENGINEERING & TECHNOLOGY": {
    id: "ET",
    shortName: "Engineering & Tech",
    displayName: "Faculty of Engineering & Technology (E&T)",
  },
  "FACULTY OF DESIGN & TECHNOLOGY": {
    id: "DT",
    shortName: "Design & Tech",
    displayName: "Faculty of Design & Technology (D&T)",
  },
  "FACULTY OF BUSINESS": {
    id: "FOB",
    shortName: "Business & Management",
    displayName: "Faculty of Business (FOB)",
  },
  "FACULTY OF HUMANITIES & SOCIAL SCIENCES": {
    id: "HSS",
    shortName: "Humanities & Social Sciences",
    displayName: "Faculty of Humanities & Social Sciences (H&SS)",
  },
  "FACULTY OF FINE & PERFORMING ARTS": {
    id: "FPA",
    shortName: "Fine & Performing Arts",
    displayName: "Faculty of Fine & Performing Arts (F&PA)",
  },
};

const facultyOrder = [
  "FACULTY OF ENGINEERING & TECHNOLOGY",
  "FACULTY OF DESIGN & TECHNOLOGY",
  "FACULTY OF BUSINESS",
  "FACULTY OF HUMANITIES & SOCIAL SCIENCES",
  "FACULTY OF FINE & PERFORMING ARTS",
];

export const SMUCT_FACULTIES: FacultyDefinition[] = facultyOrder.map((facKey) => {
  const cfg = facultyConfig[facKey];
  const progs = universityPrograms
    .filter((p) => p.faculty === facKey)
    .map((p) => p.name);

  return {
    id: cfg.id,
    name: cfg.displayName,
    shortName: cfg.shortName,
    rawFaculty: facKey,
    programs: progs,
  };
});

export const SMUCT_SEMESTERS = ["Summer", "Winter", "Spring", "Fall"] as const;
export type SmuctSemester = (typeof SMUCT_SEMESTERS)[number];

export const BENTO_COLORS = {
  background: colors.adminBackground,
  cardBg: colors.white,
  deepNavy: colors.navyInk,
  navyBorder: colors.slate800,
  heroNavy: "#0b1329",
  white: colors.white,
  subtleText: colors.slate600,
  lightText: colors.slate400,
  darkText: colors.navyInk,
  border: colors.slate200,
  subtleBorder: colors.borderSubtle,
  cardRadius: 20,
  innerRadius: 14,
  pillRadius: 9999,
  emeraldBg: colors.semantic.emerald.tint,
  emeraldText: colors.semantic.emerald.darker,
  amberBg: colors.semantic.amber.tint,
  amberText: colors.semantic.amber.deep,
  roseBg: colors.semantic.rose.tint,
  roseText: colors.semantic.rose.deep,
  slateBg: colors.slate100,
  slateText: colors.slate600,
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  heroShadow: {
    shadowColor: "#0b1329",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;

export interface CategoryVisualConfig {
  label: string;
  bg: string;
  surfaceBg: string;
  text: string;
  border: string;
  icon: keyof typeof Feather.glyphMap;
}

export const CATEGORY_VISUALS: Record<EventCategory, CategoryVisualConfig> = {
  CLASS: {
    label: "Class",
    bg: colors.semantic.sky.soft,
    surfaceBg: colors.adminBackground,
    text: colors.semantic.sky.deep,
    border: colors.semantic.sky.border,
    icon: "book-open",
  },
  REGISTRATION: {
    label: "Registration",
    bg: "#ede9fe",
    surfaceBg: colors.semantic.violet.tint,
    text: colors.semantic.violet.deep,
    border: colors.semantic.violet.border,
    icon: "edit-3",
  },
  DEADLINE: {
    label: "Deadline",
    bg: colors.semantic.rose.softBorder,
    surfaceBg: colors.semantic.rose.tint,
    text: colors.semantic.rose.deep,
    border: colors.semantic.rose.border,
    icon: "alert-circle",
  },
  EXAM: {
    label: "Exam",
    bg: colors.semantic.amber.soft,
    surfaceBg: colors.semantic.amber.tint,
    text: colors.semantic.amber.deep,
    border: colors.semantic.amber.border,
    icon: "award",
  },
  HOLIDAY: {
    label: "Holiday",
    bg: colors.semantic.emerald.border,
    surfaceBg: colors.semantic.emerald.tint,
    text: colors.semantic.emerald.darker,
    border: colors.semantic.emerald.mintBorderStrong,
    icon: "sun",
  },
  MAKEUP_CLASS: {
    label: "Makeup",
    bg: "#cffafe",
    surfaceBg: "#ecfeff",
    text: "#0e7490",
    border: "#a5f3fc",
    icon: "repeat",
  },
  RESULT: {
    label: "Result",
    bg: "#ede9fe",
    surfaceBg: colors.semantic.violet.tint,
    text: colors.semantic.violet.deep,
    border: colors.semantic.violet.border,
    icon: "check-circle",
  },
  ACADEMIC: {
    label: "Academic",
    bg: colors.slate100,
    surfaceBg: colors.adminBackground,
    text: colors.slate700,
    border: colors.slate200,
    icon: "bookmark",
  },
  OTHER: {
    label: "Other",
    bg: "#f3f4f6",
    surfaceBg: "#f9fafb",
    text: "#374151",
    border: "#e5e7eb",
    icon: "tag",
  },
};

export const ALL_EVENT_CATEGORIES: EventCategory[] = [
  "CLASS",
  "REGISTRATION",
  "DEADLINE",
  "EXAM",
  "HOLIDAY",
  "MAKEUP_CLASS",
  "RESULT",
  "ACADEMIC",
  "OTHER",
];
