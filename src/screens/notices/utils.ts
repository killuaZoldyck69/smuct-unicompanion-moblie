import { Share } from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { NoticeItem } from "@/services/notice-service";
import {
  NoticeCategory,
  extractPlainTextForCopyShare,
  isNoticeImportant,
  isNoticeNew,
  normalizeNoticeCategory,
} from "@/features/notices/notice-logic";
import { formatDate } from "@/utils/date-formatter";
import { CATEGORY_THEMES } from "./constants";
import { NormalizedNotice } from "./types";

export const sanitizeText = (text?: string | null): string =>
  extractPlainTextForCopyShare(text);

/**
 * Resolves a notice item's canonical §28 category from backend metadata,
 * falling back to legacy embedded comment tags or "GENERAL".
 */
export const detectNoticeCategory = (
  notice: Partial<NoticeItem>,
): NoticeCategory => {
  if (notice.category && notice.category.trim()) {
    return normalizeNoticeCategory(notice.category);
  }

  if (notice.body) {
    const match = notice.body.match(
      /<!--category:(ACADEMIC|HOLIDAY|TRANSPORT|GENERAL|ADMIN|EXAM|EMERGENCY)-->/i,
    );
    if (match) {
      return normalizeNoticeCategory(match[1]);
    }
  }

  return "GENERAL";
};

export const isImportantNotice = (
  notice: Pick<NoticeItem, "title" | "body">,
): boolean => isNoticeImportant(notice.title, notice.body);

export const isNewNotice = (dateStr?: string | null): boolean =>
  isNoticeNew(dateStr);

/**
 * Normalizes a raw backend NoticeItem DTO into a strictly typed domain model.
 */
export const normalizeNotice = (item: NoticeItem): NormalizedNotice => {
  const category = detectNoticeCategory(item);
  const theme = CATEGORY_THEMES[category] ?? CATEGORY_THEMES.GENERAL;
  const rawDate = item.issueDate || item.createdAt || new Date().toISOString();
  const formattedDate = formatDate(rawDate);
  const cleanedBody = (item.body || "")
    .replace(/<!--category:[^>]*-->\s*/gi, "")
    .trim();

  return {
    id: item.id,
    title: sanitizeText(item.title),
    body: cleanedBody,
    referenceNo: item.referenceNo ? sanitizeText(item.referenceNo) : null,
    category,
    categoryLabel: theme.label,
    issuerName: sanitizeText(item.issuerName) || "University Authority",
    issuerDesignation:
      sanitizeText(item.issuerDesignation) || "Office of the Registrar",
    copyTo: Array.isArray(item.copyTo)
      ? item.copyTo.map(sanitizeText).filter(Boolean)
      : [],
    issueDate: rawDate,
    formattedDate,
    isImportant: isImportantNotice(item),
    isNew: isNewNotice(rawDate),
  };
};

export const copyNoticeContent = async (
  notice: NormalizedNotice | NoticeItem,
): Promise<void> => {
  try {
    const title = sanitizeText(notice.title);
    const body = extractPlainTextForCopyShare(notice.body);
    const ref = notice.referenceNo ? `Ref: ${sanitizeText(notice.referenceNo)}\n` : "";
    await Clipboard.setStringAsync(`${title}\n${ref}\n${body}`);
    Toast.show({
      type: "success",
      text1: "Notice Copied",
      text2: "Notice content copied to clipboard.",
    });
  } catch {
    Toast.show({
      type: "error",
      text1: "Copy Failed",
      text2: "Unable to copy notice content.",
    });
  }
};

export const shareNoticeContent = async (
  notice: NormalizedNotice | NoticeItem,
): Promise<void> => {
  try {
    const title = sanitizeText(notice.title);
    const ref = notice.referenceNo ? `Ref: ${sanitizeText(notice.referenceNo)}` : "";
    const issuer = notice.issuerName
      ? `Issued by: ${sanitizeText(notice.issuerName)}${
          notice.issuerDesignation
            ? ` (${sanitizeText(notice.issuerDesignation)})`
            : ""
        }`
      : "";
    const body = extractPlainTextForCopyShare(notice.body);

    const message = [
      title,
      ref,
      issuer,
      "",
      body,
      "",
      "Shared from SMUCT UniCompanion",
    ]
      .filter(Boolean)
      .join("\n");

    await Share.share({ message });
  } catch {
    // Sharing dismissed or unavailable
  }
};
