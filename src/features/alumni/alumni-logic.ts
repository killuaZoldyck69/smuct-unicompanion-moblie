export const ALUMNI_PAGE_SIZE = 20;
export const ALUMNI_MAX_LIMIT = 50;
export const ALUMNI_MAX_PAGE = 200;
export const ALUMNI_SEARCH_MAX_LENGTH = 100;
export const ALUMNI_DEPARTMENT_FILTER_MAX_LENGTH = 150;
export const ALUMNI_REQUEST_TIMEOUT_MS = 45_000;
export const ALUMNI_STALE_TIME_MS = 5 * 60 * 1000;
export const ALUMNI_GC_TIME_MS = 24 * 60 * 60 * 1000;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const IPV4_LITERAL_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const EXPLICIT_SCHEME_REGEX = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;
const CONTROL_CHAR_REGEX = /[\r\n\t\0]/;
const TEL_SAFE_REGEX = /^[+0-9()\s-]{5,25}$/;

export function isValidAlumniUuid(id?: string | null): boolean {
  if (typeof id !== "string") return false;
  return UUID_REGEX.test(id.trim());
}

export function buildAlumniQueryParams(params?: {
  page?: number;
  limit?: number;
  department?: string | null;
  search?: string | null;
}): {
  page: number;
  limit: number;
  department?: string;
  search?: string;
} {
  const rawPage = Number(params?.page);
  const rawLimit = Number(params?.limit);
  const page = Number.isFinite(rawPage)
    ? Math.max(1, Math.min(ALUMNI_MAX_PAGE, Math.trunc(rawPage)))
    : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(ALUMNI_MAX_LIMIT, Math.trunc(rawLimit)))
    : ALUMNI_PAGE_SIZE;

  const query: {
    page: number;
    limit: number;
    department?: string;
    search?: string;
  } = { page, limit };

  const trimmedDept = params?.department?.trim() ?? "";
  if (trimmedDept && trimmedDept.toLowerCase() !== "all") {
    query.department = trimmedDept.slice(0, ALUMNI_DEPARTMENT_FILTER_MAX_LENGTH);
  }

  const trimmedSearch = params?.search?.trim() ?? "";
  if (trimmedSearch) {
    query.search = trimmedSearch.slice(0, ALUMNI_SEARCH_MAX_LENGTH);
  }

  return query;
}

export function deduplicateAlumniById<T extends { id: string }>(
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

export function isSafeAlumniExternalUrl(raw?: string | null): {
  safe: boolean;
  normalizedUrl: string | null;
} {
  if (typeof raw !== "string") {
    return { safe: false, normalizedUrl: null };
  }
  if (CONTROL_CHAR_REGEX.test(raw)) {
    return { safe: false, normalizedUrl: null };
  }

  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) {
    return { safe: false, normalizedUrl: null };
  }

  const schemeMatch = trimmed.match(EXPLICIT_SCHEME_REGEX);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme === "mailto") {
      const address = trimmed.slice(7).trim();
      if (
        !address ||
        address.length > 150 ||
        /\s/.test(address) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
      ) {
        return { safe: false, normalizedUrl: null };
      }
      return { safe: true, normalizedUrl: `mailto:${address}` };
    }

    if (scheme === "tel") {
      const phone = trimmed.slice(4).trim();
      if (!TEL_SAFE_REGEX.test(phone)) {
        return { safe: false, normalizedUrl: null };
      }
      return { safe: true, normalizedUrl: `tel:${phone}` };
    }

    if (scheme !== "http" && scheme !== "https") {
      return { safe: false, normalizedUrl: null };
    }
  }

  const candidateUrl = schemeMatch ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidateUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { safe: false, normalizedUrl: null };
    }
    if (parsed.username || parsed.password) {
      return { safe: false, normalizedUrl: null };
    }
    const normalizedHost = parsed.hostname.replace(/\.+$/, "");
    if (!normalizedHost || !normalizedHost.includes(".")) {
      return { safe: false, normalizedUrl: null };
    }
    if (isPrivateOrLoopbackHost(normalizedHost)) {
      return { safe: false, normalizedUrl: null };
    }
    return { safe: true, normalizedUrl: parsed.toString() };
  } catch {
    return { safe: false, normalizedUrl: null };
  }
}

export function isSafeAlumniImageUrl(raw?: string | null): boolean {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!/^https:\/\//i.test(trimmed)) return false;
  const { safe, normalizedUrl } = isSafeAlumniExternalUrl(trimmed);
  return safe && typeof normalizedUrl === "string" && normalizedUrl.startsWith("https://");
}

export function formatAlumniBatchDisplay(
  batch?: string | null,
  year?: number | null,
): string {
  const rawBatch = typeof batch === "string" ? batch.trim() : "";
  if (rawBatch) {
    return rawBatch.toLowerCase().includes("batch")
      ? rawBatch
      : `${rawBatch} Batch`;
  }
  if (typeof year === "number" && Number.isFinite(year)) {
    return `Class of ${year}`;
  }
  return "SMUCT Graduate";
}

export function formatAlumniShareText(alumni: {
  name: string;
  department?: string | null;
  currentPosition?: string | null;
  currentCompany?: string | null;
  linkedInUrl?: string | null;
}): string {
  const role = alumni.currentPosition?.trim() || "Graduate";
  const company = alumni.currentCompany?.trim()
    ? ` at ${alumni.currentCompany.trim()}`
    : "";
  const dept = alumni.department?.trim()
    ? ` (${alumni.department.trim()})`
    : "";
  const linkedIn = alumni.linkedInUrl?.trim();

  return `Check out SMUCT Alumni: ${alumni.name.trim()}${dept} - ${role}${company}.${
    linkedIn ? ` LinkedIn: ${linkedIn}` : ""
  }`;
}

export function extractAlumniApiErrorMessage(
  err: unknown,
  fallback: string,
): string {
  if (typeof err === "object" && err !== null) {
    const maybeAxios = err as {
      response?: { data?: { message?: unknown } };
      message?: unknown;
    };
    const apiMsg = maybeAxios.response?.data?.message;
    if (typeof apiMsg === "string" && apiMsg.trim().length > 0) {
      return apiMsg.trim();
    }
    if (
      typeof maybeAxios.message === "string" &&
      maybeAxios.message.trim().length > 0
    ) {
      return maybeAxios.message.trim();
    }
  }
  return fallback;
}
