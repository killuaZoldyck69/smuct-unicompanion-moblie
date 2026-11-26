import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system/legacy";
import { FileSystemUploadType } from "expo-file-system/legacy";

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

const SECURE_STORE_KEY_PREFIX = "smuct_unicompanion_google_drive_tokens_v2";
const LEGACY_SECURE_STORE_KEY = "smuct_unicompanion_google_drive_tokens_v1";
const FOLDER_NAME = "SMUCT UniCompanion - Course Hub";
export const GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS = 30_000;
const GOOGLE_DRIVE_HTTP_TIMEOUT_MS = 25_000;
export const DRIVE_UPLOAD_TIMEOUT_MS = 120_000;

const memoryTokens = new Map<string, GoogleDriveTokens>();
const inFlightTokenChecks = new Map<string, Promise<string>>();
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
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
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

/**
 * Returns the configured Google OAuth Client ID.
 * Priority: Environment variable EXPO_PUBLIC_GOOGLE_CLIENT_ID -> Empty
 */
export function getGoogleClientId(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || "";
}

/**
 * Retrieves stored Google Drive tokens securely.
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
    if (!raw) return null;
    const stored = JSON.parse(raw) as GoogleDriveTokens;
    return stored.appUserId === userId ? stored : null;
  } catch (err) {
    console.warn("[GoogleDrive] Failed to read stored tokens:", err);
    throw new Error("Could not read the saved Google Drive connection.");
  }
}

/**
 * Persists Google Drive tokens securely.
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
 * Clears stored Google Drive tokens on disconnect.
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
 * Checks if the user has an active Google Drive connection.
 */
export async function isGoogleDriveConnected(appUserId: string): Promise<boolean> {
  const tokens = await getStoredDriveTokens(appUserId);
  return Boolean(
    tokens?.accessToken &&
      tokens.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
  );
}

/**
 * Fetches user identity details (email, name, picture) using the access token.
 */
async function fetchGoogleUserInfo(accessToken: string): Promise<{
  email?: string;
  name?: string;
  picture?: string;
}> {
  try {
    const res = await fetchWithTimeout(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) return {};
    return await res.json();
  } catch {
    return {};
  }
}

/**
 * Resolves the appropriate OAuth Redirect URI based on runtime platform.
 * - Web: current window origin (e.g. http://localhost:8081).
 *   Note: Google strictly disallows raw private IPs (e.g. 192.168.x.x) in OAuth redirect URIs.
 * - Native: smuct-unicompanion://oauth/google-drive (configured in app.json scheme)
 */
export function getRedirectUri(): string {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location) {
      // Check if user is using an IP address (like 192.168.0.104)
      if (/^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)) {
        const port = window.location.port ? `:${window.location.port}` : ":8081";
        return `http://localhost${port}`;
      }
      return window.location.origin;
    }
    return "http://localhost:8081";
  }

  // Native mobile app scheme
  return "smuct-unicompanion://oauth/google-drive";
}

/**
 * Initiates the Google OAuth 2.0 flow for Google Drive with scope `drive.file`.
 * Scope `drive.file` only grants permission to files created by this app (0 CASA costs).
 */
export async function connectGoogleDrive(
  appUserId: string,
): Promise<GoogleDriveTokens> {
  const userId = requireAppUserId(appUserId);
  const clientId = getGoogleClientId();

  if (!clientId) {
    throw new Error(
      "Google Client ID is missing. Please add EXPO_PUBLIC_GOOGLE_CLIENT_ID to your environment variables."
    );
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (/^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)) {
      const port = window.location.port ? `:${window.location.port}` : ":8081";
      const localhostUrl = `http://localhost${port}${window.location.pathname}${window.location.search}`;
      throw new Error(
        `Google OAuth rejects raw IP addresses like "${window.location.hostname}". Please open the app in your browser at: ${localhostUrl}`
      );
    }
  }

  const redirectUri = getRedirectUri();
  const scope = encodeURIComponent(
    "https://www.googleapis.com/auth/drive.file email profile openid"
  );
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Secure random generation is unavailable on this device.");
  }
  const stateBytes = cryptoApi.getRandomValues(new Uint8Array(32));
  const state = Array.from(stateBytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

  const authUrl =
    `https://accounts.google.com/o/oauth2/v2/auth?` +
    `client_id=${encodeURIComponent(clientId)}&` +
    `redirect_uri=${encodeURIComponent(redirectUri)}&` +
    `response_type=token&` +
    `scope=${scope}&` +
    `state=${encodeURIComponent(state)}&` +
    `prompt=consent&` +
    `include_granted_scopes=true`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

  if (result.type !== "success" || !result.url) {
    throw new Error("Google Drive authentication was cancelled or failed.");
  }

  // Parse hash parameters from redirect url
  const [urlWithoutHash, hash = ""] = result.url.split("#", 2);
  const query = urlWithoutHash.split("?")[1] || "";
  const params = new URLSearchParams(hash || query);

  if (params.get("state") !== state) {
    throw new Error(
      "Google Drive authentication could not be verified. Please try again.",
    );
  }

  const accessToken = params.get("access_token");
  const expiresIn = params.get("expires_in");

  if (!accessToken) {
    const errorDesc = params.get("error_description") || params.get("error");
    throw new Error(errorDesc || "No access token received from Google.");
  }

  const expiresInSec = expiresIn ? parseInt(expiresIn, 10) : 3600;
  const expiresAt = Date.now() + expiresInSec * 1000;

  // Retrieve user profile metadata for display
  const userInfo = await fetchGoogleUserInfo(accessToken);

  const tokens: GoogleDriveTokens = {
    appUserId: userId,
    accessToken,
    expiresAt,
    email: userInfo.email,
    name: userInfo.name,
    avatarUrl: userInfo.picture,
  };

  await saveDriveTokens(userId, tokens);
  return tokens;
}

/**
 * Ensures the access token is currently valid, refreshing if needed.
 */
export async function ensureValidAccessToken(appUserId: string): Promise<string> {
  const userId = requireAppUserId(appUserId);
  const existingPromise = inFlightTokenChecks.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const validationPromise = (async () => {
    const tokens = await getStoredDriveTokens(userId);
    if (!tokens?.accessToken) {
      throw new Error("Google Drive is not connected. Please connect your Drive.");
    }

    // If token is valid for more than the expiry buffer, return immediately
    if (tokens.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS) {
      return tokens.accessToken;
    }

    // If expired and refresh token is available, attempt silent refresh
    if (tokens.refreshToken) {
      try {
        const clientId = getGoogleClientId();
        const res = await fetchWithTimeout("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            grant_type: "refresh_token",
            refresh_token: tokens.refreshToken,
          }).toString(),
        });

        if (res.ok) {
          const data = await res.json();
          const newTokens: GoogleDriveTokens = {
            ...tokens,
            accessToken: data.access_token,
            expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
          };
          await saveDriveTokens(userId, newTokens);
          return newTokens.accessToken;
        }
      } catch (err) {
        console.warn("[GoogleDrive] Silent refresh failed:", err);
      }
    }

    await clearDriveTokens(userId);
    throw new Error(
      "Your Google Drive connection expired. Please reconnect and try again.",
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
      // 1. Search for existing folder
      const escapedName = cleanName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      const parentClause = parentId ? `'${parentId}' in parents` : `'root' in parents`;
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

      // 2. Create folder if not found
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

    throw new Error(`Could not create or locate Google Drive folder "${cleanName}".`);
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
 * Example pathSegments: ["SMUCT UniCompanion - Course Hub", "CSE101 - Intro", "Classwork", "Assignment 1"]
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

  return currentParentId || getOrCreateUniCompanionFolder(accessToken, cacheNamespace);
}

/**
 * Sets public view/download permissions on the file so classmates can access it.
 */
export async function setFilePublicPermissions(
  fileId: string,
  accessToken: string
): Promise<{ webViewLink: string; webContentLink?: string }> {
  // Set permission to anyone with link as reader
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

  // Query publicly accessible links
  const fields = encodeURIComponent("id,name,mimeType,size,webViewLink,webContentLink");
  const fileRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${fileId}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!fileRes.ok) {
    throw new Error(`Google Drive could not verify the file link (${fileRes.status}).`);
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
}: {
  appUserId: string;
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
  folderPath?: string[];
  onProgress?: (text: string) => void;
}): Promise<GoogleDriveUploadedFile> {
  const accessToken = await ensureValidAccessToken(appUserId);

  onProgress?.("Locating Course Hub folder in Google Drive...");
  const resolvedPath =
    folderPath && folderPath.length > 0 ? folderPath : [FOLDER_NAME];
  const folderId = await getOrCreateFolderPath(
    accessToken,
    resolvedPath,
    appUserId,
  );

  const cleanMimeType = mimeType || "application/octet-stream";
  const cleanName = name || `document-${Date.now()}`;

  let resolvedSize = size;
  if (!resolvedSize && Platform.OS !== "web") {
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (fileInfo.exists && typeof (fileInfo as any).size === "number") {
        resolvedSize = (fileInfo as any).size;
      }
    } catch {}
  }

  onProgress?.("Uploading directly to your Google Drive...");

  // 1. Initialize Resumable Upload Session
  const initRes = await fetchWithTimeout(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": cleanMimeType,
        ...(resolvedSize ? { "X-Upload-Content-Length": String(resolvedSize) } : {}),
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
        "Your Google Drive storage is full. Please free up space in your Google Drive."
      );
    }
    throw new Error(
      parsedMessage
        ? `Google Drive API: ${parsedMessage}`
        : `Failed to initiate Drive upload (${initRes.status}): ${initRes.statusText}`
    );
  }

  const uploadUrl = initRes.headers.get("Location");
  if (!uploadUrl) {
    throw new Error("Google Drive did not return an upload session URL.");
  }

  // 2. Upload file content to the session URL
  let uploadedFileId = "";

  if (Platform.OS === "web") {
    const fileRes = await fetchWithTimeout(uri, {}, DRIVE_UPLOAD_TIMEOUT_MS);
    const fileBlob = await fileRes.blob();
    const uploadRes = await fetchWithTimeout(
      uploadUrl,
      {
        method: "PUT",
        headers: {
          "Content-Type": cleanMimeType,
          ...(resolvedSize ? { "Content-Range": `bytes 0-${resolvedSize - 1}/${resolvedSize}` } : {}),
        },
        body: fileBlob,
      },
      DRIVE_UPLOAD_TIMEOUT_MS,
    );
    if (!uploadRes.ok) {
      throw new Error("Failed to send file payload to Google Drive.");
    }
    const data = await uploadRes.json();
    uploadedFileId = data.id;
  } else {
    // Native Mobile: Upload efficiently via FileSystem.uploadAsync with hard timeout guard
    const uploadHeaders: Record<string, string> = {
      "Content-Type": cleanMimeType,
    };
    if (resolvedSize && resolvedSize > 0) {
      uploadHeaders["Content-Range"] = `bytes 0-${resolvedSize - 1}/${resolvedSize}`;
    }

    const uploadRes = await withTimeout(
      FileSystem.uploadAsync(uploadUrl, uri, {
        httpMethod: "PUT",
        uploadType: FileSystemUploadType.BINARY_CONTENT,
        headers: uploadHeaders,
      }),
      DRIVE_UPLOAD_TIMEOUT_MS,
      "Google Drive upload timed out. Please check your connection and try again.",
    );

    if (uploadRes.status < 200 || uploadRes.status >= 300) {
      throw new Error(`Failed to upload file content to Google Drive (${uploadRes.status}).`);
    }

    try {
      const parsed = JSON.parse(uploadRes.body);
      uploadedFileId = parsed.id;
    } catch {
      throw new Error("Could not parse file upload response from Google Drive.");
    }
  }

  if (!uploadedFileId) {
    throw new Error("Google Drive did not return the uploaded file ID.");
  }

  onProgress?.("Configuring link access...");
  let links: { webViewLink: string; webContentLink?: string } = {
    webViewLink: `https://drive.google.com/file/d/${uploadedFileId}/view`,
    webContentLink: `https://drive.google.com/uc?id=${uploadedFileId}&export=download`,
  };
  try {
    links = await setFilePublicPermissions(uploadedFileId, accessToken);
  } catch (err: any) {
    console.warn("[GoogleDrive] Public link sharing restricted or failed:", err?.message || err);
    // Keep uploaded file link intact even if domain policies forbid external public reader role
  }

  return {
    id: uploadedFileId,
    name: cleanName,
    mimeType: cleanMimeType,
    size,
    webViewLink: links.webViewLink,
    webContentLink: links.webContentLink,
  };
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
    throw new Error(`Could not remove the Google Drive file (${response.status}).`);
  }
}
