import { CreateHubFormState, ScheduleBlock } from "./types";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export const BENTO_THEME = {
  canvas: colors.homeBackground,
  card: colors.white,
  navy: colors.navyDeep,
  slate: colors.slate600,
  slateMuted: colors.slate500,
  slateLight: colors.slate400,
  border: colors.navyAlpha08,
  borderSubtle: colors.navyAlpha05,
  neutralSoft: colors.slate100,
  pillRadius: 9999,
  cardRadius: 20,

  // Section 1: Course Details (Soft Blue)
  blueCardBg: colors.semantic.blue.tint,
  blueBorder: colors.semantic.blue.border,
  blueHeaderBg: colors.semantic.blue.soft,
  blueIcon: colors.semantic.blue.darker,
  blueLabel: colors.semantic.blue.deep,
  blueSub: colors.semantic.blue.accent,

  // Section 2: Cohort & Term (Soft Mint / Green)
  mintCardBg: colors.semantic.emerald.softTint,
  mintBorder: colors.semantic.emerald.mintBorder,
  mintHeaderBg: colors.semantic.emerald.soft,
  mintIcon: colors.semantic.emerald.darker,
  mintLabel: colors.semantic.emerald.darkText,
  mintSub: colors.semantic.emerald.darker,

  // Section 3: Schedule (Soft Amber / Honey)
  amberCardBg: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberHeaderBg: colors.semantic.amber.soft,
  amberIcon: colors.semantic.amber.deep,
  amberLabel: colors.semantic.amber.darkText,
  amberSub: colors.semantic.amber.deep,

  // Section 4: Instructor (Soft Purple / Violet)
  purpleCardBg: colors.semantic.violet.softTint,
  purpleBorder: colors.semantic.violet.halo,
  purpleHeaderBg: colors.semantic.violet.soft,
  purpleIcon: colors.semantic.violet.accent,
  purpleLabel: colors.semantic.violet.deepest,
  purpleSub: colors.semantic.violet.deep,

  // Danger / Alert
  roseSoft: colors.semantic.rose.tint,
  roseBorder: colors.semantic.rose.border,
  roseIcon: colors.semantic.rose.solid,

  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
} as const;

export const BENTO_FONT_FAMILY = fontFamily;
export { titleFontFamily };

export const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const INITIAL_FORM_STATE: CreateHubFormState = {
  courseName: "",
  courseCode: "",
  credit: "",
  department: "",
  batch: "",
  section: "",
  semesterNumber: "",
  termOffer: "",
  teacherId: "",
};

export const createDefaultScheduleBlock = (
  day: string = "Sunday"
): ScheduleBlock => {
  const startTime = new Date();
  startTime.setHours(10, 0, 0, 0);
  const endTime = new Date();
  endTime.setHours(11, 20, 0, 0);

  return {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    day,
    startTime,
    endTime,
    room: "",
  };
};
