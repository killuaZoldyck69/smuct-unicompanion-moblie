import { universityPrograms } from "@/data/programs";
import { isSafeExternalHttpUrl } from "@/features/directory/directory-logic";
import type { AdminUser } from "./types";

export {
  parseOrdinalParts,
  formatBloodGroup,
  getProgramName,
  getFullDepartmentDisplayName,
  handleOpenUrl,
} from "@/utils/academic-formatters";

export const UNIQUE_FACULTIES = Array.from(
  new Set(universityPrograms.map((p) => p.faculty)),
).sort();

export function cleanDepartmentName(name: string): string {
  return name
    .replace(
      /^(Bachelor|Masters|Master|B\.Sc|BSS|BA|MA|MSS|MBA)\s*(\(Hons\))?\s*(of|in)?\s*/i,
      "",
    )
    .replace(/\s*\(.*\)\s*$/, "")
    .trim();
}

export function capitalizeWords(str: string): string {
  return str.replace(
    /(^|\s+)([a-z])/g,
    (_, space: string, char: string) => space + char.toUpperCase(),
  );
}

export function normalizeBangladeshPhone(phone?: string | null): string {
  if (!phone) return "+880";
  const clean = phone.trim();
  if (!clean) return "+880";
  if (clean.startsWith("+")) return clean;
  if (clean.startsWith("880")) return `+${clean}`;
  if (clean.startsWith("0")) return `+880${clean.slice(1)}`;
  return `+880${clean}`;
}

export function formatBangladeshPhoneInput(val: string): string {
  const trimmed = val.trim();
  if (trimmed.startsWith("+") && !trimmed.startsWith("+880")) {
    const rest = trimmed.slice(1).replace(/[^\d]/g, "");
    return `+${rest}`;
  }
  if (!val.startsWith("+880")) {
    const digits = val.replace(/[^\d]/g, "");
    if (digits.startsWith("880")) return `+${digits}`;
    if (digits.startsWith("0")) return `+880${digits.slice(1)}`;
    if (digits.length > 0) return `+880${digits}`;
    return "+880";
  }
  const suffix = val.slice(4).replace(/[^\d\s]/g, "");
  return `+880${suffix}`;
}

const E164_PHONE_REGEX = /^\+[1-9]\d{6,14}$/;

export function isValidOptionalPhoneNumber(phoneInput: string): {
  cleanPhone: string | null;
  error?: string;
} {
  const compact = phoneInput.replace(/[\s-]/g, "").trim();
  if (!compact || compact === "+880" || compact === "+") {
    return { cleanPhone: null };
  }
  if (!E164_PHONE_REGEX.test(compact)) {
    return {
      cleanPhone: null,
      error: "Please enter a valid international phone number (e.g. +8801712345678).",
    };
  }
  return { cleanPhone: compact };
}

export function getFacultyOptions(currentFaculty?: string): string[] {
  const set = new Set(UNIQUE_FACULTIES);
  const trimmed = currentFaculty?.trim();
  if (trimmed) set.add(trimmed);
  return Array.from(set);
}

export function getDepartmentsForFaculty(
  faculty?: string,
  currentDepartment?: string,
): string[] {
  const programs = faculty
    ? universityPrograms.filter(
        (p) => p.faculty.toLowerCase() === faculty.toLowerCase(),
      )
    : universityPrograms;
  let deps = programs.map((p) => p.department || cleanDepartmentName(p.name));
  if (deps.length === 0) {
    deps = universityPrograms.map(
      (p) => p.department || cleanDepartmentName(p.name),
    );
  }
  const set = new Set(deps);
  const trimmedDept = currentDepartment?.trim();
  if (trimmedDept) set.add(trimmedDept);
  return Array.from(set).sort();
}

export function resolveDefaultFacultyForDepartment(
  faculty?: string | null,
  department?: string | null,
): string {
  const trimmedFaculty = faculty?.trim();
  if (trimmedFaculty) return trimmedFaculty;
  const trimmedDept = department?.trim().toLowerCase();
  if (trimmedDept) {
    const matched = universityPrograms.find(
      (p) =>
        p.department.toLowerCase() === trimmedDept ||
        (p.departmentShortName?.toLowerCase() === trimmedDept) ||
        cleanDepartmentName(p.name).toLowerCase() === trimmedDept,
    );
    if (matched) return matched.faculty;
  }
  return UNIQUE_FACULTIES[0] || "";
}

export function getSemesterOrdinalSuffix(sem: number): string {
  if (sem === 1) return "st";
  if (sem === 2) return "nd";
  if (sem === 3) return "rd";
  return "th";
}

export function normalizeOptionalHttpUrl(
  rawUrl: string,
  fieldLabel: string = "URL",
): { value: string | null; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { value: null };
  }
  const safeUrl = isSafeExternalHttpUrl(trimmed);
  if (!safeUrl) {
    return {
      value: null,
      error: `Please enter a valid http(s) ${fieldLabel}.`,
    };
  }
  return { value: safeUrl };
}

export function deduplicateUsersById(items: AdminUser[]): AdminUser[] {
  const seen = new Set<string>();
  const result: AdminUser[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

