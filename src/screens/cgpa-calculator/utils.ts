export const CREDIT_LIMITS = {
  min: 0.5,
  max: 8,
  step: 0.25,
  defaultValue: 3,
} as const;

export const MAX_COURSES = 25;
export const MAX_COURSE_CREDIT = 20;
export const MAX_PREVIOUS_CREDITS = 300;
export const COURSE_CODE_MAX_LENGTH = 20;
export const COURSE_TITLE_MAX_LENGTH = 100;
export const CGPA_DRAFT_VERSION = 1;

export type CgpaToneKey =
  | "neutral"
  | "emerald"
  | "blue"
  | "sky"
  | "amber"
  | "rose"
  | "red";

export interface GradeScaleEntry {
  grade: string;
  point: number;
  marks: string;
  tone: Exclude<CgpaToneKey, "neutral">;
}

export interface CourseEntry {
  id: string;
  code: string;
  title: string;
  credit: string;
  grade: string;
}

export interface PreviousAcademicInput {
  previousCgpa: string;
  previousCredits: string;
}

export interface CGPAResult {
  totalCredits: number;
  gradedCredits: number;
  cumulativeCredits: number;
  semesterGPA: string;
  calculatedCGPA: string;
  isCumulative: boolean;
  failedCoursesCount: number;
  previousInputError: string | null;
  standingInfo: {
    text: string;
    tone: CgpaToneKey;
  };
}

export interface RawCgpaHubMembership {
  id?: string;
  hub?: {
    id?: string | null;
    courseCode?: string | null;
    courseName?: string | null;
    credit?: number | null;
    isArchived?: boolean | null;
  } | null;
}

export interface CgpaDraftPayload {
  version: number;
  courses: CourseEntry[];
  includePrevious: boolean;
  previousInput: PreviousAcademicInput;
}

export const GRADE_SCALE_ITEMS: readonly GradeScaleEntry[] = [
  { grade: "A+", point: 4.0, marks: "80% and above", tone: "emerald" },
  { grade: "A", point: 3.75, marks: "75% to 79%", tone: "emerald" },
  { grade: "A-", point: 3.5, marks: "70% to 74%", tone: "blue" },
  { grade: "B+", point: 3.25, marks: "65% to 69%", tone: "blue" },
  { grade: "B", point: 3.0, marks: "60% to 64%", tone: "sky" },
  { grade: "B-", point: 2.75, marks: "55% to 59%", tone: "amber" },
  { grade: "C+", point: 2.5, marks: "50% to 54%", tone: "amber" },
  { grade: "C", point: 2.25, marks: "45% to 49%", tone: "amber" },
  { grade: "D", point: 2.0, marks: "40% to 44%", tone: "rose" },
  { grade: "F", point: 0.0, marks: "Less than 40%", tone: "red" },
] as const;

export const GRADE_ENTRY_MAP: Readonly<Record<string, GradeScaleEntry>> =
  Object.fromEntries(GRADE_SCALE_ITEMS.map((item) => [item.grade, item]));

export const GRADE_POINT_MAP: Readonly<Record<string, number>> =
  Object.fromEntries(
    GRADE_SCALE_ITEMS.map(({ grade, point }) => [grade, point]),
  );

function roundTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createBlankCourse(
  id = `course-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
): CourseEntry {
  return {
    id,
    code: "",
    title: "",
    credit: String(CREDIT_LIMITS.defaultValue),
    grade: "",
  };
}

export function createInitialCourses(id = "initial-1"): CourseEntry[] {
  return [createBlankCourse(id)];
}

export function parseValidCredit(
  raw: string | number | null | undefined,
): number | null {
  if (raw === null || raw === undefined) return null;
  let parsed: number;
  if (typeof raw === "number") {
    parsed = raw;
  } else {
    const trimmed = String(raw).trim();
    if (!/^\d+(?:\.\d+)?$/.test(trimmed)) {
      return null;
    }
    parsed = Number(trimmed);
  }
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > MAX_COURSE_CREDIT) {
    return null;
  }
  return roundTwoDecimals(parsed);
}

export function formatCreditValue(value: string | number): string {
  const parsed = parseValidCredit(value);
  if (parsed === null) {
    return String(CREDIT_LIMITS.defaultValue);
  }
  return String(roundTwoDecimals(parsed));
}

export function stepCourseCredit(
  currentRaw: string,
  direction: "increment" | "decrement",
): string {
  const parsed = parseValidCredit(currentRaw) ?? CREDIT_LIMITS.defaultValue;
  if (direction === "decrement") {
    if (parsed <= CREDIT_LIMITS.min) {
      return formatCreditValue(CREDIT_LIMITS.min);
    }
    return formatCreditValue(
      Math.max(
        CREDIT_LIMITS.min,
        roundTwoDecimals(parsed - CREDIT_LIMITS.step),
      ),
    );
  }

  if (parsed >= CREDIT_LIMITS.max) {
    return formatCreditValue(parsed);
  }
  return formatCreditValue(
    Math.min(
      CREDIT_LIMITS.max,
      Math.max(
        CREDIT_LIMITS.min,
        roundTwoDecimals(parsed + CREDIT_LIMITS.step),
      ),
    ),
  );
}

export function sanitizeDecimalInput(raw: string, maxDecimals = 2): string {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const dotIndex = cleaned.indexOf(".");
  if (dotIndex === -1) {
    return cleaned;
  }
  const integerPart = cleaned.slice(0, dotIndex);
  const decimalPart = cleaned.slice(dotIndex + 1).replace(/\./g, "");
  if (maxDecimals <= 0) {
    return integerPart;
  }
  return `${integerPart}.${decimalPart.slice(0, maxDecimals)}`;
}

export function parsePreviousAcademicInput(
  previous?: PreviousAcademicInput,
): { cgpa: number; credits: number } | { error: string } | null {
  if (!previous) return null;
  const cgpaRaw = previous.previousCgpa.trim();
  const creditsRaw = previous.previousCredits.trim();

  if (!cgpaRaw && !creditsRaw) {
    return null;
  }
  if (!cgpaRaw || !creditsRaw) {
    return {
      error: "Enter both previous CGPA and completed credits to include prior semesters.",
    };
  }

  const cgpa = Number(cgpaRaw);
  const credits = Number(creditsRaw);

  if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 4) {
    return { error: "Previous CGPA must be between 0.00 and 4.00." };
  }
  if (
    !Number.isFinite(credits) ||
    credits < CREDIT_LIMITS.min ||
    credits > MAX_PREVIOUS_CREDITS
  ) {
    return {
      error: `Completed credits must be between ${CREDIT_LIMITS.min} and ${MAX_PREVIOUS_CREDITS}.`,
    };
  }

  return {
    cgpa: roundTwoDecimals(cgpa),
    credits: roundTwoDecimals(credits),
  };
}

function resolveAcademicStanding(
  gpa: number,
  hasActiveCalculation: boolean,
): CGPAResult["standingInfo"] {
  if (!hasActiveCalculation) {
    return { text: "Enter grades to estimate", tone: "neutral" };
  }
  if (gpa >= 3.75) {
    return { text: "First Class / Excellent", tone: "emerald" };
  }
  if (gpa >= 3.25) {
    return { text: "Very Good Standing", tone: "blue" };
  }
  if (gpa >= 3.0) {
    return { text: "Good Standing", tone: "sky" };
  }
  if (gpa >= 2.0) {
    return { text: "Satisfactory", tone: "amber" };
  }
  return { text: "Academic Probation Risk", tone: "red" };
}

export function calculateCGPA(
  courses: CourseEntry[],
  previous?: PreviousAcademicInput,
): CGPAResult {
  let totalCredits = 0;
  let gradedCredits = 0;
  let totalPoints = 0;
  let failedCoursesCount = 0;

  for (const course of courses) {
    const creditNum = parseValidCredit(course.credit);
    if (creditNum === null) continue;

    totalCredits += creditNum;
    const gradePoint = GRADE_POINT_MAP[course.grade];
    if (gradePoint !== undefined) {
      gradedCredits += creditNum;
      totalPoints += creditNum * gradePoint;
      if (course.grade === "F") {
        failedCoursesCount += 1;
      }
    }
  }

  const semesterGpaNum = gradedCredits > 0 ? totalPoints / gradedCredits : 0;
  const semesterGPA = gradedCredits > 0 ? semesterGpaNum.toFixed(2) : "0.00";

  const parsedPrev = parsePreviousAcademicInput(previous);
  const previousInputError =
    parsedPrev && "error" in parsedPrev ? parsedPrev.error : null;

  const validPrev =
    parsedPrev && !("error" in parsedPrev) ? parsedPrev : null;

  const isCumulative = validPrev !== null;
  const cumulativeCreditsRaw = isCumulative
    ? validPrev.credits + gradedCredits
    : gradedCredits;
  const cumulativePoints = isCumulative
    ? validPrev.credits * validPrev.cgpa + totalPoints
    : totalPoints;
  const cumulativeGpaNum =
    cumulativeCreditsRaw > 0 ? cumulativePoints / cumulativeCreditsRaw : 0;

  const hasActiveCalculation = isCumulative || gradedCredits > 0;
  const calculatedCGPA = hasActiveCalculation
    ? (isCumulative ? cumulativeGpaNum : semesterGpaNum).toFixed(2)
    : "0.00";

  const standingInfo = resolveAcademicStanding(
    isCumulative ? cumulativeGpaNum : semesterGpaNum,
    hasActiveCalculation,
  );

  return {
    totalCredits: roundTwoDecimals(totalCredits),
    gradedCredits: roundTwoDecimals(gradedCredits),
    cumulativeCredits: roundTwoDecimals(cumulativeCreditsRaw),
    semesterGPA,
    calculatedCGPA,
    isCumulative,
    failedCoursesCount,
    previousInputError,
    standingInfo,
  };
}

export function extractCoursesFromHubMemberships(
  memberships: unknown,
  existingCourses: CourseEntry[] = [],
  createId: (hubId: string, index: number) => string = (hubId, idx) =>
    `hub-${hubId || idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
): CourseEntry[] {
  if (!Array.isArray(memberships)) {
    return [];
  }

  const gradeByCode = new Map<string, string>();
  for (const existing of existingCourses) {
    const normalizedCode = existing.code.trim().toUpperCase();
    if (normalizedCode && GRADE_POINT_MAP[existing.grade] !== undefined) {
      gradeByCode.set(normalizedCode, existing.grade);
    }
  }

  const seenHubIds = new Set<string>();
  const extracted: CourseEntry[] = [];

  for (const [idx, rawItem] of memberships.entries()) {
    if (extracted.length >= MAX_COURSES) break;

    const item = rawItem as RawCgpaHubMembership | null | undefined;
    const hub = item?.hub;
    if (!hub || hub.isArchived) continue;

    const hubId = typeof hub.id === "string" ? hub.id.trim() : "";
    if (hubId) {
      if (seenHubIds.has(hubId)) continue;
      seenHubIds.add(hubId);
    }

    const code =
      typeof hub.courseCode === "string"
        ? hub.courseCode.trim().slice(0, COURSE_CODE_MAX_LENGTH)
        : "";
    const title =
      typeof hub.courseName === "string"
        ? hub.courseName.trim().slice(0, COURSE_TITLE_MAX_LENGTH)
        : "";

    if (!code && !title) continue;

    const validCredit = parseValidCredit(hub.credit);
    const credit =
      validCredit !== null
        ? formatCreditValue(validCredit)
        : String(CREDIT_LIMITS.defaultValue);

    const preservedGrade = code
      ? gradeByCode.get(code.toUpperCase()) ?? ""
      : "";

    extracted.push({
      id: createId(hubId, idx),
      code,
      title,
      credit,
      grade: preservedGrade,
    });
  }

  return extracted;
}

export function hasUserEnteredCourseData(
  courses: CourseEntry[],
  previous?: PreviousAcademicInput,
): boolean {
  if (
    previous &&
    (previous.previousCgpa.trim().length > 0 ||
      previous.previousCredits.trim().length > 0)
  ) {
    return true;
  }
  if (courses.length === 0) return false;
  if (courses.length > 1) return true;

  const [first] = courses;
  return (
    first.code.trim().length > 0 ||
    first.title.trim().length > 0 ||
    first.grade.trim().length > 0 ||
    formatCreditValue(first.credit) !== String(CREDIT_LIMITS.defaultValue)
  );
}

function sanitizeDraftCourse(raw: unknown, idx: number): CourseEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const rawCourse = raw as Partial<CourseEntry>;

  const id =
    typeof rawCourse.id === "string" && rawCourse.id.trim().length > 0
      ? rawCourse.id.trim()
      : `draft-${idx}`;
  const code =
    typeof rawCourse.code === "string"
      ? rawCourse.code.slice(0, COURSE_CODE_MAX_LENGTH)
      : "";
  const title =
    typeof rawCourse.title === "string"
      ? rawCourse.title.slice(0, COURSE_TITLE_MAX_LENGTH)
      : "";
  const credit = formatCreditValue(
    rawCourse.credit ?? CREDIT_LIMITS.defaultValue,
  );
  const grade =
    typeof rawCourse.grade === "string" &&
    (rawCourse.grade === "" || GRADE_POINT_MAP[rawCourse.grade] !== undefined)
      ? rawCourse.grade
      : "";

  return { id, code, title, credit, grade };
}

export function serializeCgpaDraft(draft: CgpaDraftPayload): string {
  return JSON.stringify({
    version: CGPA_DRAFT_VERSION,
    courses: draft.courses.slice(0, MAX_COURSES),
    includePrevious: Boolean(draft.includePrevious),
    previousInput: {
      previousCgpa: draft.previousInput.previousCgpa,
      previousCredits: draft.previousInput.previousCredits,
    },
  });
}

export function parseCgpaDraft(raw: string): CgpaDraftPayload | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CgpaDraftPayload> | null;
    if (
      !parsed ||
      parsed.version !== CGPA_DRAFT_VERSION ||
      !Array.isArray(parsed.courses)
    ) {
      return null;
    }

    const sanitizedCourses: CourseEntry[] = [];
    for (const [idx, rawCourse] of parsed.courses.entries()) {
      if (sanitizedCourses.length >= MAX_COURSES) break;
      const sanitized = sanitizeDraftCourse(rawCourse, idx);
      if (sanitized) sanitizedCourses.push(sanitized);
    }

    const prevObj = parsed.previousInput;
    const previousCgpa =
      prevObj && typeof prevObj.previousCgpa === "string"
        ? sanitizeDecimalInput(prevObj.previousCgpa, 2).slice(0, 5)
        : "";
    const previousCredits =
      prevObj && typeof prevObj.previousCredits === "string"
        ? sanitizeDecimalInput(prevObj.previousCredits, 2).slice(0, 6)
        : "";

    return {
      version: CGPA_DRAFT_VERSION,
      courses:
        sanitizedCourses.length > 0 ? sanitizedCourses : createInitialCourses(),
      includePrevious: Boolean(parsed.includePrevious),
      previousInput: {
        previousCgpa,
        previousCredits,
      },
    };
  } catch {
    return null;
  }
}
