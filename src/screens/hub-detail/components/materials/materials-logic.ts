export const MAX_MATERIAL_TITLE_LENGTH = 200;
export const MAX_MATERIAL_DESCRIPTION_LENGTH = 2000;
export const MAX_MATERIAL_LINK_TITLE_LENGTH = 200;
export const MAX_MATERIAL_ATTACHMENTS = 10;
export const MAX_MATERIAL_LINKS = 10;
export const MAX_RESOURCE_FILE_SIZE_BYTES = 2_147_483_647;

const PRIVATE_OR_LOCAL_IPV4_RE =
  /^(?:0\.0\.0\.0|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[0-1])\.\d+\.\d+|100\.(?:6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\.\d+\.\d+)$/;

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !clean ||
    clean === "localhost" ||
    clean.endsWith(".localhost") ||
    clean.endsWith(".local") ||
    clean.endsWith(".internal")
  ) {
    return true;
  }
  if (PRIVATE_OR_LOCAL_IPV4_RE.test(clean)) {
    return true;
  }
  return (
    clean === "::1" ||
    clean === "::" ||
    clean.startsWith("fe80:") ||
    clean.startsWith("fc") ||
    clean.startsWith("fd")
  );
}

/**
 * Validates and normalizes resource URLs to strict http:// or https://.
 * Bare domains with a host dot are auto-prefixed with https://.
 * Rejects javascript:, data:, file:, vbscript:, mailto:, tel:, spaces, and private/local hosts.
 */
export function normalizeSafeMaterialUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  let candidate = trimmed;

  if (hasScheme) {
    if (!/^https?:\/\//i.test(trimmed)) {
      return null;
    }
  } else {
    if (!trimmed.includes(".") || trimmed.startsWith("/")) {
      return null;
    }
    candidate = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname ||
      !parsed.hostname.includes(".") ||
      isPrivateOrLocalHostname(parsed.hostname)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface MaterialPermissionsInput {
  myRole?: string | null;
  isTeacher?: boolean;
  isCR?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
}

export interface MaterialPermissionsResult {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  effectiveIsCR: boolean;
  canUploadOfficial: boolean;
  canUploadStudentResource: boolean;
}

/**
 * Resolves Course Hub Materials upload permissions aligned with API RBAC,
 * Admin read-only mode, and archived hub read-only locks.
 */
export function resolveMaterialPermissions(
  input: MaterialPermissionsInput,
): MaterialPermissionsResult {
  const normalizedRole = (input.myRole || "").toUpperCase();
  const isAdmin = Boolean(input.isAdmin || normalizedRole === "ADMIN");
  const isArchived = Boolean(input.isArchived);
  const isReadOnly = isArchived || isAdmin;

  const effectiveIsTeacher =
    !isAdmin && Boolean(input.isTeacher || normalizedRole === "TEACHER");
  const effectiveIsCR =
    !isAdmin && Boolean(input.isCR || normalizedRole === "CR");

  if (isReadOnly) {
    return {
      isReadOnly: true,
      effectiveIsTeacher,
      effectiveIsCR,
      canUploadOfficial: false,
      canUploadStudentResource: false,
    };
  }

  return {
    isReadOnly: false,
    effectiveIsTeacher,
    effectiveIsCR,
    canUploadOfficial: effectiveIsTeacher || effectiveIsCR,
    canUploadStudentResource: true,
  };
}

export interface MaterialDeletePermissionInput {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  effectiveIsCR: boolean;
  currentUserId?: string | null;
  uploaderId?: string | null;
  isStudentNote: boolean;
}

/**
 * Option A Deletion Matrix:
 * - Archived / Admin read-only -> false
 * - TEACHER -> any material
 * - CR -> own official materials OR any student-shared resource
 * - STUDENT -> own student-shared resources only
 */
export function canDeleteMaterialItem(
  input: MaterialDeletePermissionInput,
): boolean {
  if (input.isReadOnly) return false;
  const isUploader = Boolean(
    input.currentUserId &&
      input.uploaderId &&
      input.currentUserId === input.uploaderId,
  );

  if (input.effectiveIsTeacher) {
    return true;
  }
  if (input.effectiveIsCR) {
    return Boolean(input.isStudentNote || isUploader);
  }
  return Boolean(input.isStudentNote && isUploader);
}

interface HttpErrorLike {
  message?: string;
  response?: {
    status?: number;
    data?: { message?: string; error?: string };
  };
}

/**
 * Maps resource list query errors to actionable retry messages.
 */
export function classifyMaterialsError(
  error: unknown,
  isOffline: boolean = false,
): { title: string; message: string } {
  if (isOffline) {
    return {
      title: "You are offline",
      message: "Connect to the internet to load course materials.",
    };
  }

  const err = (error && typeof error === "object" ? error : {}) as HttpErrorLike;
  const status = err.response?.status;
  const serverMessage =
    (typeof err.response?.data?.message === "string" &&
      err.response.data.message.trim()) ||
    (typeof err.response?.data?.error === "string" &&
      err.response.data.error.trim()) ||
    (typeof err.message === "string" && err.message.trim()) ||
    "";

  if (status === 403) {
    return {
      title: "Access Restricted",
      message:
        serverMessage ||
        "You must be an active member of this Course Hub to view materials.",
    };
  }

  if (status === 404) {
    return {
      title: "Course Hub Not Found",
      message: "This Course Hub is no longer available.",
    };
  }

  return {
    title: "Could not load materials",
    message:
      serverMessage || "Something went wrong while loading course resources.",
  };
}
