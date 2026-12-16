import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { clearAllWebCgpaDrafts } from "@/screens/cgpa-calculator/draft-storage";

export const SESSION_DATA_KEY = "better-auth_session_data";
export const SESSION_TOKEN_KEY = "better-auth.session_token";
export const COOKIE_MAP_KEY = "better-auth_cookie";
export const ONBOARDING_COMPLETED_KEY = "smuct_onboarding_completed";

const SESSION_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const EXPO_CHUNK_MARKER = " ba-chunks:";
const DRIVE_TOKEN_KEY_PREFIX = "smuct_unicompanion_google_drive_tokens_v2";
const LEGACY_DRIVE_TOKEN_KEY = "smuct_unicompanion_google_drive_tokens_v1";

export type SessionCleanupListener = (
  userId: string | null,
) => void | Promise<void>;

const sessionCleanupListeners = new Set<SessionCleanupListener>();

export function registerSessionCleanupListener(
  listener: SessionCleanupListener,
): () => void {
  sessionCleanupListeners.add(listener);
  return () => {
    sessionCleanupListeners.delete(listener);
  };
}

export async function runSessionCleanupListeners(
  userId: string | null,
): Promise<void> {
  if (sessionCleanupListeners.size === 0) return;
  await Promise.allSettled(
    Array.from(sessionCleanupListeners, (listener) =>
      Promise.resolve().then(() => listener(userId)),
    ),
  );
}

function readWebStorage(
  storage: Storage | undefined,
  key: string,
): string | null {
  try {
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

function writeWebStorage(
  storage: Storage | undefined,
  key: string,
  value: string,
): void {
  try {
    if (storage) {
      storage.setItem(key, value);
    }
  } catch {
    // Non-fatal storage failure
  }
}

async function readStorageItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      if (key === SESSION_DATA_KEY) {
        return readWebStorage(
          typeof sessionStorage !== "undefined" ? sessionStorage : undefined,
          key,
        );
      }
      return readWebStorage(
        typeof localStorage !== "undefined" ? localStorage : undefined,
        key,
      );
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorageItem(key: string, value: string): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (key === SESSION_DATA_KEY) {
        writeWebStorage(
          typeof sessionStorage !== "undefined" ? sessionStorage : undefined,
          key,
          value,
        );
        return;
      }
      writeWebStorage(
        typeof localStorage !== "undefined" ? localStorage : undefined,
        key,
        value,
      );
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Non-fatal storage failure
  }
}

/**
 * Removes a SecureStore key plus any chunked keys written by @better-auth/expo
 * when values exceed 1800 bytes (` ba-chunks:<count>[:<slot>[:<fallbackCount>]]`).
 */
async function deleteExpoChunkedSecureStoreKey(key: string): Promise<void> {
  try {
    const baseValue = await SecureStore.getItemAsync(key);
    const deletions: Promise<void>[] = [
      SecureStore.deleteItemAsync(key).catch(() => {}),
    ];

    if (baseValue && baseValue.startsWith(EXPO_CHUNK_MARKER)) {
      const parts = baseValue.slice(EXPO_CHUNK_MARKER.length).split(":");
      const count = Number(parts[0]);
      const slot = parts[1];
      const fallbackCount = parts[2] !== undefined ? Number(parts[2]) : null;

      if (Number.isInteger(count) && count >= 1 && count <= 100) {
        for (let i = 0; i < count; i += 1) {
          const chunkKey =
            slot === "0" || slot === "1" ? `${key}.${slot}.${i}` : `${key}.${i}`;
          deletions.push(SecureStore.deleteItemAsync(chunkKey).catch(() => {}));
        }
      }

      if (
        (slot === "0" || slot === "1") &&
        fallbackCount !== null &&
        Number.isInteger(fallbackCount) &&
        fallbackCount >= 1 &&
        fallbackCount <= 100
      ) {
        const otherSlot = slot === "0" ? "1" : "0";
        for (let i = 0; i < fallbackCount; i += 1) {
          deletions.push(
            SecureStore.deleteItemAsync(`${key}.${otherSlot}.${i}`).catch(() => {}),
          );
        }
      }
    }

    await Promise.allSettled(deletions);
  } catch {
    // ignore chunked cleanup failures
  }
}

function sanitizeWebSessionPayload(data: unknown): unknown {
  if (!data || typeof data !== "object") return data;
  const record = data as Record<string, unknown>;
  if (!record.session || typeof record.session !== "object") {
    return record;
  }
  const safeSession = { ...(record.session as Record<string, unknown>) };
  delete safeSession.token;
  return {
    ...record,
    session: safeSession,
  };
}

export async function getStoredSessionToken(): Promise<string | null> {
  // Web relies strictly on HttpOnly cookies (credentials: "include") rather than JS-readable storage
  if (Platform.OS === "web") {
    return null;
  }

  const directToken = await readStorageItem(SESSION_TOKEN_KEY);
  if (directToken) return directToken;

  const cookieJson = await readStorageItem(COOKIE_MAP_KEY);
  if (cookieJson) {
    try {
      const parsed = JSON.parse(cookieJson);
      const tokenFromCookie =
        parsed["better-auth.session_token"]?.value ||
        parsed["__Secure-better-auth.session_token"]?.value;
      if (tokenFromCookie) return String(tokenFromCookie);
    } catch {
      // ignore malformed cookie map
    }
  }

  const sessionData = await getStoredSessionData<any>();
  return sessionData?.session?.token ? String(sessionData.session.token) : null;
}

export async function setStoredSessionToken(token: string): Promise<void> {
  if (!token || Platform.OS === "web") return;
  await writeStorageItem(SESSION_TOKEN_KEY, token);

  // Preserve an existing signed Better Auth cookie if one already matches this token
  try {
    const existingCookieJson = await readStorageItem(COOKIE_MAP_KEY);
    if (existingCookieJson) {
      const parsed = JSON.parse(existingCookieJson);
      const existingVal =
        parsed["better-auth.session_token"]?.value ||
        parsed["__Secure-better-auth.session_token"]?.value;
      if (typeof existingVal === "string" && existingVal.includes(".")) {
        const existingRaw = existingVal.split(".")[0];
        const incomingRaw = token.split(".")[0];
        if (existingRaw && existingRaw === incomingRaw) {
          return;
        }
      }
    }
  } catch {
    // ignore parse failure and rewrite cleanly below
  }

  const cookiePayload = JSON.stringify({
    "better-auth.session_token": {
      value: token,
      expires: new Date(Date.now() + SESSION_COOKIE_TTL_MS).toISOString(),
    },
  });
  await writeStorageItem(COOKIE_MAP_KEY, cookiePayload);
}

export async function getStoredSessionData<T = any>(): Promise<T | null> {
  try {
    const raw = await readStorageItem(SESSION_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.user ? (parsed as T) : null;
  } catch {
    return null;
  }
}

export async function setStoredSessionData(data: unknown): Promise<void> {
  try {
    const payload =
      Platform.OS === "web" ? sanitizeWebSessionPayload(data) : data;
    const serialized = JSON.stringify(payload);
    await writeStorageItem(SESSION_DATA_KEY, serialized);
  } catch {
    // Non-fatal storage failure
  }
}

export async function getStoredOnboardingState(): Promise<boolean | null> {
  const raw = await readStorageItem(ONBOARDING_COMPLETED_KEY);
  if (raw === "true") return true;
  if (raw === "false") return false;
  return null;
}

export async function setStoredOnboardingState(
  completed: boolean,
): Promise<void> {
  await writeStorageItem(ONBOARDING_COMPLETED_KEY, completed ? "true" : "false");
}

export async function persistAuthSession(params: {
  token?: string | null;
  user?: unknown;
  session?: Record<string, unknown> | null;
  onboarded?: boolean;
}): Promise<void> {
  const { token, user, session, onboarded } = params;
  if (token && Platform.OS !== "web") {
    await setStoredSessionToken(token);
  }
  if (user) {
    await setStoredSessionData({
      user,
      session:
        Platform.OS === "web"
          ? session ?? undefined
          : session ?? (token ? { token } : undefined),
    });
  }
  if (typeof onboarded === "boolean") {
    await setStoredOnboardingState(onboarded);
  }
}

export async function clearStoredAuthSession(
  userId?: string | null,
): Promise<void> {
  let resolvedUserId = userId?.trim() || null;
  if (!resolvedUserId) {
    const cachedSession = await getStoredSessionData<{
      user?: { id?: string };
    }>().catch(() => null);
    resolvedUserId = cachedSession?.user?.id?.trim() || null;
  }

  if (Platform.OS === "web") {
    try {
      const keys = [
        SESSION_DATA_KEY,
        SESSION_TOKEN_KEY,
        COOKIE_MAP_KEY,
        ONBOARDING_COMPLETED_KEY,
      ];
      if (typeof sessionStorage !== "undefined") {
        keys.forEach((k) => sessionStorage.removeItem(k));
        const driveKeys: string[] = [];
        for (let i = 0; i < sessionStorage.length; i += 1) {
          const key = sessionStorage.key(i);
          if (key && key.startsWith(DRIVE_TOKEN_KEY_PREFIX)) {
            driveKeys.push(key);
          }
        }
        driveKeys.forEach((k) => sessionStorage.removeItem(k));
      }
      if (typeof localStorage !== "undefined") {
        keys.forEach((k) => localStorage.removeItem(k));
        localStorage.removeItem(LEGACY_DRIVE_TOKEN_KEY);
        clearAllWebCgpaDrafts();
      }
    } catch {
      // ignore storage cleanup errors
    }
    await runSessionCleanupListeners(resolvedUserId);
    return;
  }

  const nativeDeletions: Promise<unknown>[] = [
    deleteExpoChunkedSecureStoreKey(SESSION_DATA_KEY),
    SecureStore.deleteItemAsync(SESSION_TOKEN_KEY).catch(() => {}),
    deleteExpoChunkedSecureStoreKey(COOKIE_MAP_KEY),
    SecureStore.deleteItemAsync(ONBOARDING_COMPLETED_KEY).catch(() => {}),
    SecureStore.deleteItemAsync(LEGACY_DRIVE_TOKEN_KEY).catch(() => {}),
  ];
  if (resolvedUserId) {
    nativeDeletions.push(
      SecureStore.deleteItemAsync(
        `${DRIVE_TOKEN_KEY_PREFIX}_${encodeURIComponent(resolvedUserId)}`,
      ).catch(() => {}),
    );
  }

  await Promise.allSettled(nativeDeletions);
  await runSessionCleanupListeners(resolvedUserId);
}
