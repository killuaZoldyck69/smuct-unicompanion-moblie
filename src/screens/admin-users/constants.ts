import { colors } from "@/theme/colors";
import { DEPARTMENT_SHORT_NAMES } from "@/data/programs";
export { fontFamily, titleFontFamily } from "@/theme/typography";

export const ADMIN_USERS_MAX_SEARCH_LENGTH = 100;
export const ADMIN_USERS_MAX_NAME_LENGTH = 100;
export const ADMIN_USERS_MAX_PHONE_LENGTH = 25;
export const ADMIN_USERS_MAX_STUDENT_ID_LENGTH = 20;
export const ADMIN_USERS_MAX_BATCH_LENGTH = 20;
export const ADMIN_USERS_MAX_SECTION_LENGTH = 10;
export const ADMIN_USERS_MAX_TERM_LENGTH = 50;
export const ADMIN_USERS_MAX_SKILL_LENGTH = 60;
export const ADMIN_USERS_MAX_OFFICE_ROOM_LENGTH = 20;
export const ADMIN_USERS_MAX_EXPERTISE_LENGTH = 100;
export const ADMIN_USERS_MAX_DEGREE_LENGTH = 100;
export const ADMIN_USERS_MAX_INSTITUTION_LENGTH = 200;
export const ADMIN_USERS_MAX_URL_LENGTH = 300;
export const ADMIN_USERS_MAX_SKILLS = 50;
export const ADMIN_USERS_MAX_EXPERTISE_FIELDS = 50;
export const ADMIN_USERS_MAX_CONSULTATION_SLOTS = 50;
export const ADMIN_USERS_MAX_QUALIFICATIONS = 20;

export const THEME = {
  bg: colors.adminBackground,
  cardBg: colors.white,
  cardBorder: colors.slate100,
  textPrimary: colors.navyInk,
  textSecondary: colors.slate500,
  textMuted: colors.slate500,
  inputBg: colors.white,
  inputBorder: colors.slate200,
  studentPrimary: colors.semantic.emerald.darker,
  teacherPrimary: colors.semantic.indigo.deep,
  crBadgeBg: colors.auth.cornerYellow,
  crBadgeText: colors.semantic.yellow.darkText,
};

// Pastel container palettes for avatars (alternating soft cards)
export const AVATAR_PASTELS = [
  { bg: "#E6F9F2", border: "#C1F0DF" }, // Mint / Emerald
  { bg: colors.semantic.blue.tint, border: colors.semantic.blue.soft }, // Soft Sky Blue
  { bg: colors.semantic.violet.tint, border: colors.auth.cornerPurple }, // Soft Lavender
  { bg: colors.semantic.amber.tint, border: colors.semantic.amber.soft }, // Soft Butter Yellow / Peach
  { bg: colors.semantic.rose.tint, border: colors.semantic.rose.softBorder }, // Soft Rose
];

export const DEPARTMENT_CHIPS: readonly string[] = [
  "All",
  ...Array.from(new Set(Object.values(DEPARTMENT_SHORT_NAMES))),
];

export const DESIGNATION_OPTIONS = [
  "Lecturer",
  "Senior Lecturer",
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "Adjunct Faculty",
] as const;

export interface TeacherAdminRoleOption {
  label: string;
  value: string | null;
  description?: string;
}

export const TEACHER_ADMIN_ROLE_OPTIONS: TeacherAdminRoleOption[] = [
  {
    label: "Head of Department (HOD)",
    value: "HOD",
    description: "Departmental academic & administrative lead",
  },
  {
    label: "Program Coordinator",
    value: "Coordinator",
    description: "Curriculum, batch & academic routine coordinator",
  },
  {
    label: "Dean",
    value: "Dean",
    description: "Faculty dean & executive academic head",
  },
  {
    label: "Assistant Dean",
    value: "Assistant Dean",
    description: "Deputy faculty dean",
  },
  {
    label: "None (Remove Leadership Role)",
    value: null,
    description: "Regular faculty member without administrative role",
  },
];

export const BLOOD_GROUP_OPTIONS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const BLOOD_GROUP_UI_TO_API: Record<string, string> = {
  "A+": "A_POSITIVE",
  "A-": "A_NEGATIVE",
  "B+": "B_POSITIVE",
  "B-": "B_NEGATIVE",
  "AB+": "AB_POSITIVE",
  "AB-": "AB_NEGATIVE",
  "O+": "O_POSITIVE",
  "O-": "O_NEGATIVE",
};

export const BLOOD_GROUP_API_TO_UI: Record<string, string> = {
  A_POSITIVE: "A+",
  A_NEGATIVE: "A-",
  B_POSITIVE: "B+",
  B_NEGATIVE: "B-",
  AB_POSITIVE: "AB+",
  AB_NEGATIVE: "AB-",
  O_POSITIVE: "O+",
  O_NEGATIVE: "O-",
};

export const DAY_OFF_OPTIONS = [
  "Friday",
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
] as const;

