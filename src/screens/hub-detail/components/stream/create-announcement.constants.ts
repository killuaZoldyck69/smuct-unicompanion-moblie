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
  canvas: "#f7f9fb",
  card: "#ffffff",
  deepNavy: "#131b2e",
  border: "rgba(19, 27, 46, 0.07)",
  subtleText: "#64748b",
  mintBanner: "#d6f5e3",
  mintText: "#064e3b",
  mintSubtext: "#047857",
};

export const CAMPUS_TAGS = [
  {
    label: "General Notice",
    prefix: "[General Notice]\n",
    icon: "info" as const,
    bg: "#e0f2fe",
    border: "#bae6fd",
    text: "#0369a1",
  },
  {
    label: "Class Rescheduled",
    prefix: "[Class Rescheduled]\n",
    icon: "clock" as const,
    bg: "#fef3c7",
    border: "#fde68a",
    text: "#92400e",
  },
  {
    label: "Room / Lab Change",
    prefix: "[Room Change]\n",
    icon: "map-pin" as const,
    bg: "#f3e8ff",
    border: "#e9d5ff",
    text: "#6b21a8",
  },
  {
    label: "Urgent",
    prefix: "[URGENT]\n",
    icon: "alert-triangle" as const,
    bg: "#ffe4e6",
    border: "#fecdd3",
    text: "#be123c",
  },
  {
    label: "Exam Routine",
    prefix: "[Exam Routine]\n",
    icon: "calendar" as const,
    bg: "#dcfce7",
    border: "#bbf7d0",
    text: "#15803d",
  },
];

const ANNOUNCEMENT_HTML_TAGS = new Set([
  "b",
  "strong",
  "i",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "p",
  "div",
  "br",
]);

export function sanitizeAnnouncementHtml(value: string): string {
  return value
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (tag, name: string) => {
      const normalizedName = name.toLowerCase();
      if (!ANNOUNCEMENT_HTML_TAGS.has(normalizedName)) return "";
      return tag.startsWith("</")
        ? `</${normalizedName}>`
        : `<${normalizedName}>`;
    });
}
