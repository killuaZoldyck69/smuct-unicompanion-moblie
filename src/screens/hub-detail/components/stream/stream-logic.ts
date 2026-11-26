export const MAX_ANNOUNCEMENT_PLAIN_LENGTH = 2000;
export const MAX_COMMENT_LENGTH = 500;
export const MAX_ANNOUNCEMENT_ATTACHMENTS = 5;

const HTML_ENTITY_MAP: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  ndash: "-",
  mdash: "-",
};

/**
 * Validates and normalizes user-entered URLs for announcement reference links.
 * Accepts http(s) URLs and bare domains with a host dot (auto-prefixed with https://).
 * Explicitly rejects javascript:, data:, file:, vbscript:, mailto:, and tel: URIs.
 */
export function normalizeSafeStreamUrl(raw?: string | null): string | null {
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
      !parsed.hostname.includes(".")
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Safely converts rich announcement HTML into a single-line plain preview snippet.
 */
export function stripHtmlToPlainPreview(
  raw?: string | null,
  maxLength: number = 120,
): string {
  if (!raw || typeof raw !== "string") return "";

  const withoutDangerousBlocks = raw
    .replace(/<(script|style|iframe|object|embed|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ");

  const decoded = withoutDangerousBlocks
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isNaN(code) ? "" : String.fromCharCode(code);
    })
    .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isNaN(code) ? "" : String.fromCharCode(code);
    })
    .replace(/&([a-zA-Z0-9]+);/g, (match, name: string) => {
      const key = name.toLowerCase();
      return key in HTML_ENTITY_MAP ? HTML_ENTITY_MAP[key] : match;
    })
    .replace(/\s+/g, " ")
    .trim();

  if (!decoded) return "";
  if (decoded.length <= maxLength) return decoded;
  return `${decoded.slice(0, maxLength).trimEnd()}...`;
}

export interface StreamPermissionsInput {
  myRole?: string | null;
  isTeacher?: boolean;
  isCR?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  currentUserId?: string | null;
  creatorId?: string | null;
}

export interface StreamPermissionsResult {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  effectiveIsCR: boolean;
  canPostAnnouncement: boolean;
  canEditAnnouncement: boolean;
  canDeleteAnnouncement: boolean;
  canAddComment: boolean;
  canReplyToComment: boolean;
}

/**
 * Resolves Course Hub Stream permissions aligned with API rules, archived locks, and Admin read-only mode.
 */
export function resolveStreamPermissions(
  input: StreamPermissionsInput,
): StreamPermissionsResult {
  const normalizedRole = (input.myRole || "").toUpperCase();
  const isAdmin = Boolean(input.isAdmin || normalizedRole === "ADMIN");
  const isArchived = Boolean(input.isArchived);
  const isReadOnly = isArchived || isAdmin;

  const effectiveIsTeacher =
    !isAdmin && Boolean(input.isTeacher || normalizedRole === "TEACHER");
  const effectiveIsCR =
    !isAdmin && Boolean(input.isCR || normalizedRole === "CR");

  const isAuthor = Boolean(
    input.currentUserId &&
      input.creatorId &&
      input.currentUserId === input.creatorId,
  );

  if (isReadOnly) {
    return {
      isReadOnly: true,
      effectiveIsTeacher,
      effectiveIsCR,
      canPostAnnouncement: false,
      canEditAnnouncement: false,
      canDeleteAnnouncement: false,
      canAddComment: false,
      canReplyToComment: false,
    };
  }

  return {
    isReadOnly: false,
    effectiveIsTeacher,
    effectiveIsCR,
    canPostAnnouncement: effectiveIsTeacher || effectiveIsCR,
    canEditAnnouncement: effectiveIsTeacher || (effectiveIsCR && isAuthor),
    canDeleteAnnouncement: effectiveIsTeacher || (effectiveIsCR && isAuthor),
    canAddComment: true,
    canReplyToComment: effectiveIsTeacher || effectiveIsCR,
  };
}

export interface CommentPermissionsInput {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  canReplyToComment: boolean;
  currentUserId?: string | null;
  commentAuthorId?: string | null;
}

export interface CommentPermissionsResult {
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

/**
 * Resolves per-comment action visibility: Teachers moderate any comment; authors edit/delete their own.
 */
export function resolveCommentPermissions(
  input: CommentPermissionsInput,
): CommentPermissionsResult {
  if (input.isReadOnly) {
    return { canReply: false, canEdit: false, canDelete: false };
  }

  const isCommentAuthor = Boolean(
    input.currentUserId &&
      input.commentAuthorId &&
      input.currentUserId === input.commentAuthorId,
  );

  return {
    canReply: input.canReplyToComment,
    canEdit: isCommentAuthor,
    canDelete: isCommentAuthor || input.effectiveIsTeacher,
  };
}

interface HttpErrorLike {
  message?: string;
  response?: {
    status?: number;
    data?: { message?: string; error?: string };
  };
}

/**
 * Maps Stream query failures to actionable user-facing retry copy.
 */
export function classifyStreamError(
  error: unknown,
  isOffline: boolean = false,
): { title: string; message: string } {
  if (isOffline) {
    return {
      title: "You are offline",
      message: "Connect to the internet to load course announcements.",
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
        "You must be an active member of this Course Hub to view announcements.",
    };
  }

  if (status === 404) {
    return {
      title: "Course Hub Not Found",
      message: "This Course Hub is no longer available.",
    };
  }

  return {
    title: "Could not load announcements",
    message:
      serverMessage || "Something went wrong while loading the stream feed.",
  };
}
