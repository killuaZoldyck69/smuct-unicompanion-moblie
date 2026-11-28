import type { ComponentProps } from "react";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MaterialItem } from "./types";
import { formatFileSize } from "@/utils/file-format";

export { formatFileSize };

export type MaterialFileType =
  | "ppt"
  | "pdf"
  | "docs"
  | "code"
  | "link"
  | "excel"
  | "image"
  | "archive"
  | "generic";

interface BaseFileTypeTheme {
  type: MaterialFileType;
  label: string;
  badgeBg: string;
  badgeBorder: string;
  iconColor: string;
}

export type FileTypeTheme =
  | (BaseFileTypeTheme & {
      iconFamily: "MaterialCommunityIcons";
      iconName: ComponentProps<typeof MaterialCommunityIcons>["name"];
    })
  | (BaseFileTypeTheme & {
      iconFamily: "Feather";
      iconName: ComponentProps<typeof Feather>["name"];
    });

export const FILE_THEMES: Record<MaterialFileType, FileTypeTheme> = {
  ppt: {
    type: "ppt",
    label: "PPTX",
    badgeBg: colors.semantic.orange.tint,
    badgeBorder: colors.semantic.orange.soft,
    iconColor: colors.semantic.orange.accent,
    iconName: "file-powerpoint-box",
    iconFamily: "MaterialCommunityIcons",
  },
  pdf: {
    type: "pdf",
    label: "PDF",
    badgeBg: colors.semantic.red.tint,
    badgeBorder: colors.semantic.red.border,
    iconColor: colors.semantic.red.accent,
    iconName: "file-pdf-box",
    iconFamily: "MaterialCommunityIcons",
  },
  docs: {
    type: "docs",
    label: "DOCX",
    badgeBg: colors.semantic.blue.tint,
    badgeBorder: colors.semantic.blue.border,
    iconColor: colors.semantic.blue.accent,
    iconName: "file-word-box",
    iconFamily: "MaterialCommunityIcons",
  },
  code: {
    type: "code",
    label: "CODE",
    badgeBg: colors.semantic.violet.softTint,
    badgeBorder: colors.semantic.violet.border,
    iconColor: colors.semantic.violet.accent,
    iconName: "file-code-outline",
    iconFamily: "MaterialCommunityIcons",
  },
  link: {
    type: "link",
    label: "LINK",
    badgeBg: colors.semantic.sky.tint,
    badgeBorder: colors.semantic.sky.border,
    iconColor: colors.semantic.sky.accent,
    iconName: "link-variant",
    iconFamily: "MaterialCommunityIcons",
  },
  excel: {
    type: "excel",
    label: "XLSX",
    badgeBg: colors.semantic.emerald.softTint,
    badgeBorder: colors.semantic.emerald.mintBorder,
    iconColor: colors.semantic.emerald.accent,
    iconName: "file-excel-box",
    iconFamily: "MaterialCommunityIcons",
  },
  image: {
    type: "image",
    label: "IMAGE",
    badgeBg: colors.semantic.teal.tint,
    badgeBorder: colors.semantic.teal.alpha18,
    iconColor: colors.semantic.teal.solid,
    iconName: "file-image-outline",
    iconFamily: "MaterialCommunityIcons",
  },
  archive: {
    type: "archive",
    label: "ZIP",
    badgeBg: colors.semantic.amber.tint,
    badgeBorder: colors.semantic.amber.border,
    iconColor: colors.semantic.amber.accent,
    iconName: "folder-zip-outline",
    iconFamily: "MaterialCommunityIcons",
  },
  generic: {
    type: "generic",
    label: "FILE",
    badgeBg: colors.slate50,
    badgeBorder: colors.slate200,
    iconColor: colors.slate600,
    iconName: "file-document-outline",
    iconFamily: "MaterialCommunityIcons",
  },
};

export const getFileTheme = (type?: string, name?: string): FileTypeTheme => {
  const ext = (name?.split(".").pop() || "").toLowerCase();
  const lowerType = (type || "").toLowerCase();

  // PPT / Slides
  if (
    ["ppt", "pptx", "pps", "ppsx", "odp", "key"].includes(ext) ||
    lowerType.includes("powerpoint") ||
    lowerType.includes("presentation")
  ) {
    return FILE_THEMES.ppt;
  }

  // PDF
  if (ext === "pdf" || lowerType.includes("pdf")) {
    return FILE_THEMES.pdf;
  }

  // Word / Docs
  if (
    ["doc", "docx", "odt", "rtf", "txt", "pages"].includes(ext) ||
    lowerType.includes("word") ||
    lowerType.includes("document") ||
    lowerType.includes("text/plain")
  ) {
    return FILE_THEMES.docs;
  }

  // Code
  if (
    [
      "js",
      "jsx",
      "ts",
      "tsx",
      "py",
      "java",
      "c",
      "cpp",
      "h",
      "cs",
      "html",
      "css",
      "scss",
      "php",
      "go",
      "rs",
      "swift",
      "kt",
      "sql",
      "json",
      "sh",
      "bash",
      "xml",
      "yaml",
      "yml",
      "dart",
    ].includes(ext) ||
    lowerType.includes("javascript") ||
    lowerType.includes("typescript") ||
    lowerType.includes("python") ||
    lowerType.includes("json")
  ) {
    return FILE_THEMES.code;
  }

  // Excel / Spreadsheet
  if (
    ["xls", "xlsx", "csv", "ods", "numbers"].includes(ext) ||
    lowerType.includes("excel") ||
    lowerType.includes("spreadsheet") ||
    lowerType.includes("csv")
  ) {
    return FILE_THEMES.excel;
  }

  // Images
  if (
    ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "heic"].includes(ext) ||
    lowerType.includes("image")
  ) {
    return FILE_THEMES.image;
  }

  // Archives
  if (
    ["zip", "rar", "7z", "tar", "gz", "bz2"].includes(ext) ||
    lowerType.includes("zip") ||
    lowerType.includes("compressed") ||
    lowerType.includes("tar")
  ) {
    return FILE_THEMES.archive;
  }

  return FILE_THEMES.generic;
};

export const getMaterialTheme = (item: MaterialItem): FileTypeTheme => {
  const attachments = Array.isArray(item.attachments) ? item.attachments : [];
  if (attachments.length > 0) {
    return getFileTheme(attachments[0].type, attachments[0].name);
  }

  const links = Array.isArray(item.links) ? item.links : [];
  if (links.length > 0 || (item.driveUrl && item.driveUrl !== "https://drive.google.com")) {
    return FILE_THEMES.link;
  }

  return getFileTheme(item.category || undefined, item.title);
};

export const getMaterialSubtitle = (item: MaterialItem): string => {
  const theme = getMaterialTheme(item);
  const attachments = Array.isArray(item.attachments) ? item.attachments : [];
  const links = Array.isArray(item.links) ? item.links : [];

  if (attachments.length > 0) {
    if (attachments.length === 1) {
      const sizeStr = formatFileSize(attachments[0].size);
      return sizeStr ? `${theme.label} • ${sizeStr}` : theme.label;
    }
    const totalBytes = attachments.reduce((acc, a) => acc + (a.size || 0), 0);
    const sizeStr = formatFileSize(totalBytes);
    return `${theme.label} • ${attachments.length} files${sizeStr ? ` • ${sizeStr}` : ""}`;
  }

  if (links.length > 0) {
    if (links.length === 1) {
      const url = links[0].url.toLowerCase();
      if (url.includes("drive.google.com")) return "Google Drive";
      if (url.includes("github.com")) return "GitHub Repository";
      return "Web Resource";
    }
    return `${links.length} links`;
  }

  if (item.driveUrl && item.driveUrl !== "https://drive.google.com") {
    const url = item.driveUrl.toLowerCase();
    if (url.includes("drive.google.com")) return "Google Drive";
    if (url.includes("github.com")) return "GitHub Repository";
    return "Web Link";
  }

  return "Course Resource";
};

// Legacy helper for backwards compatibility
export const getFileIcon = (
  type?: string,
  name?: string
): "image" | "archive" | "file-text" | "file" | "paperclip" => {
  const ext = (name?.split(".").pop() || "").toLowerCase();
  if (type?.includes("image") || ["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
    return "image";
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) {
    return "archive";
  }
  if (["pdf", "doc", "docx"].includes(ext)) {
    return "file-text";
  }
  if (["ppt", "pptx"].includes(ext)) {
    return "file";
  }
  return "paperclip";
};
