import { Alert, Linking } from "react-native";
import type { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  normalizeSafeMeetUrl,
  type ClassNoticeSummary,
  type ClassNoticeType,
} from "./schedule-logic";

type FeatherName = keyof typeof Feather.glyphMap;

export interface NoticeStyleSpec {
  icon: FeatherName;
  accentColor: string;
  inkColor: string;
  bgColor: string;
  borderColor: string;
}

const NOTICE_STYLES: Record<ClassNoticeType, NoticeStyleSpec> = {
  CANCELLED: {
    icon: "slash",
    accentColor: colors.semantic.red.solid,
    inkColor: colors.semantic.red.deep,
    bgColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  ROOM_CHANGE: {
    icon: "map-pin",
    accentColor: colors.semantic.amber.solid,
    inkColor: colors.semantic.amber.deep,
    bgColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  ONLINE_CLASS: {
    icon: "video",
    accentColor: colors.semantic.sky.accent,
    inkColor: colors.semantic.sky.deep,
    bgColor: colors.semantic.sky.tint,
    borderColor: colors.semantic.sky.border,
  },
  TIME_CHANGE: {
    icon: "clock",
    accentColor: colors.semantic.violet.accent,
    inkColor: colors.semantic.violet.deep,
    bgColor: colors.semantic.violet.tint,
    borderColor: colors.semantic.violet.border,
  },
  URGENT_NOTICE: {
    icon: "alert-circle",
    accentColor: colors.slate700,
    inkColor: colors.slate700,
    bgColor: colors.slate50,
    borderColor: colors.slate200,
  },
};

export function getNoticePresentation(
  notice: Pick<ClassNoticeSummary, "type" | "message" | "newRoom" | "newTime">,
  ctx: { isToday: boolean; day: string; formattedRoom: string; compact?: boolean },
): NoticeStyleSpec & { title: string; summary: string } {
  const spec = NOTICE_STYLES[notice.type];

  switch (notice.type) {
    case "CANCELLED":
      return {
        ...spec,
        title: ctx.isToday
          ? "Class Cancelled Today"
          : `Class Cancelled (${ctx.day})`,
        summary: "Notice: Class is cancelled.",
      };
    case "ROOM_CHANGE":
      return {
        ...spec,
        title: ctx.compact
          ? `Room: ${notice.newRoom || "Changed"}`
          : `Room Changed: ${notice.newRoom || "New Room"}`,
        summary: `Notice: Room changed to ${ctx.formattedRoom}.`,
      };
    case "ONLINE_CLASS":
      return {
        ...spec,
        title: ctx.compact
          ? "Held Online Today"
          : ctx.isToday
            ? "Class Held Online Today"
            : `Class Held Online (${ctx.day})`,
        summary: "Notice: Class held online.",
      };
    case "TIME_CHANGE":
      return {
        ...spec,
        title: `Rescheduled: ${notice.newTime || "Time Updated"}`,
        summary: notice.newTime
          ? `Notice: Rescheduled to ${notice.newTime}.`
          : "Notice: Class time rescheduled.",
      };
    case "URGENT_NOTICE":
      return {
        ...spec,
        title: ctx.compact ? notice.message || "Class Notice" : "Class Notice",
        summary: `Notice: ${notice.message || "Class notice"}.`,
      };
  }
}

export function resolveCardAccentColor(params: {
  noticeType?: ClassNoticeType;
  isLive: boolean;
  isNext: boolean;
  fallbackAccent: string;
}): string {
  if (params.noticeType && params.noticeType !== "URGENT_NOTICE") {
    return NOTICE_STYLES[params.noticeType].accentColor;
  }
  if (params.isLive) return colors.semantic.red.solid;
  if (params.isNext) return colors.semantic.sky.accent;
  return params.fallbackAccent;
}

export function formatSectionLabel(section?: string | null): string | null {
  const trimmed = section?.trim().toUpperCase();
  if (!trimmed) return null;
  return trimmed.startsWith("SEC") ? trimmed : `SEC ${trimmed}`;
}

export function openSafeMeetUrl(rawUrl?: string | null): void {
  const safeUrl = normalizeSafeMeetUrl(rawUrl);
  if (!safeUrl) {
    Alert.alert(
      "Invalid link",
      "Only valid HTTP and HTTPS class links are supported.",
    );
    return;
  }
  Linking.openURL(safeUrl).catch(() => {
    Alert.alert("Unable to open link", safeUrl);
  });
}
