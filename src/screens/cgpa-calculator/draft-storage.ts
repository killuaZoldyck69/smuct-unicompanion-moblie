import { Platform } from "react-native";
import { File as ExpoFile, Paths } from "expo-file-system";
import {
  CgpaDraftPayload,
  parseCgpaDraft,
  serializeCgpaDraft,
} from "./utils";

export const CGPA_WEB_DRAFT_PREFIX = "smuct_cgpa_draft_";

function normalizeUserKey(userId: string): string | null {
  const trimmed = userId.trim();
  if (!trimmed) return null;
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function getWebStorageKey(userKey: string): string {
  return `${CGPA_WEB_DRAFT_PREFIX}${userKey}`;
}

function getNativeDraftFile(userKey: string): ExpoFile {
  return new ExpoFile(Paths.document, `cgpa_draft_${userKey}.json`);
}

function logStorageWarning(action: string, error: unknown): void {
  if (__DEV__) {
    const message = error instanceof Error ? error.message : "unknown";
    console.warn(`[CGPA] ${action}:`, message);
  }
}

export async function loadCgpaDraft(
  userId: string,
): Promise<CgpaDraftPayload | null> {
  const userKey = normalizeUserKey(userId);
  if (!userKey) return null;

  try {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return null;
      const raw = localStorage.getItem(getWebStorageKey(userKey));
      return raw ? parseCgpaDraft(raw) : null;
    }

    const file = getNativeDraftFile(userKey);
    if (!file.exists) {
      return null;
    }
    const raw = await file.text();
    return parseCgpaDraft(raw);
  } catch (error) {
    logStorageWarning("Failed to load CGPA draft", error);
    return null;
  }
}

export async function saveCgpaDraft(
  userId: string,
  draft: CgpaDraftPayload,
): Promise<void> {
  const userKey = normalizeUserKey(userId);
  if (!userKey) return;

  try {
    const serialized = serializeCgpaDraft(draft);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(getWebStorageKey(userKey), serialized);
      }
      return;
    }

    const file = getNativeDraftFile(userKey);
    file.create({ overwrite: true });
    file.write(serialized);
  } catch (error) {
    logStorageWarning("Failed to save CGPA draft", error);
  }
}

export async function clearCgpaDraft(userId: string): Promise<void> {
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
  } catch (error) {
    logStorageWarning("Failed to clear CGPA draft", error);
  }
}

export function clearAllWebCgpaDrafts(): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (key?.startsWith(CGPA_WEB_DRAFT_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
  } catch (error) {
    logStorageWarning("Failed to clear web CGPA drafts", error);
  }
}
