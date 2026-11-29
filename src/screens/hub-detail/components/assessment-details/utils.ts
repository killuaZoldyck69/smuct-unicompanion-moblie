import { Linking } from "react-native";
import Toast from "react-native-toast-message";
import { colors } from "@/theme/colors";
import { AssessmentTypeConfig } from "./types";
import { normalizeSafeClassworkUrl } from "../classwork/classwork-logic";

export type SafeDateInput = Date | string | number | null | undefined;

export const parseDateSafe = (dateInput?: SafeDateInput): Date | null => {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput;
  }
  if (typeof dateInput === "number") {
    const d = new Date(dateInput);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    if (!trimmed) return null;

    // Direct ISO or standard parse
    let d = new Date(trimmed);
    if (!isNaN(d.getTime())) return d;

    // Handle space instead of T in SQL format (e.g. "2026-09-25 23:59:00")
    if (trimmed.includes(" ")) {
      d = new Date(trimmed.replace(" ", "T"));
      if (!isNaN(d.getTime())) return d;
    }

    // Handle "YYYY-MM-DD"
    const parts = trimmed.split(/[-T :]/);
    if (parts.length >= 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const hour = parts.length > 3 ? parseInt(parts[3], 10) : 23;
      const min = parts.length > 4 ? parseInt(parts[4], 10) : 59;
      d = new Date(year, month, day, hour, min);
      if (!isNaN(d.getTime())) return d;
    }
  }
  return null;
};

export const formatDueDate = (dateString?: SafeDateInput): string => {
  const d = parseDateSafe(dateString);
  if (!d) return "No deadline";
  try {
    const day = d.getDate();
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    let hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${day} ${month} ${year}, ${hours}:${minutes} ${ampm}`;
  } catch {
    return "No deadline";
  }
};

export { formatFileSize } from "@/utils/file-format";

const ICONS = {
  assignment: require("../../../../assets/icons/assignment.png"),
  quiz: require("../../../../assets/icons/quiz.png"),
  presentation: require("../../../../assets/icons/presentation.png"),
} as const;

export const getAssessmentTypeConfig = (type?: string): AssessmentTypeConfig => {
  const t = (type || "ASSIGNMENT").toUpperCase();
  if (t.includes("QUIZ") || t.includes("CT")) {
    return {
      label: "CT / Quiz",
      icon: "clipboard",
      assetIcon: ICONS.quiz,
      badgeBg: colors.semantic.blue.tint,
      badgeText: colors.semantic.blue.accent,
      iconBg: colors.semantic.blue.tint,
      iconColor: colors.semantic.blue.accent,
      iconBorder: colors.semantic.blue.soft,
    };
  }
  if (t.includes("PRESENTATION")) {
    return {
      label: "Presentation",
      icon: "monitor",
      assetIcon: ICONS.presentation,
      badgeBg: colors.semantic.emerald.tint,
      badgeText: colors.semantic.emerald.accent,
      iconBg: colors.semantic.emerald.tint,
      iconColor: colors.semantic.emerald.accent,
      iconBorder: colors.semantic.emerald.mintBorderStrong,
    };
  }
  if (t.includes("EXAM") || t.includes("MID") || t.includes("FINAL")) {
    return {
      label: "Exam",
      icon: "award",
      badgeBg: colors.semantic.violet.softTint,
      badgeText: colors.semantic.violet.deep,
      iconBg: colors.semantic.violet.softTint,
      iconColor: colors.semantic.violet.deep,
      iconBorder: colors.semantic.violet.halo,
    };
  }
  // Default: Assignment
  return {
    label: "Assignment",
    icon: "file-text",
    assetIcon: ICONS.assignment,
    badgeBg: colors.semantic.rose.softSurface,
    badgeText: colors.semantic.rose.fuchsia,
    iconBg: colors.semantic.rose.softSurface,
    iconColor: colors.semantic.rose.fuchsia,
    iconBorder: colors.semantic.rose.soft,
  };
};

export const isValidHttpUrl = (str: string): boolean => {
  return Boolean(normalizeSafeClassworkUrl(str));
};

export const openSafeUrl = async (url?: string): Promise<void> => {
  const safeUrl = normalizeSafeClassworkUrl(url);

  if (!safeUrl) {
    Toast.show({
      type: "error",
      text1: "Invalid URL",
      text2: "The provided link is not a valid web URL.",
    });
    return;
  }

  try {
    const supported = await Linking.canOpenURL(safeUrl);
    if (supported) {
      await Linking.openURL(safeUrl);
    } else {
      Toast.show({
        type: "error",
        text1: "Unable to Open Link",
        text2: "No supported application found to open this URL.",
      });
    }
  } catch {
    Toast.show({
      type: "error",
      text1: "Error Opening Link",
      text2: "Could not open link in browser.",
    });
  }
};

export const ALLOWED_FILE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "zip",
  "rar",
  "jpg",
  "jpeg",
  "png",
];

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const MAX_FILE_COUNT = 10;
