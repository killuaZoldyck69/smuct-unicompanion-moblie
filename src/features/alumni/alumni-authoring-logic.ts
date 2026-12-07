import type { CreateAlumniInput } from "@/services/alumni-service";
import { isSafeAlumniExternalUrl } from "./alumni-logic";

export const ALUMNI_AUTHORING_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  studentIdMin: 4,
  studentIdMax: 20,
  emailMax: 150,
  phoneMax: 25,
  batchMax: 40,
  graduationYearMin: 1990,
  graduationYearMax: 2035,
  departmentMax: 120,
  degreeMax: 120,
  companyMax: 120,
  positionMax: 120,
  skillsMaxCount: 30,
  skillItemMax: 60,
  skillsRawStringMax: 3000,
  urlMax: 300,
  imageUrlMax: 500,
  bulkMaxRecords: 500,
  csvMaxRows: 2000,
  csvMaxFileBytes: 2 * 1024 * 1024,
} as const;

export const SAMPLE_ALUMNI_CSV = `studentId,name,department,degree,batch,graduationYear,currentCompany,currentPosition,skills,email,phone,linkedInUrl
210101050,Tanvir Hasan,Computer Science & Engineering,B.Sc. in Computer Science & Engineering,16,2021,Brain Station 23,Senior Software Engineer,"TypeScript; React Native; Node.js",tanvir@example.com,+880 1712-345678,https://linkedin.com/in/tanvirhasan
210202061,Farhana Akter,Fashion Design & Technology,B.Sc. in Fashion Design & Technology,18,2023,Yellow,Lead Apparel Designer,"Fabric Sourcing; Styling",farhana@example.com,+880 1812-345679,https://linkedin.com/in/farhana
210303072,Mahmudul Islam,Business Administration,Bachelor of Business Administration,17,2022,Grameenphone,Brand Strategist,"Marketing; Analytics",mahmud@example.com,+880 1912-345670,https://linkedin.com/in/mahmud`;

export interface AlumniFormDraft {
  name: string;
  studentId: string;
  department: string;
  degree: string;
  batch: string;
  graduationYear: string;
  currentCompany: string;
  currentPosition: string;
  skills: string;
  email: string;
  phone: string;
  linkedInUrl: string;
  personalWebsiteUrl: string;
  image: string;
}

export type AlumniFormFieldKey = keyof AlumniFormDraft;
export type AlumniFormErrors = Partial<Record<AlumniFormFieldKey, string>>;

export interface AlumniCsvRowPreview {
  name: string;
  studentId?: string | null;
  department: string;
  batch: string;
  graduationYear: number | null;
  currentCompany?: string | null;
}

export interface ParsedAlumniCsvRow {
  rowNumber: number;
  status: "VALID" | "ERROR" | "DUPLICATE";
  errors: string[];
  preview: AlumniCsvRowPreview;
  data: CreateAlumniInput | null;
}

export interface AlumniCsvParseResult {
  headerError: string | null;
  rows: ParsedAlumniCsvRow[];
  validCount: number;
  errorCount: number;
  exceedsBulkLimit: boolean;
}

const STUDENT_ID_REGEX = new RegExp(
  `^\\d{${ALUMNI_AUTHORING_LIMITS.studentIdMin},${ALUMNI_AUTHORING_LIMITS.studentIdMax}}$`,
);
const FOUR_DIGIT_YEAR_REGEX = /^\d{4}$/;
const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_PHONE_REGEX = /^\+[1-9]\d{6,14}$/;

export function collapseAlumniSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Counts UTF-8 byte length cleanly across Hermes, web, and Node without requiring TextEncoder. */
export function getUtf8ByteLength(value: string): number {
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

export function normalizeAlumniPhone(raw: string): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  if (trimmed.length > ALUMNI_AUTHORING_LIMITS.phoneMax) {
    return {
      valid: false,
      normalized: null,
      error: `Phone number must not exceed ${ALUMNI_AUTHORING_LIMITS.phoneMax} characters`,
    };
  }

  const compact = trimmed.replace(/[\s()-]/g, "");
  let normalized = compact;
  if (/^01\d{9}$/.test(compact)) {
    normalized = `+880${compact.slice(1)}`;
  } else if (/^8801\d{9}$/.test(compact)) {
    normalized = `+${compact}`;
  }

  if (!E164_PHONE_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized: null,
      error: "Enter a valid phone number (e.g. +8801XXXXXXXXX or 01XXXXXXXXX)",
    };
  }

  return { valid: true, normalized };
}

export function normalizeAlumniProfileUrl(
  raw: string,
  label: string,
): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  if (trimmed.length > ALUMNI_AUTHORING_LIMITS.urlMax) {
    return {
      valid: false,
      normalized: null,
      error: `${label} must not exceed ${ALUMNI_AUTHORING_LIMITS.urlMax} characters`,
    };
  }

  const { safe, normalizedUrl } = isSafeAlumniExternalUrl(trimmed);
  if (
    !safe ||
    !normalizedUrl ||
    (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://"))
  ) {
    return {
      valid: false,
      normalized: null,
      error: `${label} must be a valid public http:// or https:// URL`,
    };
  }
  if (normalizedUrl.length > ALUMNI_AUTHORING_LIMITS.urlMax) {
    return {
      valid: false,
      normalized: null,
      error: `${label} must not exceed ${ALUMNI_AUTHORING_LIMITS.urlMax} characters`,
    };
  }

  return { valid: true, normalized: normalizedUrl };
}

export function normalizeAlumniImageUrl(raw: string): {
  valid: boolean;
  normalized: string | null;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: null };
  }
  if (trimmed.length > ALUMNI_AUTHORING_LIMITS.imageUrlMax) {
    return {
      valid: false,
      normalized: null,
      error: `Image URL must not exceed ${ALUMNI_AUTHORING_LIMITS.imageUrlMax} characters`,
    };
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return {
      valid: false,
      normalized: null,
      error: "Image URL must be a valid public https:// URL",
    };
  }

  const { safe, normalizedUrl } = isSafeAlumniExternalUrl(trimmed);
  if (!safe || !normalizedUrl || !normalizedUrl.startsWith("https://")) {
    return {
      valid: false,
      normalized: null,
      error: "Image URL must be a valid public https:// URL",
    };
  }
  if (normalizedUrl.length > ALUMNI_AUTHORING_LIMITS.imageUrlMax) {
    return {
      valid: false,
      normalized: null,
      error: `Image URL must not exceed ${ALUMNI_AUTHORING_LIMITS.imageUrlMax} characters`,
    };
  }

  return { valid: true, normalized: normalizedUrl };
}

export function parseAndValidateAlumniSkills(raw: string): {
  valid: boolean;
  skills: string[];
  error?: string;
} {
  if (raw.length > ALUMNI_AUTHORING_LIMITS.skillsRawStringMax) {
    return {
      valid: false,
      skills: [],
      error: `Skills input must not exceed ${ALUMNI_AUTHORING_LIMITS.skillsRawStringMax} characters`,
    };
  }

  const seen = new Set<string>();
  const skills: string[] = [];

  for (const part of raw.split(/[,;]/)) {
    const normalized = collapseAlumniSpaces(part);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (normalized.length > ALUMNI_AUTHORING_LIMITS.skillItemMax) {
      return {
        valid: false,
        skills: [],
        error: `Each skill must not exceed ${ALUMNI_AUTHORING_LIMITS.skillItemMax} characters`,
      };
    }
    skills.push(normalized);
  }

  if (skills.length > ALUMNI_AUTHORING_LIMITS.skillsMaxCount) {
    return {
      valid: false,
      skills: [],
      error: `Cannot exceed ${ALUMNI_AUTHORING_LIMITS.skillsMaxCount} skills`,
    };
  }

  return { valid: true, skills };
}

export function validateAndBuildAlumniFormPayload(
  draft: AlumniFormDraft,
  isEditing: boolean,
): {
  errors: AlumniFormErrors;
  payload: CreateAlumniInput | null;
} {
  const errors: AlumniFormErrors = {};

  const cleanName = collapseAlumniSpaces(draft.name);
  if (!cleanName) {
    errors.name = "Full name is required";
  } else if (cleanName.length < ALUMNI_AUTHORING_LIMITS.nameMin) {
    errors.name = `Full name must be at least ${ALUMNI_AUTHORING_LIMITS.nameMin} characters`;
  } else if (cleanName.length > ALUMNI_AUTHORING_LIMITS.nameMax) {
    errors.name = `Full name must not exceed ${ALUMNI_AUTHORING_LIMITS.nameMax} characters`;
  }

  const cleanDepartment = collapseAlumniSpaces(draft.department);
  if (!cleanDepartment) {
    errors.department = "Department is required";
  } else if (cleanDepartment.length > ALUMNI_AUTHORING_LIMITS.departmentMax) {
    errors.department = `Department must not exceed ${ALUMNI_AUTHORING_LIMITS.departmentMax} characters`;
  }

  const cleanBatch = collapseAlumniSpaces(draft.batch);
  if (!cleanBatch) {
    errors.batch = "Batch is required (e.g. 19 or Fall 2020)";
  } else if (cleanBatch.length > ALUMNI_AUTHORING_LIMITS.batchMax) {
    errors.batch = `Batch must not exceed ${ALUMNI_AUTHORING_LIMITS.batchMax} characters`;
  }

  const trimmedYear = draft.graduationYear.trim();
  let parsedYear: number | null = null;
  if (!trimmedYear) {
    errors.graduationYear = "Graduation year is required (e.g. 2024)";
  } else if (!FOUR_DIGIT_YEAR_REGEX.test(trimmedYear)) {
    errors.graduationYear = `Enter a valid 4-digit year (${ALUMNI_AUTHORING_LIMITS.graduationYearMin} - ${ALUMNI_AUTHORING_LIMITS.graduationYearMax})`;
  } else {
    const yr = Number(trimmedYear);
    if (
      yr < ALUMNI_AUTHORING_LIMITS.graduationYearMin ||
      yr > ALUMNI_AUTHORING_LIMITS.graduationYearMax
    ) {
      errors.graduationYear = `Graduation year must be between ${ALUMNI_AUTHORING_LIMITS.graduationYearMin} and ${ALUMNI_AUTHORING_LIMITS.graduationYearMax}`;
    } else {
      parsedYear = yr;
    }
  }

  const strippedStudentId = draft.studentId.replace(/\s+/g, "");
  if (strippedStudentId && !STUDENT_ID_REGEX.test(strippedStudentId)) {
    errors.studentId = `Student ID must be ${ALUMNI_AUTHORING_LIMITS.studentIdMin} to ${ALUMNI_AUTHORING_LIMITS.studentIdMax} numeric digits`;
  }

  const normalizedEmail = draft.email.trim().toLowerCase();
  if (normalizedEmail) {
    if (normalizedEmail.length > ALUMNI_AUTHORING_LIMITS.emailMax) {
      errors.email = `Email must not exceed ${ALUMNI_AUTHORING_LIMITS.emailMax} characters`;
    } else if (!SIMPLE_EMAIL_REGEX.test(normalizedEmail)) {
      errors.email = "Enter a valid email address";
    }
  }

  const phoneResult = normalizeAlumniPhone(draft.phone);
  if (!phoneResult.valid && phoneResult.error) {
    errors.phone = phoneResult.error;
  }

  const cleanDegree = collapseAlumniSpaces(draft.degree);
  if (cleanDegree.length > ALUMNI_AUTHORING_LIMITS.degreeMax) {
    errors.degree = `Degree must not exceed ${ALUMNI_AUTHORING_LIMITS.degreeMax} characters`;
  }

  const cleanCompany = collapseAlumniSpaces(draft.currentCompany);
  if (cleanCompany.length > ALUMNI_AUTHORING_LIMITS.companyMax) {
    errors.currentCompany = `Current company must not exceed ${ALUMNI_AUTHORING_LIMITS.companyMax} characters`;
  }

  const cleanPosition = collapseAlumniSpaces(draft.currentPosition);
  if (cleanPosition.length > ALUMNI_AUTHORING_LIMITS.positionMax) {
    errors.currentPosition = `Current position must not exceed ${ALUMNI_AUTHORING_LIMITS.positionMax} characters`;
  }

  const skillsResult = parseAndValidateAlumniSkills(draft.skills);
  if (!skillsResult.valid && skillsResult.error) {
    errors.skills = skillsResult.error;
  }

  const linkedInResult = normalizeAlumniProfileUrl(
    draft.linkedInUrl,
    "LinkedIn URL",
  );
  if (!linkedInResult.valid && linkedInResult.error) {
    errors.linkedInUrl = linkedInResult.error;
  }

  const websiteResult = normalizeAlumniProfileUrl(
    draft.personalWebsiteUrl,
    "Personal website URL",
  );
  if (!websiteResult.valid && websiteResult.error) {
    errors.personalWebsiteUrl = websiteResult.error;
  }

  const imageResult = normalizeAlumniImageUrl(draft.image);
  if (!imageResult.valid && imageResult.error) {
    errors.image = imageResult.error;
  }

  if (Object.keys(errors).length > 0 || parsedYear === null) {
    return { errors, payload: null };
  }

  const emptyOptional = isEditing ? null : undefined;

  const payload: CreateAlumniInput = {
    name: cleanName,
    studentId: strippedStudentId || emptyOptional,
    department: cleanDepartment,
    degree: cleanDegree || emptyOptional,
    batch: cleanBatch,
    graduationYear: parsedYear,
    currentCompany: cleanCompany || emptyOptional,
    currentPosition: cleanPosition || emptyOptional,
    skills: skillsResult.skills,
    email: normalizedEmail || emptyOptional,
    phone: phoneResult.normalized ?? emptyOptional,
    linkedInUrl: linkedInResult.normalized ?? emptyOptional,
    personalWebsiteUrl: websiteResult.normalized ?? emptyOptional,
    image: imageResult.normalized ?? emptyOptional,
  };

  return { errors, payload };
}

export function isAllowedCsvFile(
  name?: string | null,
  mimeType?: string | null,
): boolean {
  const lowerName = (name ?? "").trim().toLowerCase();
  if (lowerName.endsWith(".csv")) {
    return true;
  }
  const lowerMime = (mimeType ?? "").trim().toLowerCase();
  if (!lowerMime) return false;
  return (
    lowerMime === "text/csv" ||
    lowerMime === "text/comma-separated-values" ||
    lowerMime === "application/csv" ||
    lowerMime === "application/vnd.ms-excel" ||
    lowerMime === "text/plain"
  );
}

/**
 * Parses CSV text following RFC 4180, stripping UTF-8 BOM and supporting
 * quoted multi-line cells, leading whitespace before opening quotes, escaped quotes, and unclosed-quote reporting.
 */
export function parseRfc4180CsvDetailed(rawText: string): {
  rows: string[][];
  hasUnclosedQuote: boolean;
} {
  const input = rawText.replace(/^\uFEFF/, "");
  if (!input.trim()) {
    return { rows: [], hasUnclosedQuote: false };
  }

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"' && currentCell.trim().length === 0) {
      currentCell = "";
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentCell.trim());
      currentCell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && input[i + 1] === "\n") {
        i++;
      }
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = "";
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow);
  }

  return { rows, hasUnclosedQuote: inQuotes };
}

export function parseRfc4180Csv(rawText: string): string[][] {
  return parseRfc4180CsvDetailed(rawText).rows;
}

export function parseAlumniCsv(rawText: string): AlumniCsvParseResult {
  if (!rawText.trim()) {
    return {
      headerError: null,
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  if (getUtf8ByteLength(rawText) > ALUMNI_AUTHORING_LIMITS.csvMaxFileBytes) {
    return {
      headerError: "CSV content exceeds the 2 MB limit. Split into smaller batches.",
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  const { rows: parsedMatrix, hasUnclosedQuote } =
    parseRfc4180CsvDetailed(rawText);
  if (hasUnclosedQuote) {
    return {
      headerError:
        "CSV contains an unclosed quotation mark. Check quotes and try again.",
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  if (parsedMatrix.length < 2) {
    return {
      headerError: "CSV must include a header row and at least one alumni row.",
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  if (parsedMatrix.length - 1 > ALUMNI_AUTHORING_LIMITS.csvMaxRows) {
    return {
      headerError: `CSV exceeds the ${ALUMNI_AUTHORING_LIMITS.csvMaxRows}-row parsing limit. Split into smaller batches.`,
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  const headers = parsedMatrix[0].map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, ""),
  );

  const studentIdIdx = headers.findIndex(
    (h) => h === "studentid" || h === "id",
  );
  const nameIdx = headers.findIndex(
    (h) => h === "name" || h === "fullname",
  );
  const deptIdx = headers.findIndex(
    (h) => h === "department" || h === "dept",
  );
  const batchIdx = headers.findIndex(
    (h) => h === "batch" || h === "graduationbatch",
  );
  const yearIdx = headers.findIndex(
    (h) => h === "graduationyear" || h === "year" || h === "passingyear",
  );
  const companyIdx = headers.findIndex(
    (h) => h === "currentcompany" || h === "company",
  );
  const posIdx = headers.findIndex(
    (h) =>
      h === "currentposition" ||
      h === "position" ||
      h === "designation" ||
      h === "role",
  );
  const degreeIdx = headers.findIndex((h) => h === "degree");
  const skillsIdx = headers.findIndex((h) => h === "skills");
  const emailIdx = headers.findIndex((h) => h === "email");
  const phoneIdx = headers.findIndex(
    (h) =>
      h === "phone" ||
      h === "phonenumber" ||
      h === "mobile" ||
      h === "contact",
  );
  const linkedinIdx = headers.findIndex(
    (h) => h === "linkedinurl" || h === "linkedin",
  );
  const websiteIdx = headers.findIndex(
    (h) =>
      h === "personalwebsiteurl" ||
      h === "website" ||
      h === "portfolio",
  );
  const imageIdx = headers.findIndex(
    (h) => h === "image" || h === "imageurl",
  );

  const missingHeaders: string[] = [];
  if (nameIdx < 0) missingHeaders.push("name");
  if (deptIdx < 0) missingHeaders.push("department");
  if (batchIdx < 0) missingHeaders.push("batch");
  if (yearIdx < 0) missingHeaders.push("graduationYear");

  if (missingHeaders.length > 0) {
    return {
      headerError: `Missing required CSV column(s): ${missingHeaders.join(", ")}`,
      rows: [],
      validCount: 0,
      errorCount: 0,
      exceedsBulkLimit: false,
    };
  }

  const rows: ParsedAlumniCsvRow[] = [];
  const seenStudentIds = new Set<string>();
  const seenEmails = new Set<string>();
  const seenNoIdentifierCombos = new Set<string>();

  let validCount = 0;
  let errorCount = 0;

  for (let i = 1; i < parsedMatrix.length; i++) {
    const cells = parsedMatrix[i];
    const readCell = (idx: number): string => (idx >= 0 ? (cells[idx] ?? "") : "");

    const draft: AlumniFormDraft = {
      studentId: readCell(studentIdIdx),
      name: readCell(nameIdx),
      department: readCell(deptIdx),
      batch: readCell(batchIdx),
      graduationYear: readCell(yearIdx),
      currentCompany: readCell(companyIdx),
      currentPosition: readCell(posIdx),
      degree: readCell(degreeIdx),
      skills: readCell(skillsIdx),
      email: readCell(emailIdx),
      phone: readCell(phoneIdx),
      linkedInUrl: readCell(linkedinIdx),
      personalWebsiteUrl: readCell(websiteIdx),
      image: readCell(imageIdx),
    };

    const { errors, payload } = validateAndBuildAlumniFormPayload(draft, false);
    const hasBlockingValidationErrors = Object.keys(errors).length > 0;
    const rowErrors = Object.values(errors).filter(
      (msg): msg is string => Boolean(msg),
    );
    let isDuplicate = false;

    const cleanStudentId = draft.studentId.replace(/\s+/g, "");
    const normalizedEmail = draft.email.trim().toLowerCase();

    if (cleanStudentId && !errors.studentId && seenStudentIds.has(cleanStudentId)) {
      isDuplicate = true;
      rowErrors.push(`Duplicate Student ID in CSV: ${cleanStudentId}`);
    }

    if (normalizedEmail && !errors.email && seenEmails.has(normalizedEmail)) {
      isDuplicate = true;
      rowErrors.push(`Duplicate email in CSV: ${normalizedEmail}`);
    }

    // Apply name+department+batch fallback only when both unique identifiers are absent
    const fallbackCombo =
      !cleanStudentId &&
      !normalizedEmail &&
      !errors.name &&
      !errors.department &&
      !errors.batch
        ? `${collapseAlumniSpaces(draft.name).toLowerCase()}#${collapseAlumniSpaces(draft.department).toLowerCase()}#${collapseAlumniSpaces(draft.batch).toLowerCase()}`
        : null;

    if (fallbackCombo && seenNoIdentifierCombos.has(fallbackCombo)) {
      isDuplicate = true;
      rowErrors.push("Duplicate person in CSV (no unique Student ID or email)");
    }

    // Record identifiers only for rows free of blocking validation errors so invalid rows never block corrected later rows
    if (!hasBlockingValidationErrors && !isDuplicate) {
      if (cleanStudentId) seenStudentIds.add(cleanStudentId);
      if (normalizedEmail) seenEmails.add(normalizedEmail);
      if (fallbackCombo) seenNoIdentifierCombos.add(fallbackCombo);
    }

    const status: ParsedAlumniCsvRow["status"] = isDuplicate
      ? "DUPLICATE"
      : rowErrors.length > 0
      ? "ERROR"
      : "VALID";

    if (status === "VALID") {
      validCount += 1;
    } else {
      errorCount += 1;
    }

    const trimmedYear = draft.graduationYear.trim();
    const numericYear = FOUR_DIGIT_YEAR_REGEX.test(trimmedYear)
      ? Number(trimmedYear)
      : null;

    rows.push({
      rowNumber: i + 1,
      status,
      errors: rowErrors,
      preview: {
        name: collapseAlumniSpaces(draft.name),
        studentId: cleanStudentId || null,
        department: collapseAlumniSpaces(draft.department),
        batch: collapseAlumniSpaces(draft.batch),
        graduationYear: numericYear,
        currentCompany: collapseAlumniSpaces(draft.currentCompany) || null,
      },
      data: status === "VALID" ? payload : null,
    });
  }

  return {
    headerError: null,
    rows,
    validCount,
    errorCount,
    exceedsBulkLimit: validCount > ALUMNI_AUTHORING_LIMITS.bulkMaxRecords,
  };
}
