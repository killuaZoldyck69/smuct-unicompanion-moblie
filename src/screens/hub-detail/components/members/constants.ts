import { Feather } from "@expo/vector-icons";
import { CourseHubMember, HubRole } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { parseOrdinalParts } from "@/utils/academic-ordinal";
import { fontFamily } from "@/theme/typography";
export { fontFamily };

export const BENTO = {
  canvas: colors.homeBackground,
  card: colors.white,
  navy: colors.navyInk,
  slate: colors.slate500,
  slateLight: colors.slate400,
  border: colors.inkAlpha08,
  blueSoft: colors.semantic.blue.tint,
  blueBorder: colors.semantic.blue.soft,
  blueText: colors.semantic.blue.darker,
  mintSoft: colors.semantic.emerald.softTint,
  mintBorder: colors.semantic.emerald.mintBorder,
  mintText: colors.semantic.emerald.darker,
  roseSoft: colors.semantic.rose.tint,
  roseBorder: colors.semantic.rose.border,
  roseText: colors.semantic.rose.solid,
  amberSoft: colors.semantic.amber.tint,
  amberText: colors.semantic.amber.deep,
};

export const ROLE_CONFIG: Record<
  HubRole,
  {
    title: string;
    badgeLabel: string;
    icon: keyof typeof Feather.glyphMap;
    color: string;
    bg: string;
  }
> = {
  STUDENT: {
    title: "Student",
    badgeLabel: "Student",
    icon: "user",
    color: BENTO.blueText,
    bg: BENTO.blueSoft,
  },
  CR: {
    title: "CR",
    badgeLabel: "CR",
    icon: "star",
    color: BENTO.amberText,
    bg: BENTO.amberSoft,
  },
  TEACHER: {
    title: "Course Instructor",
    badgeLabel: "Instructor",
    icon: "award",
    color: BENTO.navy,
    bg: colors.slate100,
  },
};

export function formatSemester(sem?: number | string | null): string {
  if (!sem) return "";
  const { numberPart, suffix } = parseOrdinalParts(sem);
  if (!numberPart) return "";
  return suffix ? `${numberPart}${suffix} Semester` : `${numberPart} Semester`;
}

export function getMemberSubtext(member: CourseHubMember): string {
  if (member.role === "TEACHER") {
    return member.user?.email || "Faculty";
  }
  return (
    member.user?.studentProfile?.studentId ||
    member.user?.email ||
    ""
  );
}
