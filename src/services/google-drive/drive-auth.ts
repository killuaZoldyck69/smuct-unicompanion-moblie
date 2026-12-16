import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import * as SecureStore from "expo-secure-store";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import api from "../api";
import { registerSessionCleanupListener } from "../session-storage";

export interface GoogleDriveTokens {
  appUserId: string;
  accessToken: string;
  expiresAt: number;
  email?: string;
  name?: string;
  avatarUrl?: string;
}

export interface GoogleDriveConnectionStatus {
  isConnected: boolean;
  email?: string;
  name?: string;
  avatarUrl?: string;
}

interface BackendDriveStatusResponse {
  data?: {
    isConnected?: boolean;
    email?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
}

interface BackendAuthUrlResponse {
  data?: {
    authUrl?: string;
    redirectUri?: string;
  };
}

interface BackendAccessTokenResponse {
  data?: {
    connected?: boolean;
    revoked?: boolean;
    accessToken?: string;
    expiresAt?: number;
    email?: string | null;
    name?: string | null;
    avatarUrl?: string | null;
  };
}

export class GoogleDriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GoogleDriveAuthError";
  }
}

const SECURE_STORE_KEY_PREFIX = "smuct_unicompanion_google_drive_tokens_v2";
const LEGACY_SECURE_STORE_KEY = "smuct_unicompanion_google_drive_tokens_v1";
export const GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS = 180_000;
export const GOOGLE_DRIVE_API_TIMEOUT_MS = 45_000;
export const GOOGLE_DRIVE_HTTP_TIMEOUT_MS = 25_000;
export const DRIVE_UPLOAD_TIMEOUT_MS = 120_000;

const memoryTokens = new Map<string, GoogleDriveTokens>();
const inFlightTokenChecks = new Map<string, Promise<string>>();
const inFlightForceRefreshChecks = new Map<string, Promise<string>>();
const inFlightRestores = new Map<string, Promise<GoogleDriveTokens | null>>();
const inFlightConnects = new Map<string, Promise<GoogleDriveTokens>>();
const inFlightDisconnects = new Map<string, Promise<void>>();
const accountChangeListeners = new Set<(appUserId?: string) => void>();
let legacyTokensCleared = false;

export function onDriveAccountChange(
  listener: (appUserId?: string) => void,
): () => void {
  accountChangeListeners.add(listener);
  return () => {
    accountChangeListeners.delete(listener);
  };
}

function notifyAccountChange(appUserId?: string): void {
  for (const listener of accountChangeListeners) {
    listener(appUserId);
  }
}

export async function fetchWithTimeout(
  input: string,
  init: RequestInit = {},
  timeoutMs: number = GOOGLE_DRIVE_HTTP_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
  onTimeout?: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        onTimeout?.();
        reject(new Error(timeoutMessage));
      }, timeoutMs);
    }),
  ]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}

function getTokenStorageKey(appUserId: string): string {
  return `${SECURE_STORE_KEY_PREFIX}_${encodeURIComponent(appUserId)}`;
}

function requireAppUserId(appUserId: string): string {
  const normalized = appUserId.trim();
  if (!normalized) {
    throw new Error("Sign in to UniCompanion before connecting Google Drive.");
  }
  return normalized;
}

async function clearLegacyTokens(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LEGACY_SECURE_STORE_KEY);
      }
      return;
    }
    await SecureStore.deleteItemAsync(LEGACY_SECURE_STORE_KEY);
  } catch {
    // Non-fatal legacy cleanup failure
  }
}

async function clearLegacyTokensOnce(): Promise<void> {
  if (legacyTokensCleared) return;
  await clearLegacyTokens();
  legacyTokensCleared = true;
}

function hasValidLocalToken(
  tokens: GoogleDriveTokens | null,
  userId: string,
): tokens is GoogleDriveTokens {
  return Boolean(
    tokens &&
      tokens.appUserId === userId &&
      tokens.accessToken &&
      tokens.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
  );
}

export function getMemoryDriveTokens(
  appUserId?: string | null,
): GoogleDriveTokens | null {
  const userId = appUserId?.trim();
  if (!userId) return null;
  const cached = memoryTokens.get(userId) || null;
  return hasValidLocalToken(cached, userId) ? cached : null;
}

export function getCachedDriveStatus(
  appUserId?: string | null,
): GoogleDriveConnectionStatus | null {
  const userId = appUserId?.trim();
  if (!userId) return null;
  const cached = memoryTokens.get(userId) || null;
  if (!cached || cached.appUserId !== userId) return null;
  return {
    isConnected: true,
    email: cached.email,
    name: cached.name,
    avatarUrl: cached.avatarUrl,
  };
}

/**
 * Queries the DB-backed Google Drive connection status without minting an OAuth access token.
 */
export async function fetchDriveConnectionStatus(
  appUserId: string,
  signal?: AbortSignal,
): Promise<GoogleDriveConnectionStatus> {
  const userId = requireAppUserId(appUserId);
  const response = await api.get<BackendDriveStatusResponse>(
    "/google-drive/status",
    { timeout: GOOGLE_DRIVE_API_TIMEOUT_MS, signal },
  );
  const payload = response.data?.data;
  if (!payload?.isConnected) {
    await clearDriveTokens(userId).catch(() => {});
    return { isConnected: false };
  }

  return {
    isConnected: true,
    email: payload.email ?? undefined,
    name: payload.name ?? undefined,
    avatarUrl: payload.avatarUrl ?? undefined,
  };
}

/**
 * Retrieves cached Google Drive access tokens on this device.
 */
export async function getStoredDriveTokens(
  appUserId: string,
): Promise<GoogleDriveTokens | null> {
  const userId = requireAppUserId(appUserId);
  const storageKey = getTokenStorageKey(userId);
  await clearLegacyTokensOnce();
  try {
    if (Platform.OS === "web") {
      const raw =
        typeof sessionStorage === "undefined"
          ? null
          : sessionStorage.getItem(storageKey);
      const stored = raw ? (JSON.parse(raw) as GoogleDriveTokens) : null;
      const cached = stored || memoryTokens.get(userId) || null;
      return cached?.appUserId === userId ? cached : null;
    }
    const raw = await SecureStore.getItemAsync(storageKey);
    if (!raw) return memoryTokens.get(userId) || null;
    const stored = JSON.parse(raw) as GoogleDriveTokens;
    return stored.appUserId === userId ? stored : null;
  } catch {
    throw new Error("Could not read the saved Google Drive connection.");
  }
}

/**
 * Persists short-lived Google Drive tokens locally.
 */
export async function saveDriveTokens(
  appUserId: string,
  tokens: GoogleDriveTokens,
): Promise<void> {
  const userId = requireAppUserId(appUserId);
  const previous = memoryTokens.get(userId);
  if (previous && previous.email !== tokens.email) {
    notifyAccountChange(userId);
  }
  const storageKey = getTokenStorageKey(userId);
  const scopedTokens = { ...tokens, appUserId: userId };
  memoryTokens.set(userId, scopedTokens);
  const raw = JSON.stringify(scopedTokens);
  try {
    if (Platform.OS === "web") {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(storageKey, raw);
      }
      return;
    }
    await SecureStore.setItemAsync(storageKey, raw);
  } catch {
    memoryTokens.delete(userId);
    throw new Error("Could not securely save the Google Drive connection.");
  }
}

/**
 * Clears cached Google Drive tokens on disconnect or expiration.
 */
export async function clearDriveTokens(appUserId: string): Promise<void> {
  const userId = requireAppUserId(appUserId);
  const storageKey = getTokenStorageKey(userId);
  memoryTokens.delete(userId);
  notifyAccountChange(userId);
  try {
    if (Platform.OS === "web") {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(storageKey);
      }
      return;
    }
    await SecureStore.deleteItemAsync(storageKey);
  } catch {
    throw new Error("Could not clear the saved Google Drive connection.");
  }
}

/**
 * Best-effort cleanup of all cached Google Drive access tokens on this device
 * during logout, account deletion, or session invalidation.
 */
export async function clearAllDriveTokensOnDevice(
  appUserId?: string | null,
): Promise<void> {
  const userIds = new Set<string>(memoryTokens.keys());
  const normalized = appUserId?.trim();
  if (normalized) {
    userIds.add(normalized);
  }

  memoryTokens.clear();
  for (const uid of userIds) {
    notifyAccountChange(uid);
  }

  if (Platform.OS === "web") {
    try {
      if (typeof sessionStorage !== "undefined") {
        const keysToRemove: string[] = [];
        for (let i = 0; i < sessionStorage.length; i += 1) {
          const key = sessionStorage.key(i);
          if (key && key.startsWith(SECURE_STORE_KEY_PREFIX)) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((key) => sessionStorage.removeItem(key));
      }
      if (typeof localStorage !== "undefined") {
        localStorage.removeItem(LEGACY_SECURE_STORE_KEY);
      }
    } catch {
      // Non-fatal storage cleanup
    }
    return;
  }

  const deletions: Promise<void>[] = [
    SecureStore.deleteItemAsync(LEGACY_SECURE_STORE_KEY).catch(() => {}),
  ];
  for (const uid of userIds) {
    deletions.push(
      SecureStore.deleteItemAsync(getTokenStorageKey(uid)).catch(() => {}),
    );
  }
  await Promise.allSettled(deletions);
}

registerSessionCleanupListener(async (userId) => {
  await clearAllDriveTokensOnDevice(userId);
});

/**
 * Resolves the app return URL for the backend HTTPS OAuth relay:
 * - Web: `<origin>/oauth/google-drive`
 * - Native APK: `smuct-unicompanion://oauth/google-drive`
 * - Expo Go 56: `exp://<LAN-IP>:<port>/--/oauth/google-drive`
 */
export function getRedirectUri(): string {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location) {
      const origin = /^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)
        ? `http://localhost${window.location.port ? `:${window.location.port}` : ":8081"}`
        : window.location.origin;
      return `${origin}/oauth/google-drive`;
    }
    return "http://localhost:8081/oauth/google-drive";
  }

  return Linking.createURL("oauth/google-drive");
}

async function fetchFreshDriveTokensFromBackend(
  userId: string,
): Promise<GoogleDriveTokens | null> {
  const response = await api.post<BackendAccessTokenResponse>(
    "/google-drive/access-token",
    {},
    { timeout: GOOGLE_DRIVE_API_TIMEOUT_MS },
  );
  const payload = response.data?.data;
  if (!payload?.connected || !payload.accessToken) {
    await clearDriveTokens(userId);
    return null;
  }

  const tokens: GoogleDriveTokens = {
    appUserId: userId,
    accessToken: payload.accessToken,
    expiresAt:
      typeof payload.expiresAt === "number" && Number.isFinite(payload.expiresAt)
        ? payload.expiresAt
        : Date.now() + 55 * 60 * 1000,
    email: payload.email ?? undefined,
    name: payload.name ?? undefined,
    avatarUrl: payload.avatarUrl ?? undefined,
  };
  await saveDriveTokens(userId, tokens);
  return tokens;
}

/**
 * Restores a user's persistent Google Drive connection across Web reloads,
 * Expo Go reloads, and Android APK restarts via the backend refresh token.
 */
export async function restoreDriveConnection(
  appUserId: string,
): Promise<GoogleDriveTokens | null> {
  const userId = requireAppUserId(appUserId);
  const existingRestore = inFlightRestores.get(userId);
  if (existingRestore) {
    return existingRestore;
  }

  const promise = (async (): Promise<GoogleDriveTokens | null> => {
    const cached = await getStoredDriveTokens(userId).catch(() => null);
    if (hasValidLocalToken(cached, userId)) {
      return cached;
    }

    return await fetchFreshDriveTokensFromBackend(userId);
  })().finally(() => {
    inFlightRestores.delete(userId);
  });

  inFlightRestores.set(userId, promise);
  return promise;
}

/**
 * Initiates the backend-relayed Google OAuth 2.0 Authorization Code flow.
 * Works across Production Android APK, Expo Go 56, and Web localhost.
 */
export async function connectGoogleDrive(
  appUserId: string,
): Promise<GoogleDriveTokens> {
  const userId = requireAppUserId(appUserId);
  const existingConnect = inFlightConnects.get(userId);
  if (existingConnect) {
    return existingConnect;
  }

  const promise = (async () => {
    const redirectUri = getRedirectUri();

    let authUrl: string | undefined;
    try {
      const authRes = await api.post<BackendAuthUrlResponse>(
        "/google-drive/auth-url",
        { returnUrl: redirectUri },
        { timeout: GOOGLE_DRIVE_API_TIMEOUT_MS },
      );
      authUrl = authRes.data?.data?.authUrl;
    } catch (err) {
      throw new Error(
        extractApiErrorMessage(err, "Could not start Google Drive sign-in."),
      );
    }

    if (!authUrl) {
      throw new Error("Server did not return a Google Drive authorization URL.");
    }

    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

    if (result.type !== "success" || !result.url) {
      throw new Error("Google Drive authentication was cancelled or failed.");
    }

    const [urlWithoutHash, hash = ""] = result.url.split("#", 2);
    const query = urlWithoutHash.split("?")[1] || "";
    const params = new URLSearchParams(hash || query);

    const driveError = params.get("drive_error");
    if (driveError) {
      throw new Error(driveError);
    }
    if (params.get("drive_connected") !== "1") {
      throw new Error("Google Drive authentication did not complete.");
    }

    const tokens = await fetchFreshDriveTokensFromBackend(userId);
    if (!tokens) {
      throw new Error(
        "Could not retrieve Google Drive access token after linking. Please try again.",
      );
    }
    return tokens;
  })().finally(() => {
    inFlightConnects.delete(userId);
  });

  inFlightConnects.set(userId, promise);
  return promise;
}

/**
 * Revokes backend Google Drive refresh token and clears cached device tokens.
 */
export async function disconnectGoogleDrive(appUserId: string): Promise<void> {
  const userId = requireAppUserId(appUserId);
  const existingDisconnect = inFlightDisconnects.get(userId);
  if (existingDisconnect) {
    return existingDisconnect;
  }

  const promise = (async () => {
    try {
      await api.delete("/google-drive/connection", {
        timeout: GOOGLE_DRIVE_API_TIMEOUT_MS,
      });
    } catch (err) {
      throw new Error(
        extractApiErrorMessage(
          err,
          "Could not unlink Google Drive. Please try again.",
        ),
      );
    }
    await clearDriveTokens(userId);
  })().finally(() => {
    inFlightDisconnects.delete(userId);
  });

  inFlightDisconnects.set(userId, promise);
  return promise;
}

/**
 * Ensures a valid short-lived Google Drive access token, refreshing silently via backend.
 */
export async function ensureValidAccessToken(
  appUserId: string,
  options: { forceRefresh?: boolean } = {},
): Promise<string> {
  const userId = requireAppUserId(appUserId);
  const forceRefresh = Boolean(options.forceRefresh);
  const checkMap = forceRefresh ? inFlightForceRefreshChecks : inFlightTokenChecks;
  const existingPromise = checkMap.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const validationPromise = (async () => {
    if (!forceRefresh) {
      const cached = await getStoredDriveTokens(userId).catch(() => null);
      if (hasValidLocalToken(cached, userId)) {
        return cached.accessToken;
      }
    }

    try {
      const refreshed = await fetchFreshDriveTokensFromBackend(userId);
      if (refreshed?.accessToken) {
        return refreshed.accessToken;
      }
    } catch (err) {
      throw new Error(
        extractApiErrorMessage(
          err,
          "Could not refresh your Google Drive connection. Please check your internet and try again.",
        ),
      );
    }

    await clearDriveTokens(userId);
    throw new Error(
      "Your Google Drive connection expired or was disconnected. Please reconnect and try again.",
    );
  })().finally(() => {
    checkMap.delete(userId);
  });

  checkMap.set(userId, validationPromise);
  return validationPromise;
}
