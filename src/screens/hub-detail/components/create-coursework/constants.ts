import { colors } from "@/theme/colors";
import { AssessmentType } from "./types";
export { fontFamily, titleFontFamily } from "@/theme/typography";

export const BENTO = {
  canvas: colors.homeBackground,
  card: colors.white,
  navy: colors.navyDeep,
  slate: colors.slate500,
  subtleText: colors.slate400,
  border: colors.navyAlpha08,
  borderActive: colors.navyDeep,
  blueSoft: colors.semantic.blue.tint,
  blueBorder: colors.semantic.blue.border,
  blueText: colors.semantic.blue.darker,
  purpleSoft: colors.semantic.violet.softTint,
  purpleBorder: colors.semantic.violet.halo,
  purpleText: colors.semantic.violet.deep,
  amberSoft: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberText: colors.semantic.amber.deep,
  mintSoft: colors.semantic.emerald.softTint,
  mintBorder: colors.semantic.emerald.mintBorder,
  mintText: colors.semantic.emerald.darker,
  roseSoft: colors.semantic.rose.tint,
  roseBorder: colors.semantic.rose.border,
  roseText: colors.semantic.rose.solid,
};

export const ASSESSMENT_TYPES: Array<{
  id: AssessmentType;
  label: string;
  icon: "file-text" | "help-circle" | "monitor";
  activeBg: string;
  activeBorder: string;
  activeText: string;
}> = [
  {
    id: "ASSIGNMENT",
    label: "Assignment",
    icon: "file-text",
    activeBg: BENTO.blueSoft,
    activeBorder: BENTO.blueBorder,
    activeText: BENTO.blueText,
  },
  {
    id: "QUIZ",
    label: "CT / Quiz",
    icon: "help-circle",
    activeBg: BENTO.purpleSoft,
    activeBorder: BENTO.purpleBorder,
    activeText: BENTO.purpleText,
  },
  {
    id: "PRESENTATION",
    label: "Presentation",
    icon: "monitor",
    activeBg: BENTO.amberSoft,
    activeBorder: BENTO.amberBorder,
    activeText: BENTO.amberText,
  },
];

export const MARKS_PRESETS = ["5", "10", "15"];

export const DEADLINE_PRESETS = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 Days", days: 3 },
  { label: "1 Week", days: 7 },
  { label: "2 Weeks", days: 14 },
];
