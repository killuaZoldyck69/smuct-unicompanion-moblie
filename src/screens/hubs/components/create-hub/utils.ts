export { resolveCanonicalDepartmentName } from "@/data/programs";
import {
  MIN_HUB_CREDIT,
  MAX_HUB_CREDIT,
  MAX_HUB_SEMESTER,
} from "@/features/hubs/hub-core-logic";
import { CreateHubFormState } from "./types";

export const formatCourseName = (text: string): string =>
  text.replace(/(?:^|\s)\S/g, (char) => char.toUpperCase()).slice(0, 120);

export const formatCourseCode = (text: string): string =>
  text.toUpperCase().replace(/[^A-Z0-9\s-]/g, "").slice(0, 24);

export const formatCredit = (text: string): string => {
  const cleaned = text.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join("")}`.slice(0, 5);
  }
  return cleaned.slice(0, 5);
};

export const formatBatch = (text: string): string =>
  text
    .replace(/[^A-Za-z0-9\s-]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, 20);

export const formatSection = (text: string): string =>
  text.toUpperCase().replace(/[^A-Z0-9\s-]/g, "").slice(0, 16);

export const formatTermOffer = (text: string): string => {
  const val = text.replace(/([a-zA-Z]+)(\d+)/g, "$1 $2").replace(/\s+/g, " ");
  return val.replace(/(?:^|\s)\S/g, (char) => char.toUpperCase()).slice(0, 40);
};

export const formatSemester = (text: string): string =>
  text.replace(/[^0-9]/g, "").slice(0, 2);

export interface NormalizedHubFormValues {
  courseCode: string;
  courseName: string;
  credit: number;
  department: string;
  batch: string;
  semesterNumber: number;
  termOffer: string;
  section?: string;
}

export type FormValidationResult =
  | { isValid: true; normalized: NormalizedHubFormValues }
  | { isValid: false; errorTitle: string; errorMessage: string };

export const validateHubForm = (
  form: CreateHubFormState,
  isCR: boolean,
): FormValidationResult => {
  const courseCode = formatCourseCode(form.courseCode).trim();
  const courseName = formatCourseName(form.courseName).trim();
  const credit = parseFloat(formatCredit(form.credit));
  const department = form.department.trim();
  const batch = formatBatch(form.batch).trim();
  const semesterNumber = parseInt(formatSemester(form.semesterNumber), 10);
  const termOffer = formatTermOffer(form.termOffer).trim();
  const section = formatSection(form.section).trim() || undefined;

  if (!courseName) {
    return {
      isValid: false,
      errorTitle: "Course Name Required",
      errorMessage: "Please provide a valid course title.",
    };
  }

  if (!courseCode) {
    return {
      isValid: false,
      errorTitle: "Course Code Required",
      errorMessage: "Please enter a valid course code (e.g., CSE 3311).",
    };
  }

  if (isNaN(credit) || credit < MIN_HUB_CREDIT || credit > MAX_HUB_CREDIT) {
    return {
      isValid: false,
      errorTitle: "Invalid Credits",
      errorMessage: `Credits must be between ${MIN_HUB_CREDIT} and ${MAX_HUB_CREDIT}.`,
    };
  }

  if (!department) {
    return {
      isValid: false,
      errorTitle: "Department Required",
      errorMessage: "Please enter or select a department.",
    };
  }

  if (department.length > 120) {
    return {
      isValid: false,
      errorTitle: "Invalid Department",
      errorMessage: "Department name must be at most 120 characters.",
    };
  }

  if (!batch) {
    return {
      isValid: false,
      errorTitle: "Batch Required",
      errorMessage: "Please specify the cohort batch number.",
    };
  }

  if (isNaN(semesterNumber) || semesterNumber < 1 || semesterNumber > MAX_HUB_SEMESTER) {
    return {
      isValid: false,
      errorTitle: "Invalid Semester",
      errorMessage: `Semester number must be an integer between 1 and ${MAX_HUB_SEMESTER}.`,
    };
  }

  if (!termOffer) {
    return {
      isValid: false,
      errorTitle: "Term/Offer Required",
      errorMessage: "Please specify the academic term (e.g., Fall 2026).",
    };
  }

  if (isCR && !form.teacherId) {
    return {
      isValid: false,
      errorTitle: "Instructor Required",
      errorMessage: "Please assign a faculty teacher to this course.",
    };
  }

  return {
    isValid: true,
    normalized: {
      courseCode,
      courseName,
      credit,
      department,
      batch,
      semesterNumber,
      termOffer,
      section,
    },
  };
};
