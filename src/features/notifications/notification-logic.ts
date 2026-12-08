const ALLOWED_ROUTE_PREFIXES = [
  "/(tabs)/",
  "/hub/",
  "/blood/",
  "/campus-hub/",
] as const;

export interface HubNotificationTarget {
  hubId: string;
  tab?: string;
  assessmentId?: string;
  section?: string;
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
  // Expect /hub/<hubId> (or legacy /hub/<hubId>/assessments)
  if (segments.length < 2 || segments[0] !== "hub") return null;

  const hubId = segments[1]?.trim();
  if (!hubId || hubId === "[id]") return null;

  const params = new URLSearchParams(queryPart);
  const tabParam = params.get("tab")?.trim() || undefined;
  const assessmentId = params.get("assessmentId")?.trim() || undefined;
  const section = params.get("section")?.trim() || undefined;
  const legacyTab = segments[2] === "assessments" ? "classwork" : undefined;

  return {
    hubId,
    tab: tabParam ?? legacyTab,
    assessmentId,
    section,
  };
}

/**
 * Computes React Query keys that must be invalidated so deep-linked notifications
 * always show fresh Course Hub data even when the hub was previously visited.
 */
export function getHubQueryKeysToInvalidateForRoute(
  route: unknown,
): ReadonlyArray<readonly unknown[]> {
  if (typeof route !== "string") return [];
  const keys: Array<readonly unknown[]> = [];

  if (route.includes("/notices")) {
    keys.push(["notices"]);
  }

  if (route.includes("/complaints") || route.includes("/admin_complaints")) {
    keys.push(["complaints"]);
  }

  if (route.includes("/field-booking")) {
    keys.push(["fieldBooking"]);
  }

  if (route.includes("/blood") || route.includes("/admin_blood")) {
    keys.push(["bloodPosts"]);
    const [pathPart] = route.split(/[?#]/);
    const bloodMatch = pathPart.match(/\/blood\/([^/]+)/);
    const bloodId = bloodMatch?.[1]?.trim();
    if (
      bloodId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        bloodId,
      )
    ) {
      keys.push(["bloodPosts", "detail", bloodId]);
    }
  }

  if (route.includes("/events")) {
    keys.push(["campusEvents"]);
    const queryIndex = route.indexOf("?");
    if (queryIndex !== -1) {
      const eventId = new URLSearchParams(route.slice(queryIndex + 1))
        .get("eventId")
        ?.trim();
      if (eventId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)) {
        keys.push(["campusEvent", eventId]);
      }
    }
  }

  if (
    route.includes("my-schedule") ||
    route.includes("exams") ||
    route.startsWith("/hub/")
  ) {
    keys.push(["myHubs"]);
  }

  const target = parseHubNotificationTarget(route);
  if (!target) {
    return keys;
  }

  const { hubId, tab, assessmentId } = target;
  keys.push(["hubDetails", hubId]);

  if (tab === "classwork" || assessmentId) {
    keys.push(["assessments", hubId]);
    if (assessmentId) {
      keys.push(["submissions", hubId, assessmentId]);
    }
  } else if (tab === "materials") {
    keys.push(["resources", hubId]);
  } else if (tab === "review") {
    keys.push(["reviews", hubId]);
  } else {
    keys.push(["announcements", hubId]);
  }

  return keys;
}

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
 * Splash (`index`) and `(auth)` onboarding/login stacks.
 */
export function isSafeToFlushNotificationNavigation(
  segments: readonly string[] | undefined,
  isAuthenticated: boolean,
): boolean {
  if (!isAuthenticated || !segments || segments.length === 0) {
    return false;
  }
  const rootSegment = segments[0];
  return rootSegment !== "(auth)" && rootSegment !== "index";
}
