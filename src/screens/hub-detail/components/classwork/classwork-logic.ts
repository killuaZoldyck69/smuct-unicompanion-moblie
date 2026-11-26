export const MAX_CLASSWORK_TITLE_LENGTH = 200;
export const MAX_CLASSWORK_DESCRIPTION_LENGTH = 5000;
export const MAX_CLASSWORK_TOTAL_MARKS = 10000;
export const MAX_CLASSWORK_ATTACHMENTS = 10;
export const MAX_CLASSWORK_LINKS = 10;
export const MAX_SUBMISSION_ATTACHMENTS = 10;
export const MAX_SUBMISSION_LINKS = 10;
export const MAX_SUBMISSION_CONTENT_LENGTH = 5000;
export const MAX_GRADE_FEEDBACK_LENGTH = 2000;
export const MAX_BULK_GRADE_ENTRIES = 300;

/**
 * Validates and normalizes coursework/submission URLs to strict http:// or https://.
 * Bare dotted domains are auto-prefixed with https://.
 * Rejects javascript:, data:, file:, vbscript:, mailto:, tel:, and whitespace.
 */
export function normalizeSafeClassworkUrl(raw?: string | null): string | null {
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
 * Sanitizes decimal mark input allowing digits and at most one decimal point.
 */
export function sanitizeMarksInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const firstDotIndex = cleaned.indexOf(".");
  if (firstDotIndex === -1) return cleaned;
  const beforeDot = cleaned.slice(0, firstDotIndex + 1);
  const afterDot = cleaned.slice(firstDotIndex + 1).replace(/\./g, "");
  return `${beforeDot}${afterDot}`;
}

/**
 * Parses and validates assessment total marks (must be finite > 0 and <= MAX_CLASSWORK_TOTAL_MARKS).
 */
export function parseValidTotalMarks(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isFinite(parsed) ||
    parsed <= 0 ||
    parsed > MAX_CLASSWORK_TOTAL_MARKS
  ) {
    return null;
  }
  return parsed;
}

/**
 * Parses and validates a student's grade marks against assessment totalMarks.
 */
export function parseValidGradeMarks(
  raw: string,
  totalMarks: number,
): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > totalMarks) {
    return null;
  }
  return parsed;
}

export interface ClassworkPermissionsInput {
  myRole?: string | null;
  isTeacher?: boolean;
  isCR?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
}

export interface ClassworkPermissionsResult {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  effectiveIsCR: boolean;
  isAdmin: boolean;
  canCreateAssessment: boolean;
  canGrade: boolean;
  canViewAllSubmissions: boolean;
  canSubmit: boolean;
}

/**
 * Resolves Course Hub Classwork & Grading permissions:
 * - Archived hubs & ADMIN users are strictly read-only
 * - TEACHER + ADMIN can view all student submissions
 * - Only active TEACHER can grade submissions
 * - Active TEACHER + active CR can create coursework
 * - Active STUDENT + active CR can submit coursework
 */
export function resolveClassworkPermissions(
  input: ClassworkPermissionsInput,
): ClassworkPermissionsResult {
  const normalizedRole = (input.myRole || "").toUpperCase();
  const isAdmin = Boolean(input.isAdmin || normalizedRole === "ADMIN");
  const isArchived = Boolean(input.isArchived);
  const isReadOnly = isArchived || isAdmin;

  const effectiveIsTeacher =
    !isAdmin && Boolean(input.isTeacher || normalizedRole === "TEACHER");
  const effectiveIsCR =
    !isAdmin && Boolean(input.isCR || normalizedRole === "CR");

  return {
    isReadOnly,
    effectiveIsTeacher,
    effectiveIsCR,
    isAdmin,
    canCreateAssessment: !isReadOnly && (effectiveIsTeacher || effectiveIsCR),
    canGrade: !isReadOnly && effectiveIsTeacher,
    canViewAllSubmissions: effectiveIsTeacher || isAdmin,
    canSubmit: !isReadOnly && !effectiveIsTeacher && !isAdmin,
  };
}

export interface ManageAssessmentInput {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  effectiveIsCR: boolean;
  currentUserId?: string | null;
  creatorId?: string | null;
}

/**
 * Option A Assessment Ownership Authorization:
 * - Read-only (Admin / Archived hub) -> false
 * - TEACHER -> can edit/delete any assessment
 * - CR -> can edit/delete only assessments they created
 * - STUDENT -> false
 */
export function canManageAssessmentItem(
  input: ManageAssessmentInput,
): boolean {
  if (input.isReadOnly) return false;
  if (input.effectiveIsTeacher) return true;
  if (input.effectiveIsCR) {
    return Boolean(
      input.currentUserId &&
        input.creatorId &&
        input.currentUserId === input.creatorId,
    );
  }
  return false;
}

export interface ClassifiedClassworkError {
  kind: "network" | "auth" | "not_found" | "server";
  title: string;
  message: string;
}

/**
 * Classifies API/network errors on Classwork into actionable retry UI states.
 */
export function classifyClassworkError(
  error: unknown,
): ClassifiedClassworkError {
  const errObj = error as
    | {
        response?: { status?: number; data?: { message?: string } };
        message?: string;
        code?: string;
      }
    | undefined;

  const status = errObj?.response?.status;
  const serverMsg = errObj?.response?.data?.message;
  const rawMsg = errObj?.message || "";

  if (status === 401 || status === 403) {
    return {
      kind: "auth",
      title: "Access Restricted",
      message: serverMsg || "You no longer have access to this coursework.",
    };
  }
  if (status === 404) {
    return {
      kind: "not_found",
      title: "Coursework Not Found",
      message:
        serverMsg || "This Course Hub or its coursework is no longer available.",
    };
  }
  if (
    !status &&
    (errObj?.code === "ERR_NETWORK" ||
      errObj?.code === "ECONNABORTED" ||
      /network|timeout|offline|abort/i.test(rawMsg))
  ) {
    return {
      kind: "network",
      title: "Connection Issue",
      message:
        "Could not load coursework right now. Check your connection and try again.",
    };
  }
  return {
    kind: "server",
    title: "Failed to Load Classwork",
    message: serverMsg || "Something went wrong while loading coursework.",
  };
}
