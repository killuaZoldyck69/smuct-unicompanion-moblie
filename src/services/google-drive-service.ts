import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import * as SecureStore from "expo-secure-store";
import { File as ExpoFile, UploadTask, UploadType } from "expo-file-system";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import api from "./api";

export interface GoogleDriveTokens {
  appUserId: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // Unix timestamp in milliseconds
  email?: string;
  name?: string;
  avatarUrl?: string;
}

export interface GoogleDriveUploadedFile {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  webViewLink: string;
  webContentLink?: string;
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

const SECURE_STORE_KEY_PREFIX = "smuct_unicompanion_google_drive_tokens_v2";
const LEGACY_SECURE_STORE_KEY = "smuct_unicompanion_google_drive_tokens_v1";
const FOLDER_NAME = "SMUCT UniCompanion - Course Hub";
export const GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS = 30_000;
const GOOGLE_DRIVE_HTTP_TIMEOUT_MS = 25_000;
export const DRIVE_UPLOAD_TIMEOUT_MS = 120_000;

const memoryTokens = new Map<string, GoogleDriveTokens>();
const inFlightTokenChecks = new Map<string, Promise<string>>();
const inFlightRestores = new Map<string, Promise<GoogleDriveTokens | null>>();
let legacyTokensCleared = false;

async function fetchWithTimeout(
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

function withTimeout<T>(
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
  } catch (err) {
    console.warn("[GoogleDrive] Failed to clear legacy connection:", err);
  }
}

async function clearLegacyTokensOnce(): Promise<void> {
  if (legacyTokensCleared) return;
  await clearLegacyTokens();
  legacyTokensCleared = true;
}

export function getGoogleClientId(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || "";
}

export function isGoogleDriveConfigured(): boolean {
  return true;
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
  } catch (err) {
    console.warn("[GoogleDrive] Failed to read stored tokens:", err);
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
    clearUserFolderCache(userId);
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
  } catch (err) {
    console.warn("[GoogleDrive] Failed to save tokens to SecureStore:", err);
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
  clearUserFolderCache(userId);
  try {
    if (Platform.OS === "web") {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(storageKey);
      }
      return;
    }
    await SecureStore.deleteItemAsync(storageKey);
  } catch (err) {
    console.warn("[GoogleDrive] Failed to clear stored tokens:", err);
    throw new Error("Could not clear the saved Google Drive connection.");
  }
}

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

async function fetchFreshDriveTokensFromBackend(
  userId: string,
): Promise<GoogleDriveTokens | null> {
  const response = await api.post<BackendAccessTokenResponse>(
    "/google-drive/access-token",
    {},
    { timeout: 15_000 },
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
  const redirectUri = getRedirectUri();

  let authUrl: string | undefined;
  try {
    const authRes = await api.post<BackendAuthUrlResponse>(
      "/google-drive/auth-url",
      { returnUrl: redirectUri },
      { timeout: 15_000 },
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
}

/**
 * Revokes backend Google Drive refresh token and clears cached device tokens.
 */
export async function disconnectGoogleDrive(appUserId: string): Promise<void> {
  const userId = requireAppUserId(appUserId);
  try {
    await api.delete("/google-drive/connection", { timeout: 15_000 });
  } finally {
    await clearDriveTokens(userId);
  }
}

/**
 * Checks if the user has a valid cached Google Drive token.
 */
export async function isGoogleDriveConnected(appUserId: string): Promise<boolean> {
  const userId = requireAppUserId(appUserId);
  const tokens = await getStoredDriveTokens(userId);
  return hasValidLocalToken(tokens, userId);
}

/**
 * Ensures a valid short-lived Google Drive access token, refreshing silently via backend.
 */
export async function ensureValidAccessToken(appUserId: string): Promise<string> {
  const userId = requireAppUserId(appUserId);
  const existingPromise = inFlightTokenChecks.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const validationPromise = (async () => {
    const cached = await getStoredDriveTokens(userId).catch(() => null);
    if (hasValidLocalToken(cached, userId)) {
      return cached.accessToken;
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
    inFlightTokenChecks.delete(userId);
  });

  inFlightTokenChecks.set(userId, validationPromise);
  return validationPromise;
}

/**
 * Sanitizes a segment for use as a Google Drive folder name.
 */
export function sanitizeFolderName(name: string): string {
  if (!name) return "Untitled";
  const cleaned = name
    .replace(/[/\\?*:"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, 100) || "Untitled";
}

/**
 * Standardizes Course Hub title folder name:
 * Example: "CSE211 - Data Structures" or "Data Structures"
 */
export function formatCourseFolderName(hubDetails?: {
  courseCode?: string | null;
  courseName?: string | null;
} | null): string {
  if (!hubDetails) return "Course Hub";
  const code = hubDetails.courseCode?.trim();
  const name = hubDetails.courseName?.trim();

  if (code && name) {
    if (name.toLowerCase().startsWith(code.toLowerCase())) {
      return sanitizeFolderName(name);
    }
    return sanitizeFolderName(`${code} - ${name}`);
  }
  return sanitizeFolderName(name || code || "Course Hub");
}

const folderIdCache = new Map<string, string>();
const inFlightFolderPromises = new Map<string, Promise<string>>();

export function clearUserFolderCache(appUserId?: string): void {
  if (!appUserId) {
    folderIdCache.clear();
    inFlightFolderPromises.clear();
    return;
  }
  const prefix = `${appUserId}:`;
  for (const key of folderIdCache.keys()) {
    if (key.startsWith(prefix)) folderIdCache.delete(key);
  }
  for (const key of inFlightFolderPromises.keys()) {
    if (key.startsWith(prefix)) inFlightFolderPromises.delete(key);
  }
}

/**
 * Finds or creates a single folder under an optional parent folder in Google Drive.
 */
export async function getOrCreateFolder(
  accessToken: string,
  folderName: string,
  parentId?: string,
  cacheNamespace: string = "default",
): Promise<string> {
  const cleanName = sanitizeFolderName(folderName);
  const cacheKey = `${cacheNamespace}:${parentId || "root"}:${cleanName}`;

  if (folderIdCache.has(cacheKey)) {
    return folderIdCache.get(cacheKey)!;
  }

  if (inFlightFolderPromises.has(cacheKey)) {
    return inFlightFolderPromises.get(cacheKey)!;
  }

  const promise = (async () => {
    try {
      const escapedName = cleanName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const parentClause = parentId
        ? `'${parentId}' in parents`
        : `'root' in parents`;
      const query = `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and ${parentClause} and trashed = false`;

      const searchRes = await fetchWithTimeout(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      if (searchRes.ok) {
        const data = await searchRes.json();
        if (Array.isArray(data.files) && data.files.length > 0) {
          const foundId = data.files[0].id;
          folderIdCache.set(cacheKey, foundId);
          return foundId;
        }
      } else {
        const err = await searchRes.text();
        console.warn("[GoogleDrive] Folder search notice:", searchRes.status, err);
      }

      const createRes = await fetchWithTimeout(
        "https://www.googleapis.com/drive/v3/files",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: cleanName,
            mimeType: "application/vnd.google-apps.folder",
            parents: parentId ? [parentId] : undefined,
          }),
        },
      );

      if (createRes.ok) {
        const folder = await createRes.json();
        folderIdCache.set(cacheKey, folder.id);
        return folder.id;
      } else {
        const err = await createRes.text();
        console.warn("[GoogleDrive] Folder create error:", createRes.status, err);
      }
    } catch (err) {
      console.warn("[GoogleDrive] Folder lookup/creation fallback:", err);
    }

    throw new Error(
      `Could not create or locate Google Drive folder "${cleanName}".`,
    );
  })();

  inFlightFolderPromises.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightFolderPromises.delete(cacheKey);
  }
}

/**
 * Finds or creates the dedicated "SMUCT UniCompanion - Course Hub" folder in student's drive.
 */
export async function getOrCreateUniCompanionFolder(
  accessToken: string,
  cacheNamespace: string = "default",
): Promise<string> {
  return getOrCreateFolder(accessToken, FOLDER_NAME, undefined, cacheNamespace);
}

/**
 * Finds or creates a nested folder hierarchy in Google Drive.
 */
export async function getOrCreateFolderPath(
  accessToken: string,
  pathSegments: string[],
  cacheNamespace: string = "default",
): Promise<string> {
  if (!pathSegments || pathSegments.length === 0) {
    return getOrCreateUniCompanionFolder(accessToken, cacheNamespace);
  }

  let currentParentId: string | undefined = undefined;
  for (const segment of pathSegments) {
    const cleanSegment = sanitizeFolderName(segment);
    if (!cleanSegment) continue;
    currentParentId = await getOrCreateFolder(
      accessToken,
      cleanSegment,
      currentParentId,
      cacheNamespace,
    );
  }

  return (
    currentParentId || getOrCreateUniCompanionFolder(accessToken, cacheNamespace)
  );
}

/**
 * Sets public view/download permissions on the file so classmates can access it.
 */
export async function setFilePublicPermissions(
  fileId: string,
  accessToken: string,
): Promise<{ webViewLink: string; webContentLink?: string }> {
  const permissionRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role: "reader",
        type: "anyone",
      }),
    },
  );
  if (!permissionRes.ok) {
    throw new Error(
      `Google Drive could not enable link access (${permissionRes.status}). Check your account's sharing settings.`,
    );
  }

  const fields = encodeURIComponent(
    "id,name,mimeType,size,webViewLink,webContentLink",
  );
  const fileRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${fileId}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!fileRes.ok) {
    throw new Error(
      `Google Drive could not verify the file link (${fileRes.status}).`,
    );
  }

  const fileData = await fileRes.json();
  return {
    webViewLink:
      fileData.webViewLink || `https://drive.google.com/file/d/${fileId}/view`,
    webContentLink:
      fileData.webContentLink ||
      `https://drive.google.com/uc?id=${fileId}&export=download`,
  };
}

export type DriveUploadPhase = "preparing" | "uploading" | "finalizing";

export interface DriveFileTransferProgress {
  phase: DriveUploadPhase;
  bytesSent: number;
  totalBytes: number;
  percent: number;
  message: string;
}

export function computeTransferPercent(
  phase: DriveUploadPhase,
  bytesSent: number,
  totalBytes: number,
): number {
  if (phase === "preparing") return 5;
  if (phase === "finalizing") return 96;
  if (!Number.isFinite(totalBytes) || totalBytes <= 0) return 12;
  const ratio = Math.max(0, Math.min(1, bytesSent / totalBytes));
  return 8 + Math.round(ratio * 86);
}

function parseDriveUploadError(status: number, bodyText: string): string {
  console.error("[GoogleDrive] Upload PUT Error:", status, bodyText);
  let parsedMessage = "";
  try {
    const errObj = JSON.parse(bodyText) as { error?: { message?: string } };
    parsedMessage = errObj.error?.message || "";
  } catch {
    // Non-JSON error response body
  }
  return parsedMessage
    ? `Google Drive API (${status}): ${parsedMessage}`
    : `Failed to upload file content to Google Drive (${status}).`;
}

async function uploadPayloadViaFetch(
  uploadUrl: string,
  uri: string,
  cleanMimeType: string,
  knownTotalBytes: number = 0,
  onTransferProgress?: (progress: DriveFileTransferProgress) => void,
): Promise<string> {
  const fileRes = await fetchWithTimeout(uri, {}, DRIVE_UPLOAD_TIMEOUT_MS);
  if (!fileRes.ok) {
    throw new Error("Could not read selected file for upload.");
  }
  const fileBlob = await fileRes.blob();
  const totalBytes = fileBlob.size > 0 ? fileBlob.size : knownTotalBytes;

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.timeout = DRIVE_UPLOAD_TIMEOUT_MS;
    xhr.setRequestHeader("Content-Type", cleanMimeType);

    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        const expected =
          event.lengthComputable && event.total > 0 ? event.total : totalBytes;
        const sent =
          expected > 0 ? Math.min(event.loaded, expected) : event.loaded;
        onTransferProgress?.({
          phase: "uploading",
          bytesSent: sent,
          totalBytes: expected,
          percent: computeTransferPercent("uploading", sent, expected),
          message: "Uploading to Google Drive...",
        });
      };
    }

    xhr.ontimeout = () => {
      reject(
        new Error(
          "Google Drive upload timed out. Please check your connection and try again.",
        ),
      );
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading file to Google Drive."));
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(parseDriveUploadError(xhr.status, xhr.responseText || "")));
        return;
      }
      try {
        const data = JSON.parse(xhr.responseText || "{}") as { id?: string };
        if (!data?.id) {
          reject(new Error("Google Drive did not return the uploaded file ID."));
          return;
        }
        resolve(data.id);
      } catch {
        reject(
          new Error("Could not parse file upload response from Google Drive."),
        );
      }
    };

    xhr.send(fileBlob);
  });
}

/**
 * Direct file upload to student's Google Drive via Resumable / Multipart API.
 * Uses zero server storage and zero Cloudinary quota.
 */
export async function uploadFileToGoogleDrive({
  appUserId,
  uri,
  name,
  mimeType,
  size,
  folderPath,
  onProgress,
  onTransferProgress,
}: {
  appUserId: string;
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
  folderPath?: string[];
  onProgress?: (text: string) => void;
  onTransferProgress?: (progress: DriveFileTransferProgress) => void;
}): Promise<GoogleDriveUploadedFile> {
  const accessToken = await ensureValidAccessToken(appUserId);

  const cleanMimeType = mimeType || "application/octet-stream";
  const cleanName = name || `document-${Date.now()}`;

  // Only send X-Upload-Content-Length when we know exact local byte count (web size or ExpoFile.size).
  let exactContentLength: number | undefined =
    Platform.OS === "web" && typeof size === "number" && size > 0
      ? size
      : undefined;
  let resolvedSize = size;
  if (Platform.OS !== "web") {
    try {
      const localSize = new ExpoFile(uri).size;
      if (typeof localSize === "number" && localSize > 0) {
        exactContentLength = localSize;
        resolvedSize = localSize;
      }
    } catch {
      // Ignore if URI size cannot be inspected synchronously; omit X-Upload-Content-Length.
    }
  }

  const totalBytesForProgress = resolvedSize ?? size ?? 0;
  onProgress?.("Locating Course Hub folder in Google Drive...");
  onTransferProgress?.({
    phase: "preparing",
    bytesSent: 0,
    totalBytes: totalBytesForProgress,
    percent: computeTransferPercent("preparing", 0, totalBytesForProgress),
    message: "Preparing Google Drive folder...",
  });

  const resolvedPath =
    folderPath && folderPath.length > 0 ? folderPath : [FOLDER_NAME];
  const folderId = await getOrCreateFolderPath(
    accessToken,
    resolvedPath,
    appUserId,
  );

  onProgress?.("Uploading directly to your Google Drive...");
  onTransferProgress?.({
    phase: "uploading",
    bytesSent: 0,
    totalBytes: totalBytesForProgress,
    percent: computeTransferPercent("uploading", 0, totalBytesForProgress),
    message: "Starting upload to Google Drive...",
  });

  // 1. Initialize Resumable Upload Session
  const initRes = await fetchWithTimeout(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": cleanMimeType,
        ...(exactContentLength && exactContentLength > 0
          ? { "X-Upload-Content-Length": String(exactContentLength) }
          : {}),
      },
      body: JSON.stringify({
        name: cleanName,
        parents: folderId === "root" ? undefined : [folderId],
      }),
    },
  );

  if (!initRes.ok) {
    const errorText = await initRes.text();
    console.error("[GoogleDrive] Upload Init Error:", initRes.status, errorText);
    let parsedMessage = "";
    try {
      const errObj = JSON.parse(errorText);
      parsedMessage = errObj.error?.message || "";
    } catch {}

    if (errorText.includes("storageQuotaExceeded")) {
      throw new Error(
        "Your Google Drive storage is full. Please free up space in your Google Drive.",
      );
    }
    throw new Error(
      parsedMessage
        ? `Google Drive API: ${parsedMessage}`
        : `Failed to initiate Drive upload (${initRes.status}): ${initRes.statusText}`,
    );
  }

  const uploadUrl = initRes.headers.get("Location");
  if (!uploadUrl) {
    throw new Error("Google Drive did not return an upload session URL.");
  }

  // 2. Upload file content to the session URL
  let uploadedFileId = "";

  if (Platform.OS === "web") {
    uploadedFileId = await uploadPayloadViaFetch(
      uploadUrl,
      uri,
      cleanMimeType,
      totalBytesForProgress,
      onTransferProgress,
    );
  } else {
    const abortController = new AbortController();
    let timedOut = false;
    let nativeUploadResult:
      | Awaited<ReturnType<UploadTask["uploadAsync"]>>
      | undefined;
    let nativeUploadError: unknown;

    try {
      const nativeFile = new ExpoFile(uri);
      const uploadTask = new UploadTask(nativeFile, uploadUrl, {
        httpMethod: "PUT",
        uploadType: UploadType.BINARY_CONTENT,
        headers: {
          "Content-Type": cleanMimeType,
        },
        signal: abortController.signal,
        onProgress: ({ bytesSent, totalBytes }) => {
          const expected =
            totalBytes > 0 ? totalBytes : totalBytesForProgress;
          const sent =
            expected > 0 ? Math.min(bytesSent, expected) : bytesSent;
          onTransferProgress?.({
            phase: "uploading",
            bytesSent: sent,
            totalBytes: expected,
            percent: computeTransferPercent("uploading", sent, expected),
            message: "Uploading to Google Drive...",
          });
        },
      });

      nativeUploadResult = await withTimeout(
        uploadTask.uploadAsync(),
        DRIVE_UPLOAD_TIMEOUT_MS,
        "Google Drive upload timed out. Please check your connection and try again.",
        () => {
          timedOut = true;
          abortController.abort();
        },
      );
    } catch (err) {
      nativeUploadError = err;
    }

    if (timedOut) {
      throw nativeUploadError instanceof Error
        ? nativeUploadError
        : new Error(
            "Google Drive upload timed out. Please check your connection and try again.",
          );
    }

    if (nativeUploadResult) {
      if (nativeUploadResult.status < 200 || nativeUploadResult.status >= 300) {
        throw new Error(
          parseDriveUploadError(
            nativeUploadResult.status,
            nativeUploadResult.body,
          ),
        );
      }

      try {
        const parsed = JSON.parse(nativeUploadResult.body) as { id?: string };
        uploadedFileId = parsed.id || "";
      } catch {
        throw new Error("Could not parse file upload response from Google Drive.");
      }
    } else {
      console.warn(
        "[GoogleDrive] Native UploadTask failed; falling back to XHR blob PUT:",
        nativeUploadError,
      );
      uploadedFileId = await uploadPayloadViaFetch(
        uploadUrl,
        uri,
        cleanMimeType,
        totalBytesForProgress,
        onTransferProgress,
      );
    }
  }

  if (!uploadedFileId) {
    throw new Error("Google Drive did not return the uploaded file ID.");
  }

  onProgress?.("Configuring link access...");
  onTransferProgress?.({
    phase: "finalizing",
    bytesSent: totalBytesForProgress,
    totalBytes: totalBytesForProgress,
    percent: computeTransferPercent(
      "finalizing",
      totalBytesForProgress,
      totalBytesForProgress,
    ),
    message: "Generating share link...",
  });
  let links: { webViewLink: string; webContentLink?: string } = {
    webViewLink: `https://drive.google.com/file/d/${uploadedFileId}/view`,
    webContentLink: `https://drive.google.com/uc?id=${uploadedFileId}&export=download`,
  };
  try {
    links = await setFilePublicPermissions(uploadedFileId, accessToken);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn("[GoogleDrive] Public link sharing restricted or failed:", message);
  }

  onTransferProgress?.({
    phase: "finalizing",
    bytesSent: totalBytesForProgress,
    totalBytes: totalBytesForProgress,
    percent: 100,
    message: "Upload complete",
  });

  return {
    id: uploadedFileId,
    name: cleanName,
    mimeType: cleanMimeType,
    size: resolvedSize ?? size,
    webViewLink: links.webViewLink,
    webContentLink: links.webContentLink,
  };
}

const GOOGLE_DRIVE_HOSTS = new Set([
  "drive.google.com",
  "docs.google.com",
  "drive.usercontent.google.com",
]);

export function extractGoogleDriveFileId(
  url?: string | null,
): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }

  if (!GOOGLE_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
    return undefined;
  }

  const pathMatch = parsed.pathname.match(
    /\/(?:file|document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/,
  );
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  const queryId = parsed.searchParams.get("id")?.trim();
  if (queryId && /^[a-zA-Z0-9_-]{10,}$/.test(queryId)) {
    return queryId;
  }

  return undefined;
}

export function extractGoogleDriveFileIds(
  urls: readonly (string | null | undefined)[],
): string[] {
  const seen = new Set<string>();
  for (const url of urls) {
    const id = extractGoogleDriveFileId(url);
    if (id) {
      seen.add(id);
    }
  }
  return Array.from(seen);
}

export function extractAttachmentDriveFileIds(
  attachments?: readonly { url?: string | null }[] | null,
): string[] {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return [];
  }
  return extractGoogleDriveFileIds(attachments.map((item) => item?.url));
}

export async function deleteGoogleDriveFile(
  fileId: string,
  accessToken: string,
): Promise<void> {
  const response = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
  if (!response.ok && response.status !== 404) {
    throw new Error(
      `Could not remove the Google Drive file (${response.status}).`,
    );
  }
}
