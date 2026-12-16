import { Platform } from "react-native";
import { File as ExpoFile, UploadTask, UploadType } from "expo-file-system";
import {
  DRIVE_UPLOAD_TIMEOUT_MS,
  GoogleDriveAuthError,
  clearDriveTokens,
  ensureValidAccessToken,
  fetchWithTimeout,
  onDriveAccountChange,
  withTimeout,
} from "./drive-auth";

const FOLDER_NAME = "SMUCT UniCompanion - Course Hub";

export interface GoogleDriveUploadedFile {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  webViewLink: string;
  webContentLink?: string;
  linkSharingRestricted?: boolean;
}

export type DriveUploadPhase = "preparing" | "uploading" | "finalizing";

export interface DriveFileTransferProgress {
  phase: DriveUploadPhase;
  bytesSent: number;
  totalBytes: number;
  percent: number;
  message: string;
}

export function sanitizeFolderName(name: string): string {
  if (!name) return "Untitled";
  const cleaned = name
    .replace(/[/\\?*:"<>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, 100) || "Untitled";
}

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

onDriveAccountChange(clearUserFolderCache);

export const DRIVE_STORAGE_FULL_MESSAGE =
  "Your Google Drive storage is full. Free up space in Google Drive or connect a different Google account.";

export function parseDriveApiError(
  status: number,
  bodyText: string,
  fallback: string,
): string {
  let parsedMessage = "";
  let hasStorageQuotaReason = bodyText.includes("storageQuotaExceeded");
  try {
    const errObj = JSON.parse(bodyText) as {
      error?: {
        message?: string;
        errors?: Array<{ reason?: string }>;
      };
    };
    parsedMessage = errObj.error?.message || "";
    if (
      Array.isArray(errObj.error?.errors) &&
      errObj.error.errors.some((item) => item?.reason === "storageQuotaExceeded")
    ) {
      hasStorageQuotaReason = true;
    }
  } catch {
    // Non-JSON error body
  }
  if (
    hasStorageQuotaReason ||
    parsedMessage.toLowerCase().includes("storage quota")
  ) {
    return DRIVE_STORAGE_FULL_MESSAGE;
  }
  return parsedMessage ? `Google Drive API (${status}): ${parsedMessage}` : fallback;
}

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
    const escapedName = cleanName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const safeParentId = parentId
      ? parentId.replace(/\\/g, "\\\\").replace(/'/g, "\\'")
      : "";
    const parentClause = safeParentId
      ? `'${safeParentId}' in parents`
      : `'root' in parents`;
    const query = `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and ${parentClause} and trashed = false`;

    const searchRes = await fetchWithTimeout(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );

    if (searchRes.status === 401) {
      throw new GoogleDriveAuthError(
        "Google Drive authorization expired while locating folder.",
      );
    }

    if (!searchRes.ok) {
      const errorText = await searchRes.text().catch(() => "");
      throw new Error(
        parseDriveApiError(
          searchRes.status,
          errorText,
          `Could not locate Google Drive folder "${cleanName}".`,
        ),
      );
    }

    const data = await searchRes.json();
    if (Array.isArray(data.files) && data.files.length > 0) {
      const foundId = data.files[0].id;
      folderIdCache.set(cacheKey, foundId);
      return foundId;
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

    if (createRes.status === 401) {
      throw new GoogleDriveAuthError(
        "Google Drive authorization expired while creating folder.",
      );
    }

    if (createRes.ok) {
      const folder = await createRes.json();
      folderIdCache.set(cacheKey, folder.id);
      return folder.id;
    }

    const errorText = await createRes.text().catch(() => "");
    throw new Error(
      parseDriveApiError(
        createRes.status,
        errorText,
        `Could not create or locate Google Drive folder "${cleanName}".`,
      ),
    );
  })();

  inFlightFolderPromises.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightFolderPromises.delete(cacheKey);
  }
}

export async function getOrCreateUniCompanionFolder(
  accessToken: string,
  cacheNamespace: string = "default",
): Promise<string> {
  return getOrCreateFolder(accessToken, FOLDER_NAME, undefined, cacheNamespace);
}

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

export async function setFilePublicPermissions(
  fileId: string,
  accessToken: string,
): Promise<{ webViewLink: string; webContentLink?: string }> {
  const encodedFileId = encodeURIComponent(fileId);
  const permissionRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${encodedFileId}/permissions`,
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
  if (permissionRes.status === 401) {
    throw new GoogleDriveAuthError(
      "Google Drive authorization expired while configuring link access.",
    );
  }
  if (!permissionRes.ok) {
    throw new Error(
      `Google Drive could not enable link access (${permissionRes.status}). Check your account's sharing settings.`,
    );
  }

  const fields = encodeURIComponent(
    "id,name,mimeType,size,webViewLink,webContentLink",
  );
  const fileRes = await fetchWithTimeout(
    `https://www.googleapis.com/drive/v3/files/${encodedFileId}?fields=${fields}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (fileRes.status === 401) {
    throw new GoogleDriveAuthError(
      "Google Drive authorization expired while verifying link access.",
    );
  }
  if (!fileRes.ok) {
    throw new Error(
      `Google Drive could not verify the file link (${fileRes.status}).`,
    );
  }

  const fileData = await fileRes.json();
  return {
    webViewLink:
      fileData.webViewLink || `https://drive.google.com/file/d/${encodedFileId}/view`,
    webContentLink:
      fileData.webContentLink ||
      `https://drive.google.com/uc?id=${encodedFileId}&export=download`,
  };
}

const MAX_BLOB_FALLBACK_BYTES = 15 * 1024 * 1024;
const NON_FALLBACK_UPLOAD_ERROR_REGEX =
  /timed out|timeout|aborted|network|offline|connection|econn|socket|dns|unreachable/i;

export function shouldFallbackToBlobUpload(
  err: unknown,
  totalBytes: number = 0,
): boolean {
  if (Number.isFinite(totalBytes) && totalBytes > MAX_BLOB_FALLBACK_BYTES) {
    return false;
  }
  const message =
    err instanceof Error ? `${err.name} ${err.message}` : String(err ?? "");
  if (NON_FALLBACK_UPLOAD_ERROR_REGEX.test(message)) {
    return false;
  }
  return true;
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
        reject(
          new Error(
            parseDriveApiError(
              xhr.status,
              xhr.responseText || "",
              `Failed to upload file content to Google Drive (${xhr.status}).`,
            ),
          ),
        );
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

async function initiateResumableSession(
  accessToken: string,
  cleanName: string,
  cleanMimeType: string,
  folderId: string,
  exactContentLength?: number,
): Promise<Response> {
  return fetchWithTimeout(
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
}

/**
 * Direct file upload to student's Google Drive via Resumable API.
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
  let accessToken = await ensureValidAccessToken(appUserId);

  const cleanMimeType = mimeType || "application/octet-stream";
  const cleanName = name || `document-${Date.now()}`;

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
      // Ignore if URI size cannot be inspected synchronously.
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
  let folderId: string;
  try {
    folderId = await getOrCreateFolderPath(accessToken, resolvedPath, appUserId);
  } catch (err) {
    if (err instanceof GoogleDriveAuthError) {
      accessToken = await ensureValidAccessToken(appUserId, {
        forceRefresh: true,
      });
      folderId = await getOrCreateFolderPath(accessToken, resolvedPath, appUserId);
    } else {
      throw err;
    }
  }

  onProgress?.("Uploading directly to your Google Drive...");
  onTransferProgress?.({
    phase: "uploading",
    bytesSent: 0,
    totalBytes: totalBytesForProgress,
    percent: computeTransferPercent("uploading", 0, totalBytesForProgress),
    message: "Starting upload to Google Drive...",
  });

  // 1. Initialize Resumable Upload Session (with one forced 401 refresh retry)
  let initRes = await initiateResumableSession(
    accessToken,
    cleanName,
    cleanMimeType,
    folderId,
    exactContentLength,
  );

  if (initRes.status === 401) {
    accessToken = await ensureValidAccessToken(appUserId, {
      forceRefresh: true,
    });
    folderId = await getOrCreateFolderPath(accessToken, resolvedPath, appUserId);
    initRes = await initiateResumableSession(
      accessToken,
      cleanName,
      cleanMimeType,
      folderId,
      exactContentLength,
    );
    if (initRes.status === 401) {
      await clearDriveTokens(appUserId).catch(() => {});
      throw new GoogleDriveAuthError(
        "Your Google Drive authorization expired. Please reconnect Google Drive.",
      );
    }
  }

  if (!initRes.ok) {
    const errorText = await initRes.text().catch(() => "");
    throw new Error(
      parseDriveApiError(
        initRes.status,
        errorText,
        `Failed to initiate Drive upload (${initRes.status}): ${initRes.statusText}`,
      ),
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
          parseDriveApiError(
            nativeUploadResult.status,
            nativeUploadResult.body,
            `Failed to upload file content to Google Drive (${nativeUploadResult.status}).`,
          ),
        );
      }

      try {
        const parsed = JSON.parse(nativeUploadResult.body) as { id?: string };
        uploadedFileId = parsed.id || "";
      } catch {
        throw new Error("Could not parse file upload response from Google Drive.");
      }
    } else if (shouldFallbackToBlobUpload(nativeUploadError, totalBytesForProgress)) {
      uploadedFileId = await uploadPayloadViaFetch(
        uploadUrl,
        uri,
        cleanMimeType,
        totalBytesForProgress,
        onTransferProgress,
      );
    } else {
      throw nativeUploadError instanceof Error && nativeUploadError.message
        ? nativeUploadError
        : new Error(
            "Failed to upload file to Google Drive. Please check your connection and try again.",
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
  let linkSharingRestricted = false;
  try {
    links = await setFilePublicPermissions(uploadedFileId, accessToken);
  } catch (err) {
    if (err instanceof GoogleDriveAuthError) {
      try {
        accessToken = await ensureValidAccessToken(appUserId, {
          forceRefresh: true,
        });
        links = await setFilePublicPermissions(uploadedFileId, accessToken);
      } catch {
        linkSharingRestricted = true;
      }
    } else {
      linkSharingRestricted = true;
    }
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
    linkSharingRestricted,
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
  if (response.status === 401) {
    throw new GoogleDriveAuthError(
      "Google Drive authorization expired while removing file.",
    );
  }
  if (!response.ok && response.status !== 404) {
    throw new Error(
      `Could not remove the Google Drive file (${response.status}).`,
    );
  }
}
