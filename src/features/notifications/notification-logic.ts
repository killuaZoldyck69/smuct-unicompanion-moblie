const ALLOWED_ROUTE_PREFIXES = [
  "/(tabs)/",
  "/hub/",
  "/blood/",
  "/campus-hub/",
] as const;

export const MAX_NOTIFICATION_PAGE = 200;

const NOTIFICATION_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface HubNotificationTarget {
  hubId: string;
  tab?: string;
  assessmentId?: string;
  section?: string;
}

/**
 * Suppresses React Query retries on request cancellations and deterministic 4xx errors.
 */
export function shouldRetryNotificationQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (error && typeof error === "object") {
    const errRecord = error as {
      code?: unknown;
      name?: unknown;
      response?: { status?: unknown };
    };
    if (
      errRecord.code === "ERR_CANCELED" ||
      errRecord.name === "AbortError" ||
      errRecord.name === "CanceledError"
    ) {
      return false;
    }
    const status = errRecord.response?.status;
    if (typeof status === "number" && status >= 400 && status < 500) {
      return false;
    }
  }
  return failureCount < 2;
}

/**
 * Validates and normalizes internal Expo Router destinations from push/inbox payloads.
 * Rejects protocol-relative links, traversal segments, whitespace, and unknown prefixes.
 */
export function sanitizeNotificationRoute(route: unknown): string | null {
  if (typeof route !== "string") return null;
  const trimmed = route.trim();
  if (!trimmed || !trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return null;
  if (trimmed.includes("..") || /[\u0000-\u001f\u007f\s]/.test(trimmed)) {
    return null;
  }

  const isAllowed = ALLOWED_ROUTE_PREFIXES.some((prefix) =>
    trimmed.startsWith(prefix),
  );
  return isAllowed ? trimmed : null;
}

/**
 * Extracts hub ID and deep-link query params from `/hub/<id>?...` notification routes.
 */
export function parseHubNotificationTarget(
  route: string,
): HubNotificationTarget | null {
  const safe = sanitizeNotificationRoute(route);
  if (!safe || !safe.startsWith("/hub/")) return null;

  const [pathPart, queryPart = ""] = safe.split(/[?#]/);
  const segments = pathPart.split("/").filter(Boolean);
  if (segments.length !== 2 || segments[0] !== "hub") return null;

  const hubId = segments[1]?.trim();
  if (!hubId || hubId === "[id]") return null;

  const params = new URLSearchParams(queryPart);
  const tabParam = params.get("tab")?.trim() || undefined;
  const assessmentId = params.get("assessmentId")?.trim() || undefined;
  const section = params.get("section")?.trim() || undefined;

  return {
    hubId,
    tab: tabParam,
    assessmentId,
    section,
  };
}

/**
 * Computes React Query keys that must be invalidated across all deep-linked destinations
 * (Course Hubs, Notices, Events, Complaints, Field Booking, Blood, Forum, Lost & Found,
 * Marketplace, Memes) so deep-linked notifications always display fresh server data.
 */
export function getNotificationQueryKeysToInvalidate(
  route: unknown,
): ReadonlyArray<readonly unknown[]> {
  const safe = sanitizeNotificationRoute(route);
  if (!safe) return [];

  const [pathPart, queryPart = ""] = safe.split(/[?#]/);
  const params = new URLSearchParams(queryPart);
  const segments = pathPart.split("/").filter(Boolean);

  const keys: Array<readonly unknown[]> = [];
  const seen = new Set<string>();
  const addKey = (queryKey: readonly unknown[]) => {
    const serialized = queryKey.map((part) => String(part)).join("\u0000");
    if (!seen.has(serialized)) {
      seen.add(serialized);
      keys.push(queryKey);
    }
  };

  if (segments.includes("notices")) {
    addKey(["notices"]);
    const noticeId = params.get("noticeId")?.trim();
    if (noticeId && NOTIFICATION_UUID_REGEX.test(noticeId)) {
      addKey(["notice", noticeId]);
    }
  }

  if (segments.includes("complaints") || segments.includes("admin_complaints")) {
    addKey(["complaints"]);
  }

  if (segments.includes("field-booking")) {
    addKey(["fieldBooking"]);
  }

  if (segments.includes("blood") || segments.includes("admin_blood")) {
    addKey(["bloodPosts"]);
    if (segments[0] === "blood") {
      const bloodId = segments[1]?.trim();
      if (bloodId && NOTIFICATION_UUID_REGEX.test(bloodId)) {
        addKey(["bloodPosts", "detail", bloodId]);
      }
    }
  }

  if (segments.includes("events")) {
    addKey(["campusEvents"]);
    const eventId = params.get("eventId")?.trim();
    if (eventId && NOTIFICATION_UUID_REGEX.test(eventId)) {
      addKey(["campusEvent", eventId]);
    }
  }

  const forumIndex = segments.indexOf("forum");
  if (forumIndex !== -1) {
    const sectionParam = params.get("section")?.trim().toUpperCase();
    if (sectionParam === "MEMES") {
      addKey(["memes"]);
    } else {
      addKey(["forumPosts"]);
      const forumPostId = segments[forumIndex + 1]?.trim();
      if (forumPostId && forumPostId !== "[id]") {
        addKey(["forumPosts", "detail", forumPostId]);
      }
    }
  }

  if (segments[0] === "campus-hub" && segments[1] === "lost-found") {
    addKey(["lostFound"]);
    const lostFoundId = segments[2]?.trim();
    if (lostFoundId && lostFoundId !== "[id]") {
      addKey(["lostFound", "detail", lostFoundId]);
      addKey(["lostFound", "claims", lostFoundId]);
    }
  }

  if (segments[0] === "campus-hub" && segments[1] === "marketplace") {
    addKey(["marketplace"]);
    const marketplaceId = segments[2]?.trim();
    if (marketplaceId && marketplaceId !== "[id]") {
      addKey(["marketplace", "post", marketplaceId]);
    }
  }

  if (
    segments.includes("my-schedule") ||
    segments.includes("exams") ||
    segments[0] === "hub"
  ) {
    addKey(["myHubs"]);
  }

  const target = parseHubNotificationTarget(safe);
  if (!target) {
    return keys;
  }

  const { hubId, tab, assessmentId } = target;
  addKey(["hubDetails", hubId]);

  if (tab === "classwork" || assessmentId) {
    addKey(["assessments", hubId]);
    if (assessmentId) {
      addKey(["submissions", hubId, assessmentId]);
    }
  } else if (tab === "materials") {
    addKey(["resources", hubId]);
  } else if (tab === "review") {
    addKey(["reviews", hubId]);
  } else if (tab !== "members") {
    addKey(["announcements", hubId]);
  }

  return keys;
}

export const getHubQueryKeysToInvalidateForRoute =
  getNotificationQueryKeysToInvalidate;

/**
 * Safely formats notification timestamps while guarding invalid or missing values.
 */
export function formatNotificationDateSafe(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-US", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Ensures cold-start/background notification routing waits until the user exits
 * Splash (`index`), `(auth)` stacks, and active `oauth` callback screens.
 */
export function isSafeToFlushNotificationNavigation(
  segments: readonly string[] | undefined,
  isAuthenticated: boolean,
): boolean {
  if (!isAuthenticated || !segments || segments.length === 0) {
    return false;
  }
  const rootSegment = segments[0];
  return (
    rootSegment !== "(auth)" &&
    rootSegment !== "index" &&
    rootSegment !== "oauth"
  );
}

/**
 * Deduplicates notification items across offset-paginated pages while preserving
 * feed order when new rows shift page boundaries.
 */
export function deduplicateNotificationsById<T extends { id: string }>(
  pages: ReadonlyArray<{ items: ReadonlyArray<T> }>,
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

/**
 * Decides whether an `onDevicePushToken` event represents a real token rotation.
 * Android emits the current token on every `getDevicePushTokenAsync()` call, so the
 * first emission establishes the baseline without triggering a duplicate sync.
 */
export function shouldSyncRotatedDevicePushToken(
  previousDeviceToken: string | null,
  incomingDeviceToken: unknown,
): { shouldSync: boolean; nextDeviceToken: string | null } {
  if (typeof incomingDeviceToken !== "string") {
    return { shouldSync: false, nextDeviceToken: previousDeviceToken };
  }
  const normalized = incomingDeviceToken.trim();
  if (!normalized) {
    return { shouldSync: false, nextDeviceToken: previousDeviceToken };
  }
  if (previousDeviceToken === null) {
    return { shouldSync: false, nextDeviceToken: normalized };
  }
  if (previousDeviceToken === normalized) {
    return { shouldSync: false, nextDeviceToken: previousDeviceToken };
  }
  return { shouldSync: true, nextDeviceToken: normalized };
}
