export const MIN_REVIEW_RATING = 1;
export const MAX_REVIEW_RATING = 5;
export const MAX_REVIEW_COMMENT_LENGTH = 2000;
export const MAX_REVIEW_QUESTIONS = 10;
export const MAX_REVIEW_QUESTION_LENGTH = 200;
export const MAX_REVIEW_ANSWER_LENGTH = 1000;

/**
 * Safely formats a review date for display, returning "" on null or invalid dates.
 */
export function formatReviewDateSafe(
  dateInput?: string | Date | null,
): string {
  if (!dateInput) return "";
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Formats question labels consistently across student and peer review cards.
 */
export function getReviewQuestionLabel(
  key: string,
  index: number,
  questions?: string[],
): string {
  const trimmed = String(key).trim();
  let num = index + 1;
  let text = "";

  if (/^\d+$/.test(trimmed)) {
    const idx = parseInt(trimmed, 10);
    num = idx + 1;
    if (questions && questions[idx]) {
      text = questions[idx].trim();
    }
  } else {
    text = trimmed;
  }

  if (/^q\d+[:.\s-]/i.test(text)) {
    return text;
  }

  if (text && !/^question\s*\d+$/i.test(text)) {
    return `Q${num}: ${text}`;
  }

  return `Q${num}`;
}

/**
 * Normalizes, merges an optional pending draft input, deduplicates (case-insensitive),
 * and caps custom evaluation questions at MAX_REVIEW_QUESTIONS.
 */
export function sanitizeCustomQuestionsDraft(
  questions: string[],
  pendingInput?: string,
): string[] {
  const combined = pendingInput ? [...questions, pendingInput] : [...questions];
  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of combined) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, MAX_REVIEW_QUESTION_LENGTH);
    if (!trimmed) continue;
    const dedupeKey = trimmed.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(trimmed);
    if (result.length >= MAX_REVIEW_QUESTIONS) break;
  }

  return result;
}

export type BuildReviewPayloadResult =
  | {
      ok: true;
      payload: {
        rating: number;
        comment?: string | null;
        answers?: Record<string, string> | null;
        isAnonymous?: true;
      };
    }
  | {
      ok: false;
      message: string;
    };

/**
 * Validates and builds submit/edit review payloads.
 * On edit, cleared comment or answers emit explicit `null` so Postgres clears prior text.
 */
export function buildReviewSubmissionPayload(input: {
  rating: number;
  comment: string;
  answers: Record<string, string>;
  isEditMode: boolean;
}): BuildReviewPayloadResult {
  const { rating, comment, answers, isEditMode } = input;
  if (
    !Number.isInteger(rating) ||
    rating < MIN_REVIEW_RATING ||
    rating > MAX_REVIEW_RATING
  ) {
    return {
      ok: false,
      message: "Please select a star rating between 1 and 5.",
    };
  }

  const trimmedComment = comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH);
  const cleanAnswers: Record<string, string> = {};
  if (answers && typeof answers === "object") {
    for (const [k, v] of Object.entries(answers)) {
      const key = String(k).trim();
      const val = String(v ?? "").trim().slice(0, MAX_REVIEW_ANSWER_LENGTH);
      if (key && val) {
        cleanAnswers[key] = val;
      }
    }
  }

  const hasAnswers = Object.keys(cleanAnswers).length > 0;
  if (isEditMode) {
    return {
      ok: true,
      payload: {
        rating,
        comment: trimmedComment || null,
        answers: hasAnswers ? cleanAnswers : null,
      },
    };
  }

  return {
    ok: true,
    payload: {
      rating,
      ...(trimmedComment ? { comment: trimmedComment } : {}),
      ...(hasAnswers ? { answers: cleanAnswers } : {}),
      isAnonymous: true,
    },
  };
}

export interface ReviewPermissionsInput {
  myRole?: string | null;
  isTeacher?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  isReviewOpen?: boolean;
}

export interface ReviewPermissionsResult {
  isReadOnly: boolean;
  effectiveIsTeacher: boolean;
  isAdmin: boolean;
  canConfigureSettings: boolean;
  canShowStudentActions: boolean;
  canCreateReview: boolean;
  canEditMyReview: boolean;
  canDeleteMyReview: boolean;
}

/**
 * Resolves Anonymous Reviews RBAC + Option A closed-window rule:
 * - Admin & archived hubs are strictly read-only
 * - Active TEACHER may configure settings
 * - Active STUDENT/CR may submit & edit only while isReviewOpen === true,
 *   and may delete their own review even after evaluations close (active hub only)
 */
export function resolveReviewPermissions(
  input: ReviewPermissionsInput,
): ReviewPermissionsResult {
  const normalizedRole = (input.myRole || "").toUpperCase();
  const isAdmin = Boolean(input.isAdmin || normalizedRole === "ADMIN");
  const isArchived = Boolean(input.isArchived);
  const isReadOnly = isArchived || isAdmin;
  const effectiveIsTeacher =
    !isAdmin && Boolean(input.isTeacher || normalizedRole === "TEACHER");
  const isOpen = Boolean(input.isReviewOpen);

  const canConfigureSettings = !isReadOnly && effectiveIsTeacher;
  const canShowStudentActions = !isReadOnly && !effectiveIsTeacher && !isAdmin;

  return {
    isReadOnly,
    effectiveIsTeacher,
    isAdmin,
    canConfigureSettings,
    canShowStudentActions,
    canCreateReview: canShowStudentActions && isOpen,
    canEditMyReview: canShowStudentActions && isOpen,
    canDeleteMyReview: canShowStudentActions,
  };
}

export interface ClassifiedReviewsError {
  kind: "network" | "auth" | "not_found" | "server";
  title: string;
  message: string;
}

/**
 * Classifies API/network errors on Reviews into actionable retry states.
 */
export function classifyReviewsError(
  error: unknown,
  isOffline?: boolean,
): ClassifiedReviewsError {
  if (isOffline) {
    return {
      kind: "network",
      title: "You are offline",
      message:
        "Could not load course evaluations right now. Check your connection and try again.",
    };
  }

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
      message: serverMsg || "You do not have permission to view these reviews.",
    };
  }
  if (status === 404) {
    return {
      kind: "not_found",
      title: "Course Hub Not Found",
      message: serverMsg || "This Course Hub is no longer available.",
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
      message: "Could not load course evaluations right now. Check your connection and try again.",
    };
  }
  return {
    kind: "server",
    title: "Failed to Load Reviews",
    message: serverMsg || "Something went wrong while loading course evaluations.",
  };
}
