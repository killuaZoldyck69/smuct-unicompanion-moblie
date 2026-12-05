import { Platform } from "react-native";
import { File as ExpoFile, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import {
  NoticeCategory,
  NOTICE_CATEGORIES,
  isValidNoticeIdempotencyKey,
  normalizeNoticeCopyToList,
} from "@/features/notices/notice-logic";

const LEGACY_SECURE_STORE_DRAFT_KEY = "smuct_admin_notice_draft_v2";
const NOTICE_WEB_DRAFT_PREFIX = "smuct_notice_draft_";

export interface SavedNoticeDraft {
  title: string;
  referenceNo: string;
  category?: NoticeCategory | "";
  body: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo: string[];
  idempotencyKey?: string;
  savedAt: string;
}

const VALID_DRAFT_CATEGORY_SET = new Set<string>(NOTICE_CATEGORIES);

function normalizeUserKey(userId?: string | null): string | null {
  if (typeof userId !== "string") return null;
  const trimmed = userId.trim();
  if (!trimmed) return null;
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function getWebStorageKey(userKey: string): string {
  return `${NOTICE_WEB_DRAFT_PREFIX}${userKey}`;
}

function getNativeDraftFile(userKey: string): ExpoFile {
  return new ExpoFile(Paths.document, `notice_draft_${userKey}.json`);
}

function logStorageWarning(action: string, error: unknown): void {
  if (__DEV__) {
    const message = error instanceof Error ? error.message : "unknown";
    console.warn(`[NoticeDraft] ${action}:`, message);
  }
}

export function parseNoticeDraft(raw: string): SavedNoticeDraft | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SavedNoticeDraft> | null;
    if (!parsed || typeof parsed !== "object") return null;

    const title = typeof parsed.title === "string" ? parsed.title : "";
    const referenceNo =
      typeof parsed.referenceNo === "string" ? parsed.referenceNo : "";
    const body = typeof parsed.body === "string" ? parsed.body : "";
    const issuerName =
      typeof parsed.issuerName === "string" ? parsed.issuerName : "";
    const issuerDesignation =
      typeof parsed.issuerDesignation === "string"
        ? parsed.issuerDesignation
        : "";
    const rawCat =
      typeof parsed.category === "string"
        ? parsed.category.trim().toUpperCase()
        : "";
    const mappedCategory = rawCat === "ADMIN" ? "GENERAL" : rawCat;
    const category: NoticeCategory | "" = VALID_DRAFT_CATEGORY_SET.has(
      mappedCategory,
    )
      ? (mappedCategory as NoticeCategory)
      : "";
    const copyTo = normalizeNoticeCopyToList(
      Array.isArray(parsed.copyTo) ? parsed.copyTo : [],
    );
    const idempotencyKey = isValidNoticeIdempotencyKey(parsed.idempotencyKey)
      ? parsed.idempotencyKey!.trim()
      : undefined;

    const hasContent = Boolean(
      title ||
        referenceNo ||
        body ||
        issuerName ||
        issuerDesignation ||
        category ||
        copyTo.length > 0,
    );
    if (!hasContent) return null;

    return {
      title,
      referenceNo,
      category,
      body,
      issuerName,
      issuerDesignation,
      copyTo,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      savedAt:
        typeof parsed.savedAt === "string" && parsed.savedAt
          ? parsed.savedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function loadNoticeDraft(
  userId?: string | null,
): Promise<SavedNoticeDraft | null> {
  const userKey = normalizeUserKey(userId);
  if (!userKey) return null;

  try {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return null;
      const raw = localStorage.getItem(getWebStorageKey(userKey));
      return raw ? parseNoticeDraft(raw) : null;
    }

    const file = getNativeDraftFile(userKey);
    if (file.exists) {
      const raw = await file.text();
      return parseNoticeDraft(raw);
    }

    // One-time migration from legacy size-limited SecureStore draft storage
    const legacyRaw = await SecureStore.getItemAsync(
      LEGACY_SECURE_STORE_DRAFT_KEY,
    ).catch(() => null);
    if (legacyRaw) {
      const migrated = parseNoticeDraft(legacyRaw);
      await SecureStore.deleteItemAsync(LEGACY_SECURE_STORE_DRAFT_KEY).catch(
        () => {},
      );
      if (migrated) {
        await saveNoticeDraft(userId, migrated);
        return migrated;
      }
    }

    return null;
  } catch (error) {
    logStorageWarning("Failed to load notice draft", error);
    return null;
  }
}

export async function saveNoticeDraft(
  userId: string | null | undefined,
  draft: SavedNoticeDraft,
): Promise<boolean> {
  const userKey = normalizeUserKey(userId);
  if (!userKey) return false;

  try {
    const serialized = JSON.stringify(draft);
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return false;
      localStorage.setItem(getWebStorageKey(userKey), serialized);
      return true;
    }

    const file = getNativeDraftFile(userKey);
    file.create({ overwrite: true });
    file.write(serialized);
    return true;
  } catch (error) {
    logStorageWarning("Failed to save notice draft", error);
    return false;
  }
}

export async function clearNoticeDraft(userId?: string | null): Promise<void> {
  const userKey = normalizeUserKey(userId);
  if (!userKey) return;

  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(getWebStorageKey(userKey));
      }
      return;
    }

    const file = getNativeDraftFile(userKey);
    if (file.exists) {
      file.delete();
    }
    await SecureStore.deleteItemAsync(LEGACY_SECURE_STORE_DRAFT_KEY).catch(
      () => {},
    );
  } catch (error) {
    logStorageWarning("Failed to clear notice draft", error);
  }
}
