export const JOIN_CODE_LENGTH = 6;
export const MIN_HUB_CREDIT = 0.5;
export const MAX_HUB_CREDIT = 20;
export const MAX_HUB_SEMESTER = 12;
export const MAX_HUB_SCHEDULE_SLOTS = 21;
export const MAX_HUB_ROOM_LENGTH = 60;
export const HUB_MAX_ADMIN_PAGE = 200;

const HUB_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidHubUuid(value?: string | null): boolean {
  if (typeof value !== "string") return false;
  return HUB_UUID_REGEX.test(value.trim());
}

/**
 * Mirrors backend `verifyHubRole` effective-role resolution:
 * ADMIN overrides membership; a STUDENT member row promoted globally to TEACHER or CR
 * receives the effective role for UI capability checks.
 */
export function resolveEffectiveClientHubRole(
  memberRole?: string | null,
  globalRole?: string | null,
  isGlobalCR?: boolean,
): string {
  if (globalRole === "ADMIN") return "ADMIN";
  const rawRole =
    memberRole || (globalRole === "TEACHER" ? "TEACHER" : "STUDENT");
  if (rawRole === "STUDENT") {
    if (globalRole === "TEACHER") return "TEACHER";
    if (isGlobalCR) return "CR";
  }
  return rawRole;
}

/**
 * Suppresses wasted TanStack retries on 4xx client/permission/not-found errors and canceled requests.
 */
export function shouldRetryHubQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 2) return false;
  const err = (error && typeof error === "object" ? error : {}) as HttpErrorShape;
  if (err.code === "ERR_CANCELED") return false;
  const status = err.response?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    return false;
  }
  return true;
}

/**
 * Flags countdown badges within 2 hours ("Due Soon", "Past Due", "Due now", minutes, or "1h left"/"2h left")
 * without false-matching "11h left", "12h left", "21h left", or "22h left".
 */
export function isAssessmentCountdownDueSoon(timeLeft?: string | null): boolean {
  if (!timeLeft) return false;
  const trimmed = timeLeft.trim();
  return (
    trimmed.includes("Due Soon") ||
    trimmed.includes("Past Due") ||
    trimmed.includes("Due now") ||
    trimmed.includes("m left") ||
    /^(?:1|2)h left$/i.test(trimmed)
  );
}

export interface AssessmentCountdown {
  label: string;
  daysLeft: number;
  isDueToday: boolean;
  isOverdue: boolean;
}

export type HubDetailErrorKind =
  | "offline"
  | "not_found"
  | "forbidden"
  | "network"
  | "unknown";

export interface ClassifiedHubDetailError {
  kind: HubDetailErrorKind;
  title: string;
  message: string;
}

interface HttpErrorShape {
  message?: string;
  code?: string;
  response?: {
    status?: number;
    data?: {
      message?: string;
      error?: string;
    };
  };
}

/**
 * Normalizes user join code input to uppercase alphanumeric characters capped at JOIN_CODE_LENGTH.
 */
export function normalizeJoinCodeInput(raw: string): string {
  return raw
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, JOIN_CODE_LENGTH);
}

/**
 * Validates and normalizes a course hub join code before calling POST /api/hubs/join.
 */
export function validateJoinCode(raw: string): {
  valid: boolean;
  code: string;
  error?: string;
} {
  const code = normalizeJoinCodeInput(raw);
  if (!code) {
    return {
      valid: false,
      code,
      error: "Please enter a 6-character course join code.",
    };
  }
  if (code.length !== JOIN_CODE_LENGTH) {
    return {
      valid: false,
      code,
      error: `Join code must be ${JOIN_CODE_LENGTH} characters.`,
    };
  }
  return { valid: true, code };
}

/**
 * Computes a relative countdown label for the next upcoming assessment deadline.
 */
export function formatAssessmentCountdown(
  deadlineIso: string | Date | null | undefined,
  now: Date = new Date(),
): AssessmentCountdown | null {
  if (!deadlineIso) return null;
  const targetMs =
    deadlineIso instanceof Date
      ? deadlineIso.getTime()
      : new Date(deadlineIso).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diffMs = targetMs - now.getTime();
  if (diffMs <= 0) {
    return {
      label: "Past Due",
      daysLeft: 0,
      isDueToday: false,
      isOverdue: true,
    };
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return {
      label: diffHours >= 1 ? `${diffHours}h left` : "Due Soon",
      daysLeft: 0,
      isDueToday: true,
      isOverdue: false,
    };
  }

  if (diffDays === 1) {
    return {
      label: "Due Tomorrow",
      daysLeft: 1,
      isDueToday: false,
      isOverdue: false,
    };
  }

  return {
    label: `${diffDays}d left`,
    daysLeft: diffDays,
    isDueToday: false,
    isOverdue: false,
  };
}

/**
 * ADMIN, hub TEACHER, or hub CR may archive or unarchive a course hub.
 */
export function canUserArchiveHub(
  globalRole?: string | null,
  hubRole?: string | null,
): boolean {
  return (
    globalRole === "ADMIN" ||
    hubRole === "TEACHER" ||
    hubRole === "CR"
  );
}

/**
 * Strictly assigned TEACHER or ADMIN may permanently delete a course hub. CRs are blocked.
 */
export function canUserDeleteHub(
  globalRole?: string | null,
  hubRole?: string | null,
): boolean {
  return globalRole === "ADMIN" || hubRole === "TEACHER";
}

/**
 * Only active (non-archived) hub TEACHER or CR members can modify hub content or settings.
 */
export function canUserEditHub(
  _globalRole?: string | null,
  hubRole?: string | null,
  isArchived?: boolean,
): boolean {
  if (isArchived) return false;
  return hubRole === "TEACHER" || hubRole === "CR";
}

/**
 * Determines whether the current member can leave the hub without orphaning faculty oversight.
 */
export function canUserLeaveHub(
  _globalRole?: string | null,
  hubRole?: string | null,
  teacherCount: number = 1,
): boolean {
  if (!hubRole) return false;
  if (hubRole === "TEACHER" && teacherCount <= 1) return false;
  return true;
}

/**
 * Resolves the HubMember record ID belonging to the current user for the leave-hub endpoint.
 */
export function resolveLeaveMembershipId(
  members: Array<{ id: string; userId?: string; user?: { id: string } }> | undefined,
  currentUserId?: string | null,
): string | null {
  if (!members || !currentUserId) return null;
  const match = members.find(
    (member) => (member.userId ?? member.user?.id) === currentUserId,
  );
  return match?.id ?? null;
}

/**
 * Classifies hub detail query errors into actionable UI states (offline, 404, 403, network, unknown).
 */
export function classifyHubDetailError(
  error: unknown,
  isOffline: boolean = false,
): ClassifiedHubDetailError {
  if (isOffline) {
    return {
      kind: "offline",
      title: "You are offline",
      message: "Connect to the internet to load this Course Hub.",
    };
  }

  const err = (error && typeof error === "object" ? error : {}) as HttpErrorShape;
  const status = err.response?.status;
  const serverMessage =
    (typeof err.response?.data?.message === "string" &&
      err.response.data.message.trim()) ||
    (typeof err.response?.data?.error === "string" &&
      err.response.data.error.trim()) ||
    (typeof err.message === "string" && err.message.trim()) ||
    "";

  if (status === 404 || status === 400) {
    return {
      kind: "not_found",
      title: "Course Hub Not Found",
      message: "This Course Hub may have been deleted or its link is invalid.",
    };
  }

  if (status === 403) {
    return {
      kind: "forbidden",
      title: "Access Restricted",
      message:
        serverMessage || "You do not have permission to view this Course Hub.",
    };
  }

  const isConnFailure =
    !err.response &&
    (err.code === "ERR_NETWORK" ||
      err.code === "ECONNABORTED" ||
      (typeof err.message === "string" &&
        /network error|failed to fetch|timeout/i.test(err.message)));

  if (isConnFailure) {
    return {
      kind: "network",
      title: "Connection Problem",
      message: "Could not reach the server. Check your connection and try again.",
    };
  }

  return {
    kind: "unknown",
    title: "Unable to Load Hub",
    message:
      serverMessage || "Something went wrong while loading this Course Hub.",
  };
}

export function resolveHubDetailBackHref(params: {
  fromNotification?: string | null;
  assessmentId?: string | null;
  isAdmin?: boolean;
}): "/(tabs)/notifications" | "/(tabs)/admin_course_hubs" | "/(tabs)/hubs" {
  // Root _layout uses <Slot />, so router.back() from /hub/[id] remounts
  // (tabs) on its default Home screen instead of returning to Course Hubs.
  if (params.fromNotification === "true" || Boolean(params.assessmentId)) {
    return "/(tabs)/notifications";
  }
  return params.isAdmin ? "/(tabs)/admin_course_hubs" : "/(tabs)/hubs";
}
