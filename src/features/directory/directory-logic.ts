import {
  SMUCT_PROGRAM_DEPARTMENTS,
  getDepartmentFullName,
  getDepartmentShortName,
  type ProgramDepartmentOption,
} from "@/data/programs";

export const MAX_DIRECTORY_SEARCH_LENGTH = 100;
export const DEFAULT_DIRECTORY_PAGE_LIMIT = 15;
export const MAX_DIRECTORY_PAGE_LIMIT = 50;
export const MAX_DIRECTORY_DEPARTMENTS = 20;

const findCatalogDepartment = (
  value: string,
): ProgramDepartmentOption | undefined => {
  const lower = value.trim().toLowerCase();
  if (!lower) return undefined;
  return SMUCT_PROGRAM_DEPARTMENTS.find(
    (entry) =>
      entry.name.toLowerCase() === lower || entry.code.toLowerCase() === lower,
  );
};

const canonicalDepartmentKey = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const matched = findCatalogDepartment(trimmed);
  if (matched) {
    return matched.name.toLowerCase();
  }
  const lower = trimmed.toLowerCase();
  const short = getDepartmentShortName(trimmed);
  if (short && short !== "General" && short.toLowerCase() !== lower) {
    const full = getDepartmentFullName(short);
    if (full && full !== short) {
      return full.toLowerCase();
    }
  }
  return lower;
};

export const toCanonicalDepartmentDisplay = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return findCatalogDepartment(trimmed)?.name ?? trimmed;
};

export function normalizeSelectedDepartments(
  departments?: Array<string | null | undefined> | string | null,
): string[] {
  if (!departments) return [];
  const rawList = Array.isArray(departments) ? departments : [departments];
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of rawList) {
    if (typeof raw !== "string") continue;
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed || trimmed.toLowerCase() === "all") continue;
      const key = canonicalDepartmentKey(trimmed);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      normalized.push(toCanonicalDepartmentDisplay(trimmed));
      if (normalized.length >= MAX_DIRECTORY_DEPARTMENTS) break;
    }
    if (normalized.length >= MAX_DIRECTORY_DEPARTMENTS) break;
  }

  return normalized.sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export function isDepartmentSelected(
  selectedDepartments: string[],
  candidate: string,
): boolean {
  const candidateKey = canonicalDepartmentKey(candidate);
  if (!candidateKey) return false;
  return selectedDepartments.some(
    (item) => canonicalDepartmentKey(item) === candidateKey,
  );
}

export function toggleDepartmentSelection(
  current: string[],
  target: string,
): string[] {
  const normalizedCurrent = normalizeSelectedDepartments(current);
  const trimmedTarget = target.trim();
  if (!trimmedTarget || trimmedTarget.toLowerCase() === "all") {
    return [];
  }

  const targetKey = canonicalDepartmentKey(trimmedTarget);
  const exists = normalizedCurrent.some(
    (item) => canonicalDepartmentKey(item) === targetKey,
  );

  if (exists) {
    return normalizedCurrent.filter(
      (item) => canonicalDepartmentKey(item) !== targetKey,
    );
  }

  if (normalizedCurrent.length >= MAX_DIRECTORY_DEPARTMENTS) {
    return normalizedCurrent;
  }

  return normalizeSelectedDepartments([
    ...normalizedCurrent,
    toCanonicalDepartmentDisplay(trimmedTarget),
  ]);
}

export function resolveDirectoryFacultyLabel(
  faculty?: string | null,
  department?: string | null,
): string {
  const cleanFaculty = faculty?.trim();
  if (cleanFaculty) {
    return cleanFaculty;
  }

  const matched = department ? findCatalogDepartment(department) : undefined;
  if (matched?.faculty) {
    return matched.faculty;
  }

  return "Not specified";
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.startsWith("[") ||
    host.includes(":")
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map((n) => Number(n));
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function isSafeExternalHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\s\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (
      !hostname ||
      !hostname.includes(".") ||
      hostname.endsWith(".") ||
      isPrivateOrLoopbackHost(hostname)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
