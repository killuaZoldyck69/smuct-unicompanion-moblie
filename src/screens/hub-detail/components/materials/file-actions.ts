import { Platform, Linking } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as WebBrowser from "expo-web-browser";
import Toast from "react-native-toast-message";
import { isPrivateOrLocalHostname } from "./materials-logic";

const MIME_MAP: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  csv: "text/csv",
  zip: "application/zip",
  rar: "application/x-rar-compressed",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  mp3: "audio/mpeg",
  json: "application/json",
  js: "text/javascript",
  ts: "text/typescript",
  py: "text/x-python",
};

const UTI_MAP: Record<string, string> = {
  pdf: "com.adobe.pdf",
  doc: "com.microsoft.word.doc",
  docx: "org.openxmlformats.wordprocessingml.document",
  ppt: "com.microsoft.powerpoint.ppt",
  pptx: "org.openxmlformats.presentationml.presentation",
  xls: "com.microsoft.excel.xls",
  xlsx: "org.openxmlformats.spreadsheetml.sheet",
  zip: "public.zip-archive",
  png: "public.png",
  jpg: "public.jpeg",
  jpeg: "public.jpeg",
  txt: "public.plain-text",
};

/**
 * Ensures URL is a safe http(s) resource link; rejects javascript:/data:/file: schemes.
 */
export function sanitizeUrl(url?: string): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return "";

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  let candidate = trimmed;

  if (hasScheme) {
    if (!/^https?:\/\//i.test(trimmed)) {
      return "";
    }
    if (candidate.startsWith("http://")) {
      candidate = "https://" + candidate.slice(7);
    }
  } else {
    if (!trimmed.includes(".") || trimmed.startsWith("/")) {
      return "";
    }
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname ||
      isPrivateOrLocalHostname(parsed.hostname)
    ) {
      return "";
    }
    return parsed.toString();
  } catch {
    return "";
  }
}

/**
 * Extracts or derives the file extension from filename, url, or fallback
 */
export function getFileExtension(fileName?: string, url?: string): string {
  if (fileName && fileName.includes(".")) {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext && ext.length <= 5) return ext;
  }
  if (url) {
    const cleanUrl = url.split("?")[0].split("#")[0];
    const parts = cleanUrl.split("/");
    const lastPart = parts[parts.length - 1];
    if (lastPart.includes(".")) {
      const ext = lastPart.split(".").pop()?.toLowerCase();
      if (ext && ext.length <= 5) return ext;
    }
  }
  return "";
}

/**
 * Generates a clean, valid local filename with proper extension
 */
export function getSafeFilename(
  fileName?: string,
  url?: string,
  fallbackType?: string
): string {
  let name = (fileName || "").trim();
  const ext = getFileExtension(name, url) || (fallbackType || "").toLowerCase() || "pdf";

  if (!name) {
    if (url) {
      const cleanUrl = url.split("?")[0].split("#")[0];
      const last = cleanUrl.split("/").pop();
      if (last && last.trim()) {
        try {
          name = decodeURIComponent(last);
        } catch {
          name = last;
        }
      }
    }
  }

  if (!name) {
    name = `document_${Date.now()}`;
  }

  // Remove invalid filesystem characters
  name = name.replace(/[/\\?%*:|"<>]/g, "_").replace(/\s+/g, "_");

  // Ensure it ends with the proper extension
  if (!name.toLowerCase().endsWith(`.${ext}`)) {
    name = `${name}.${ext}`;
  }

  return name;
}

export function getMimeType(fileName: string): string {
  const ext = getFileExtension(fileName);
  return MIME_MAP[ext] || "application/octet-stream";
}

export function isOfficeDocument(fileName?: string, url?: string): boolean {
  const ext = getFileExtension(fileName, url);
  return ["ppt", "pptx", "doc", "docx", "xls", "xlsx", "csv"].includes(ext);
}

export function isPdf(fileName?: string, url?: string): boolean {
  const ext = getFileExtension(fileName, url);
  return ext === "pdf";
}

export function hashUrlForCacheKey(url: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < url.length; i += 1) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function isGoogleDriveOrDocsUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === "drive.google.com" || hostname === "docs.google.com";
  } catch {
    return false;
  }
}

/**
 * Downloads a file to device cache and presents the native Save / Share dialog.
 * This works on both Android and iOS, allowing users to save to Downloads, Drive, or open in apps.
 */
export async function downloadAndSaveDocument(
  url: string,
  fileName?: string,
  fallbackType?: string,
  allowFallback: boolean = true,
): Promise<boolean> {
  const safeUrl = sanitizeUrl(url);
  if (!safeUrl) {
    Toast.show({
      type: "error",
      text1: "Invalid Document Link",
      text2: "The requested file or resource link is missing or invalid.",
      visibilityTime: 3500,
    });
    return false;
  }

  const safeName = getSafeFilename(fileName, safeUrl, fallbackType);

  // Web platform fallback
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") {
        const anchor = document.createElement("a");
        anchor.href = safeUrl;
        anchor.download = safeName;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        Toast.show({
          type: "success",
          text1: "Download Started",
          text2: safeName,
        });
        return true;
      }
    } catch {
      Linking.openURL(safeUrl).catch(() => {});
      return false;
    }
  }

  try {
    const baseDir =
      FileSystem.cacheDirectory ?? FileSystem.documentDirectory ?? "";
    const localUri = `${baseDir}${hashUrlForCacheKey(safeUrl)}_${safeName}`;

    // Check if already downloaded and valid
    try {
      const info = await FileSystem.getInfoAsync(localUri);
      if (info.exists && "size" in info && typeof info.size === "number" && info.size > 0) {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          const ext = getFileExtension(safeName);
          await Sharing.shareAsync(localUri, {
            mimeType: getMimeType(safeName),
            dialogTitle: `Save or Open ${safeName}`,
            UTI: UTI_MAP[ext],
          });
        }
        Toast.show({
          type: "success",
          text1: "Document Ready",
          text2: `Opened cached copy of ${safeName}.`,
          visibilityTime: 2500,
        });
        return true;
      }
    } catch {
      // Not cached yet, proceed to download
    }

    Toast.show({
      type: "info",
      text1: "Downloading Document...",
      text2: `${safeName} — saving to your device.`,
      visibilityTime: 3000,
    });

    const downloadRes = await FileSystem.downloadAsync(safeUrl, localUri);

    if (
      downloadRes &&
      downloadRes.status >= 200 &&
      downloadRes.status < 300 &&
      downloadRes.uri
    ) {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        const ext = getFileExtension(safeName);
        await Sharing.shareAsync(downloadRes.uri, {
          mimeType: getMimeType(safeName),
          dialogTitle: `Save or Open ${safeName}`,
          UTI: UTI_MAP[ext],
        });
      }
      Toast.show({
        type: "success",
        text1: "Download Complete",
        text2: `"${safeName}" saved. Choose where to store or view.`,
        visibilityTime: 3500,
      });
      return true;
    }

    await FileSystem.deleteAsync(localUri, { idempotent: true }).catch(() => {});
    throw new Error(`Download responded with status ${downloadRes?.status}`);
  } catch {
    if (!allowFallback) {
      Toast.show({
        type: "error",
        text1: "Download Failed",
        text2: "Could not download or open this document.",
        visibilityTime: 3500,
      });
      return false;
    }
    Toast.show({
      type: "error",
      text1: "Direct Download Failed",
      text2: "Opening document preview in browser instead...",
      visibilityTime: 3500,
    });
    return openDocumentOrLink(safeUrl, safeName, false, false);
  }
}

/**
 * Smart file / link opener that prevents "link not reachable" errors:
 * - Opens Drive/Docs and explicit links directly in in-app browser
 * - Uses Google Docs Viewer only for non-Drive Office documents (.ppt, .doc, .xls)
 * - Falls back to downloadAndSaveDocument without mutual recursion
 */
export async function openDocumentOrLink(
  url: string,
  fileName?: string,
  isExplicitLink?: boolean,
  allowFallback: boolean = true,
): Promise<boolean> {
  const safeUrl = sanitizeUrl(url);
  if (!safeUrl) {
    Toast.show({
      type: "error",
      text1: "Invalid Resource Link",
      text2: "The document or web link could not be opened.",
      visibilityTime: 3500,
    });
    return false;
  }

  // Google Drive / Docs links and explicit links render natively in in-app browser
  if (isExplicitLink || isGoogleDriveOrDocsUrl(safeUrl)) {
    try {
      await WebBrowser.openBrowserAsync(safeUrl);
      return true;
    } catch {
      await Linking.openURL(safeUrl).catch(() => {});
      return true;
    }
  }

  // Office documents from non-Drive hosts use Google Docs Viewer
  if (isOfficeDocument(fileName, safeUrl)) {
    const googleDocsViewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(
      safeUrl,
    )}&embedded=true`;

    try {
      await WebBrowser.openBrowserAsync(googleDocsViewerUrl);
      return true;
    } catch {
      if (!allowFallback) return false;
      return downloadAndSaveDocument(safeUrl, fileName, undefined, false);
    }
  }

  // For PDF and other documents: try in-app browser first
  try {
    await WebBrowser.openBrowserAsync(safeUrl);
    return true;
  } catch {
    if (isPdf(fileName, safeUrl)) {
      try {
        const googleDocsViewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(
          safeUrl,
        )}&embedded=true`;
        await WebBrowser.openBrowserAsync(googleDocsViewerUrl);
        return true;
      } catch {
        if (!allowFallback) return false;
        return downloadAndSaveDocument(safeUrl, fileName, undefined, false);
      }
    }

    try {
      await Linking.openURL(safeUrl);
      return true;
    } catch {
      if (!allowFallback) return false;
      return downloadAndSaveDocument(safeUrl, fileName, undefined, false);
    }
  }
}
