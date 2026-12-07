import { Linking, Platform, Share } from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { SMUCT_PROGRAM_DEPARTMENTS } from "@/data/programs";
import {
  formatAlumniShareText,
  isSafeAlumniExternalUrl,
} from "@/features/alumni/alumni-logic";
import { colors } from "@/theme/colors";
import { DeptTheme, AlumniItem } from "./types";

const DEPT_PALETTES = {
  blue: {
    bg: colors.semantic.blue.soft,
    border: colors.semantic.blue.border,
    text: colors.semantic.blue.accent,
  },
  sky: {
    bg: colors.semantic.sky.soft,
    border: colors.semantic.sky.border,
    text: colors.semantic.sky.accent,
  },
  rose: {
    bg: colors.semantic.rose.soft,
    border: colors.semantic.rose.border,
    text: colors.semantic.rose.solid,
  },
  amber: {
    bg: colors.semantic.amber.soft,
    border: colors.semantic.amber.border,
    text: colors.semantic.amber.deep,
  },
  violet: {
    bg: colors.semantic.violet.soft,
    border: colors.semantic.violet.border,
    text: colors.semantic.violet.accent,
  },
  indigo: {
    bg: colors.semantic.indigo.tint,
    border: colors.semantic.indigo.border,
    text: colors.semantic.indigo.deep,
  },
  teal: {
    bg: colors.semantic.teal.soft,
    border: colors.semantic.teal.border,
    text: colors.semantic.teal.deep,
  },
  emerald: {
    bg: colors.semantic.emerald.soft,
    border: colors.semantic.emerald.mintBorder,
    text: colors.semantic.emerald.accent,
  },
  neutral: {
    bg: colors.slate100,
    border: colors.slate200,
    text: colors.slate600,
  },
} as const;

const CODE_TO_PALETTE: Record<string, keyof typeof DEPT_PALETTES> = {
  CSE: "blue",
  CSIT: "sky",
  FDT: "rose",
  AMMT: "amber",
  IA: "violet",
  GDM: "indigo",
  ARCH: "teal",
  BBA: "emerald",
  ENG: "violet",
  LAW: "teal",
  SOC: "amber",
  BAN: "rose",
  "G&P": "indigo",
};

function normalizeAmpersand(value: string): string {
  return value.trim().toLowerCase().replace(/\s*&\s*/g, " and ");
}

export const getDeptTheme = (dept?: string | null): DeptTheme => {
  const raw = dept?.trim() ?? "";
  if (!raw) {
    return { ...DEPT_PALETTES.neutral, badge: "Alumni" };
  }

  const normalized = normalizeAmpersand(raw);
  const catalogMatch = SMUCT_PROGRAM_DEPARTMENTS.find(
    (entry) =>
      entry.code.toLowerCase() === raw.toLowerCase() ||
      normalizeAmpersand(entry.name) === normalized,
  );

  if (catalogMatch) {
    const paletteKey = CODE_TO_PALETTE[catalogMatch.code.toUpperCase()] ?? "blue";
    return { ...DEPT_PALETTES[paletteKey], badge: catalogMatch.code };
  }

  if (normalized.includes("cse") || normalized.includes("computer")) {
    return { ...DEPT_PALETTES.blue, badge: "CSE" };
  }
  if (normalized.includes("bba") || normalized.includes("business")) {
    return { ...DEPT_PALETTES.emerald, badge: "BBA" };
  }
  if (normalized.includes("fashion") || normalized.includes("apparel")) {
    return { ...DEPT_PALETTES.rose, badge: "FDT" };
  }
  if (normalized.includes("law")) {
    return { ...DEPT_PALETTES.teal, badge: "LAW" };
  }

  const compactBadge = raw.length <= 8 ? raw : `${raw.slice(0, 7)}…`;
  return { ...DEPT_PALETTES.neutral, badge: compactBadge };
};

export const getInitials = (name?: string | null): string => {
  if (!name) return "AL";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const openSafeLink = async (url?: string | null): Promise<void> => {
  const { safe, normalizedUrl } = isSafeAlumniExternalUrl(url);
  if (!safe || !normalizedUrl) {
    Toast.show({
      type: "error",
      text1: "Invalid Link",
      text2: "Blocked unsafe or malformed link.",
    });
    return;
  }

  try {
    await Linking.openURL(normalizedUrl);
  } catch {
    Toast.show({
      type: "error",
      text1: "Cannot Open Link",
      text2: "No supported app available to open this link.",
    });
  }
};

export const copyToClipboard = async (
  text: string,
  label = "Item",
): Promise<void> => {
  if (!text) return;
  try {
    await Clipboard.setStringAsync(text);
    Toast.show({
      type: "success",
      text1: `${label} Copied`,
      text2: `${label} copied to clipboard!`,
    });
  } catch {
    Toast.show({
      type: "error",
      text1: "Copy Failed",
      text2: "Please copy manually.",
    });
  }
};

export const shareAlumniProfile = async (alumni: AlumniItem): Promise<void> => {
  const message = formatAlumniShareText({
    name: alumni.name,
    department: alumni.department,
    currentPosition: alumni.currentPosition,
    currentCompany: alumni.currentCompany,
    linkedInUrl: alumni.linkedInUrl,
  });

  try {
    if (Platform.OS === "web") {
      await Clipboard.setStringAsync(message);
      Toast.show({
        type: "success",
        text1: "Profile Copied",
        text2: "Alumni profile details copied to clipboard!",
      });
    } else {
      await Share.share({
        title: `${alumni.name} - SMUCT Alumni`,
        message,
      });
    }
  } catch {
    // User cancelled or dismissed
  }
};
