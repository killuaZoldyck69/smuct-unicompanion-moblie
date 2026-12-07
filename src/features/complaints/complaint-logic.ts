export const COMPLAINT_CATEGORIES = [
  "Facilities",
  "Academic",
  "Hostel",
  "IT Support",
  "Administrative",
  "Other",
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "RESOLVED",
  "REJECTED",
] as const;

export type ComplaintStatusValue = (typeof COMPLAINT_STATUSES)[number];

export const COMPLAINT_LIMITS = {
  titleMin: 3,
  titleMax: 150,
  descriptionMin: 10,
  descriptionMax: 1000,
  adminRemarksMax: 1000,
  categoryMax: 50,
  searchMax: 100,
  pageSize: 20,
  maxLimit: 50,
  maxPage: 200,
  requestTimeoutMs: 45_000,
  staleTimeMs: 2 * 60 * 1000,
} as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IPV4_LITERAL_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const CONTROL_CHAR_REGEX = /[\r\n\t\0]/;

export function isValidComplaintUuid(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return UUID_REGEX.test(value.trim());
}

export function normalizeComplaintTitle(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeComplaintCategory(
  value: string,
): ComplaintCategory | null {
  const collapsed = value.trim().replace(/\s+/g, " ").toLowerCase();
  if (!collapsed) return null;

  for (const canonical of COMPLAINT_CATEGORIES) {
    if (canonical.toLowerCase() === collapsed) {
      return canonical;
    }
  }

  return null;
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "::" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.startsWith("::ffff:") ||
    /^f[cd][0-9a-f]{2}:/.test(host) ||
    /^fe[89ab][0-9a-f]:/.test(host)
  ) {
    return true;
  }

  const ipv4Match = host.match(IPV4_LITERAL_REGEX);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => n > 255)) return true;
    const [a, b] = octets;
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  return false;
}

export function isSafeComplaintImageUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  if (CONTROL_CHAR_REGEX.test(url)) return false;

  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname || parsed.hostname.endsWith(".")) return false;
    if (isPrivateOrLoopbackHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function clampPagination(pageInput?: number, limitInput?: number) {
  const rawPage = Number(pageInput);
  const rawLimit = Number(limitInput);
  const page = Number.isFinite(rawPage)
    ? Math.max(1, Math.min(COMPLAINT_LIMITS.maxPage, Math.trunc(rawPage)))
    : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(COMPLAINT_LIMITS.maxLimit, Math.trunc(rawLimit)))
    : COMPLAINT_LIMITS.pageSize;

  return { page, limit };
}

export function buildMyComplaintsQueryParams(params?: {
  status?: string;
  page?: number;
  limit?: number;
}): {
  page: number;
  limit: number;
  status?: string;
} {
  const { page, limit } = clampPagination(params?.page, params?.limit);
  const query: { page: number; limit: number; status?: string } = {
    page,
    limit,
  };

  const statusTrimmed = params?.status?.trim().toUpperCase() ?? "";
  if (statusTrimmed && statusTrimmed !== "ALL") {
    query.status = statusTrimmed;
  }

  return query;
}

export function buildAdminComplaintsQueryParams(params?: {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}): {
  page: number;
  limit: number;
  status?: string;
  category?: string;
  search?: string;
} {
  const { page, limit } = clampPagination(params?.page, params?.limit);
  const query: {
    page: number;
    limit: number;
    status?: string;
    category?: string;
    search?: string;
  } = { page, limit };

  const statusTrimmed = params?.status?.trim().toUpperCase() ?? "";
  if (statusTrimmed && statusTrimmed !== "ALL") {
    query.status = statusTrimmed;
  }

  const categoryTrimmed = params?.category?.trim() ?? "";
  if (categoryTrimmed && categoryTrimmed.toUpperCase() !== "ALL") {
    query.category =
      normalizeComplaintCategory(categoryTrimmed) ??
      categoryTrimmed.replace(/\s+/g, " ").slice(0, COMPLAINT_LIMITS.categoryMax);
  }

  const searchTrimmed = params?.search?.trim() ?? "";
  if (searchTrimmed) {
    query.search = searchTrimmed.slice(0, COMPLAINT_LIMITS.searchMax);
  }

  return query;
}

export type ComplaintDraftValidationResult =
  | {
      ok: true;
      payload: {
        title: string;
        description: string;
        category: ComplaintCategory;
        isAnonymous: boolean;
      };
    }
  | {
      ok: false;
      title: string;
      message: string;
    };

export function validateComplaintDraft(input: {
  title: string;
  description: string;
  category: string;
  isAnonymous: boolean;
}): ComplaintDraftValidationResult {
  const normalizedTitle = normalizeComplaintTitle(input.title);
  const trimmedDescription = input.description.trim();
  const normalizedCategory = normalizeComplaintCategory(input.category);

  if (!normalizedTitle) {
    return {
      ok: false,
      title: "Title Required",
      message: "Please provide a short summary of the grievance.",
    };
  }

  if (normalizedTitle.length < COMPLAINT_LIMITS.titleMin) {
    return {
      ok: false,
      title: "Title Too Short",
      message: `Please provide a more descriptive title (at least ${COMPLAINT_LIMITS.titleMin} characters).`,
    };
  }

  if (normalizedTitle.length > COMPLAINT_LIMITS.titleMax) {
    return {
      ok: false,
      title: "Title Too Long",
      message: `Title cannot exceed ${COMPLAINT_LIMITS.titleMax} characters.`,
    };
  }

  if (!trimmedDescription) {
    return {
      ok: false,
      title: "Details Required",
      message: "Please describe the grievance with context or location.",
    };
  }

  if (trimmedDescription.length < COMPLAINT_LIMITS.descriptionMin) {
    return {
      ok: false,
      title: "Details Too Brief",
      message: `Please provide sufficient detail (at least ${COMPLAINT_LIMITS.descriptionMin} characters).`,
    };
  }

  if (trimmedDescription.length > COMPLAINT_LIMITS.descriptionMax) {
    return {
      ok: false,
      title: "Details Too Long",
      message: `Description cannot exceed ${COMPLAINT_LIMITS.descriptionMax} characters.`,
    };
  }

  if (!normalizedCategory) {
    return {
      ok: false,
      title: "Category Required",
      message: `Please select a valid category (${COMPLAINT_CATEGORIES.join(", ")}).`,
    };
  }

  return {
    ok: true,
    payload: {
      title: normalizedTitle,
      description: trimmedDescription,
      category: normalizedCategory,
      isAnonymous: Boolean(input.isAnonymous),
    },
  };
}

export function hasComplaintDraftChanged(
  existing: {
    title: string;
    description: string;
    category: string;
    isAnonymous: boolean;
  },
  nextPayload: {
    title: string;
    description: string;
    category: ComplaintCategory;
    isAnonymous: boolean;
  },
): boolean {
  const existingTitle = normalizeComplaintTitle(existing.title);
  const existingDescription = existing.description.trim();
  const existingCategory =
    normalizeComplaintCategory(existing.category) ?? existing.category.trim();

  return (
    existingTitle !== nextPayload.title ||
    existingDescription !== nextPayload.description ||
    existingCategory !== nextPayload.category ||
    Boolean(existing.isAnonymous) !== Boolean(nextPayload.isAnonymous)
  );
}

export function deduplicateComplaintsById<T extends { id: string }>(
  items: readonly T[],
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function resolveAdminRemarksPayload(
  input: string,
  previousRemarks?: string | null,
): string | null | undefined {
  const trimmed = input.trim();
  if (trimmed.length > 0) {
    return trimmed.slice(0, COMPLAINT_LIMITS.adminRemarksMax);
  }
  if (typeof previousRemarks === "string" && previousRemarks.trim().length > 0) {
    return null;
  }
  return undefined;
}

export function buildAdminCategoryCounts(
  statsData?: { all: number; byCategory?: Record<string, number> } | null,
): Record<string, number> {
  if (!statsData) return {};

  const counts: Record<string, number> = {
    ALL:
      typeof statsData.all === "number" &&
      Number.isFinite(statsData.all) &&
      statsData.all >= 0
        ? statsData.all
        : 0,
  };

  const byCategory = statsData.byCategory ?? {};
  for (const category of COMPLAINT_CATEGORIES) {
    const val = byCategory[category];
    counts[category] =
      typeof val === "number" && Number.isFinite(val) && val >= 0 ? val : 0;
  }

  for (const [key, val] of Object.entries(byCategory)) {
    if (key === "ALL" || key in counts) continue;
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      counts[key] = val;
    }
  }

  return counts;
}

export function extractComplaintErrorMessage(
  err: unknown,
  fallback = "Could not connect to the campus service. Please try again.",
): string {
  if (typeof err === "string" && err.trim()) {
    return err.trim();
  }
  if (err && typeof err === "object") {
    const errObj = err as {
      response?: { data?: { message?: unknown } };
      message?: unknown;
    };
    const responseMessage = errObj.response?.data?.message;
    if (Array.isArray(responseMessage)) {
      const joined = responseMessage
        .map((part) => String(part).trim())
        .filter(Boolean)
        .join(", ");
      if (joined) return joined;
    }
    if (typeof responseMessage === "string" && responseMessage.trim()) {
      return responseMessage.trim();
    }
    if (typeof errObj.message === "string" && errObj.message.trim()) {
      return errObj.message.trim();
    }
  }
  return fallback;
}
