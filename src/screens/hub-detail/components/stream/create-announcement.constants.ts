import { colors } from "@/theme/colors";

export { sanitizeAnnouncementHtml } from "./stream-logic";

export interface StagedAnnouncementAttachment {
  id: string;
  name: string;
  url?: string;
  localUri?: string;
  size?: number;
  type?: string;
  mimeType?: string;
  driveFileId?: string;
}

export const BENTO_THEME = {
  canvas: colors.homeBackground,
  card: colors.white,
  deepNavy: colors.navyDeep,
  border: colors.navyAlpha08,
  subtleText: colors.slate500,
  mintBanner: colors.semantic.emerald.soft,
  mintText: colors.semantic.emerald.darkText,
  mintSubtext: colors.semantic.emerald.darker,
};

export const CAMPUS_TAGS = [
  {
    label: "General Notice",
    prefix: "[General Notice]\n",
    icon: "info" as const,
    bg: colors.semantic.sky.soft,
    border: colors.semantic.sky.border,
    text: colors.semantic.sky.deep,
  },
  {
    label: "Class Rescheduled",
    prefix: "[Class Rescheduled]\n",
    icon: "clock" as const,
    bg: colors.semantic.amber.soft,
    border: colors.semantic.amber.border,
    text: colors.semantic.amber.darkText,
  },
  {
    label: "Room / Lab Change",
    prefix: "[Room Change]\n",
    icon: "map-pin" as const,
    bg: colors.semantic.violet.soft,
    border: colors.semantic.violet.halo,
    text: colors.semantic.violet.deepest,
  },
  {
    label: "Urgent",
    prefix: "[URGENT]\n",
    icon: "alert-triangle" as const,
    bg: colors.semantic.rose.softBorder,
    border: colors.semantic.rose.border,
    text: colors.semantic.rose.deep,
  },
  {
    label: "Exam Routine",
    prefix: "[Exam Routine]\n",
    icon: "calendar" as const,
    bg: colors.semantic.emerald.soft,
    border: colors.semantic.emerald.mintBorder,
    text: colors.semantic.emerald.darkText,
  },
];
