import type { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

export const NOTIFICATIONS_TABLET_MAX_WIDTH = 760;

export const NOTIFICATION_FLATLIST_WINDOWING = {
  initialNumToRender: 10,
  maxToRenderPerBatch: 8,
  windowSize: 5,
} as const;

export const NOTIFICATION_THEME = {
  screenBg: colors.homeBackground,
  cardBg: colors.white,
  cardBorder: colors.slate200,
  unreadCardBg: colors.semantic.indigo.softSurface,
  unreadCardBorder: colors.semantic.indigo.border,
  title: colors.navyDeep,
  subtitle: colors.slate500,
  body: colors.slate600,
  timestamp: colors.slate500,
  iconMuted: colors.slate500,
  iconWrapBg: colors.slate100,
  chevron: colors.slate500,
  accent: colors.semantic.indigo.solid,
  accentDeep: colors.semantic.indigo.deep,
  accentTint: colors.semantic.indigo.tint,
  ripple: colors.navyAlpha08,
  amberTint: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberText: colors.semantic.amber.darkText,
  offlineBg: colors.slate100,
  offlineBorder: colors.slate200,
  offlineText: colors.slate700,
  skeletonStrong: colors.slate200,
  skeletonSoft: colors.slate100,
  emptyIconBg: colors.slate200,
} as const;

export const TYPE_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  NOTICE: "file-text",
  NOTICE_UPDATED: "file-text",
  NOTICE_REMOVED: "file-text",
  HUB_ANNOUNCEMENT: "users",
  CLASS_NOTICE: "clock",
  CLASS_REMINDER: "clock",
  EXAM_REMINDER: "award",
  EXAM_SCHEDULE_UPDATE: "calendar",
  ASSESSMENT: "book-open",
  GRADE: "award",
  MATERIAL: "book-open",
  REVIEW_OPEN: "star",
  BOOKING_STATUS: "calendar",
  COMPLAINT_STATUS: "message-square",
  CAMPUS_EVENT: "calendar",
  CAMPUS_EVENT_UPDATED: "calendar",
  CAMPUS_EVENT_CANCELLED: "calendar",
  CAMPUS_EVENT_REMINDER: "calendar",
  FORUM_REPLY: "message-circle",
  BLOOD_REQUEST: "droplet",
  BLOOD_RESPONSE: "droplet",
  LOST_FOUND_CLAIM: "package",
  LOST_FOUND_HANDOVER: "package",
  MARKETPLACE_COMMENT: "shopping-bag",
  MEME_REACTION_MILESTONE: "smile",
};
