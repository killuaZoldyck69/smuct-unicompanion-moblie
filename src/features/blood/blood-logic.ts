import type {
  BloodCounts,
  CreateBloodPostInput,
  GetBloodFeedParams,
} from "./types";

export const BLOOD_URGENCY_VALUES = ["High", "Medium", "Standard"] as const;
export type BloodUrgency = (typeof BLOOD_URGENCY_VALUES)[number];

export const BLOOD_GROUP_VALUES = [
  "A_POSITIVE",
  "A_NEGATIVE",
  "B_POSITIVE",
  "B_NEGATIVE",
  "AB_POSITIVE",
  "AB_NEGATIVE",
  "O_POSITIVE",
  "O_NEGATIVE",
] as const;

export const BLOOD_LIMITS = {
  patientNameMin: 2,
  patientNameMax: 100,
  patientConditionMin: 3,
  patientConditionMax: 150,
  bagsMin: 1,
  bagsMax: 20,
  locationMin: 2,
  locationMax: 300,
  hospitalNameMax: 150,
  hospitalAddressMax: 300,
  detailsMax: 1000,
  messageMax: 500,
  searchMax: 100,
  defaultLimit: 15,
  maxLimit: 50,
  maxPage: 200,
  requestTimeoutMs: 45_000,
  staleTimeMs: 2 * 60 * 1000,
} as const;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IPV4_LITERAL_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const URGENCY_LOOKUP: Record<string, BloodUrgency> = {
  high: "High",
  medium: "Medium",
  standard: "Standard",
};

export interface BloodDraftFormLike {
  patientName: string;
  patientCondition: string;
  details?: string;
  bloodGroup: string;
  bagsNeeded?: number;
  location: string;
  urgency: string;
  contactPhone: string;
  hospitalName?: string;
  hospitalAddress?: string;
  latitude?: number;
  longitude?: number;
}

export function isValidBloodUuid(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return UUID_REGEX.test(value.trim());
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

export function isSafeBloodImageUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const normalizedHost = parsed.hostname.replace(/\.+$/, "");
    if (!normalizedHost || !normalizedHost.includes(".")) return false;
    return !isPrivateOrLoopbackHost(normalizedHost);
  } catch {
    return false;
  }
}

export function normalizeBloodUrgency(raw: unknown): BloodUrgency | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;
  return URGENCY_LOOKUP[normalized] ?? null;
}

function collapseSingleLine(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function buildBloodFeedQueryParams(
  params?: GetBloodFeedParams,
): Record<string, string | number> {
  const query: Record<string, string | number> = {};
  if (!params) return query;

  if (params.page !== undefined) {
    const numericPage = Number(params.page);
    if (Number.isInteger(numericPage) && numericPage >= 1) {
      query.page = Math.min(BLOOD_LIMITS.maxPage, numericPage);
    }
  }

  if (params.limit !== undefined) {
    const numericLimit = Number(params.limit);
    if (Number.isInteger(numericLimit) && numericLimit >= 1) {
      query.limit = Math.min(BLOOD_LIMITS.maxLimit, numericLimit);
    }
  }

  if (typeof params.search === "string") {
    const trimmedSearch = params.search.trim().slice(0, BLOOD_LIMITS.searchMax);
    if (trimmedSearch.length > 0) {
      query.search = trimmedSearch;
    }
  }

  if (typeof params.bloodGroup === "string") {
    const upperGroup = params.bloodGroup.trim().toUpperCase();
    if (
      upperGroup &&
      upperGroup !== "ALL" &&
      (BLOOD_GROUP_VALUES as readonly string[]).includes(upperGroup)
    ) {
      query.bloodGroup = upperGroup;
    }
  }

  if (typeof params.urgency === "string") {
    const trimmedUrgency = params.urgency.trim();
    if (trimmedUrgency && trimmedUrgency.toUpperCase() !== "ALL") {
      const normalizedUrgency = normalizeBloodUrgency(trimmedUrgency);
      if (normalizedUrgency) {
        query.urgency = normalizedUrgency;
      }
    }
  }

  if (params.isFulfilled !== undefined && params.isFulfilled !== "") {
    if (params.isFulfilled === true || params.isFulfilled === "true") {
      query.isFulfilled = "true";
    } else if (params.isFulfilled === false || params.isFulfilled === "false") {
      query.isFulfilled = "false";
    }
  }

  if (params.myPosts === true || params.myPosts === "true") {
    query.myPosts = "true";
  }

  return query;
}

export function buildCreateBloodPostPayload(
  form: BloodDraftFormLike,
): CreateBloodPostInput {
  const bags = Math.max(
    BLOOD_LIMITS.bagsMin,
    Math.min(BLOOD_LIMITS.bagsMax, Math.trunc(Number(form.bagsNeeded) || 1)),
  );
  const canonicalUrgency = normalizeBloodUrgency(form.urgency) ?? "High";

  const payload: CreateBloodPostInput = {
    patientName: collapseSingleLine(form.patientName).slice(
      0,
      BLOOD_LIMITS.patientNameMax,
    ),
    patientCondition: collapseSingleLine(form.patientCondition).slice(
      0,
      BLOOD_LIMITS.patientConditionMax,
    ),
    bloodGroup: form.bloodGroup.trim().toUpperCase(),
    bagsNeeded: bags,
    location: collapseSingleLine(form.location).slice(
      0,
      BLOOD_LIMITS.locationMax,
    ),
    urgency: canonicalUrgency,
    contactPhone: form.contactPhone.trim(),
  };

  const cleanDetails = form.details?.trim();
  if (cleanDetails) {
    payload.details = cleanDetails.slice(0, BLOOD_LIMITS.detailsMax);
  }

  const cleanHospitalName = form.hospitalName
    ? collapseSingleLine(form.hospitalName)
    : "";
  if (cleanHospitalName) {
    payload.hospitalName = cleanHospitalName.slice(
      0,
      BLOOD_LIMITS.hospitalNameMax,
    );
  }

  const cleanHospitalAddress = form.hospitalAddress
    ? collapseSingleLine(form.hospitalAddress)
    : "";
  if (cleanHospitalAddress) {
    payload.hospitalAddress = cleanHospitalAddress.slice(
      0,
      BLOOD_LIMITS.hospitalAddressMax,
    );
  }

  const lat = form.latitude;
  const lng = form.longitude;
  const hasValidCoords =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0);

  if (hasValidCoords) {
    payload.latitude = lat;
    payload.longitude = lng;
  }

  return payload;
}

export function deduplicateBloodPostsById<T extends { id: string }>(
  pages?: ReadonlyArray<{ posts: T[] }>,
): T[] {
  if (!Array.isArray(pages)) return [];
  const seen = new Set<string>();
  const result: T[] = [];

  for (const page of pages) {
    if (!Array.isArray(page?.posts)) continue;
    for (const post of page.posts) {
      if (!post?.id || seen.has(post.id)) continue;
      seen.add(post.id);
      result.push(post);
    }
  }

  return result;
}

function toSafeCount(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.trunc(num);
}

export function sanitizeBloodCounts(
  raw?: Partial<BloodCounts> | null,
): BloodCounts {
  return {
    total: toSafeCount(raw?.total),
    active: toSafeCount(raw?.active),
    urgent: toSafeCount(raw?.urgent),
    fulfilled: toSafeCount(raw?.fulfilled),
    myPosts: toSafeCount(raw?.myPosts),
  };
}

export function isUgcTermsRequiredError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as {
    response?: { status?: number; data?: { code?: string } };
  };
  return (
    record.response?.status === 403 &&
    record.response?.data?.code === "UGC_TERMS_REQUIRED"
  );
}

export function extractBloodErrorMessage(
  err: unknown,
  fallback = "Network error. Please check your connection and try again.",
): string {
  if (!err || typeof err !== "object") return fallback;
  const record = err as {
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: {
        message?: string;
        error?: string;
        errorSources?: Array<{ message?: string }>;
      };
    };
  };

  if (record.response?.data) {
    const data = record.response.data;
    if (Array.isArray(data.errorSources) && data.errorSources.length > 0) {
      const messages = data.errorSources
        .map((s) => (typeof s?.message === "string" ? s.message.trim() : ""))
        .filter(Boolean);
      if (messages.length > 0) {
        return messages.join(". ");
      }
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message.trim();
    }
    if (typeof data.error === "string" && data.error.trim()) {
      return data.error.trim();
    }
  }

  if (
    record.code === "ECONNABORTED" ||
    (typeof record.message === "string" &&
      record.message.toLowerCase().includes("timeout"))
  ) {
    return "Request timed out. Please try again shortly.";
  }

  if (typeof record.message === "string" && record.message.trim()) {
    const msg = record.message.trim();
    if (msg.includes("Network Error") || msg.includes("Network error")) {
      return "Cannot connect to server. Please check your network connection.";
    }
    if (!msg.includes("status code")) {
      return msg;
    }
  }

  return fallback;
}
