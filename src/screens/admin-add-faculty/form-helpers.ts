import { universityPrograms } from "@/data/programs";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { RegisterTeacherInput } from "@/services/teacher-service";
import { AddFacultyFormData } from "./types";
import {
  isValidEmail,
  normalizeOptionalHttpUrl,
  sanitizeEmail,
  validatePasswordComplexity,
} from "./utils";

export function createInitialFormData(): AddFacultyFormData {
  return {
    teacherId: "",
    name: "",
    email: "",
    password: "",
    faculty: "",
    department: "",
    designation: "",
    officeRoom: "",
    dayOff: "",
    consultationSlots: [],
    advisoryBatch: "",
    expertiseFields: [],
    qualifications: [],
    linkedInUrl: "",
  };
}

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

export function getDepartmentsForFaculty(faculty: string): string[] {
  if (!faculty) {
    return [];
  }
  const progs = universityPrograms.filter((p) => p.faculty === faculty);
  const deps = progs.map((p) => p.department || cleanDepartmentName(p.name));
  return Array.from(new Set(deps)).filter(Boolean).sort();
}

export function extractRegistrationApiError(error: unknown): {
  status?: number;
  message?: string;
} {
  if (!error || typeof error !== "object") {
    return {};
  }
  const err = error as { response?: { status?: unknown } };
  const status =
    typeof err.response?.status === "number" ? err.response.status : undefined;
  const resolved = extractApiErrorMessage(error, "");
  return { status, message: resolved || undefined };
}

export function validateAndBuildRegisterTeacherPayload(
  formData: AddFacultyFormData,
): {
  payload?: RegisterTeacherInput;
  errorTitle?: string;
  errorMessage?: string;
} {
  const trimmedTeacherId = formData.teacherId.trim();
  const trimmedName = formData.name.trim();
  const trimmedEmail = sanitizeEmail(formData.email);
  const trimmedPassword = formData.password;

  if (
    !trimmedTeacherId ||
    !trimmedName ||
    !trimmedEmail ||
    !formData.faculty ||
    !formData.department ||
    !formData.designation
  ) {
    return {
      errorTitle: "Missing Required Fields",
      errorMessage:
        "Please fill out all required fields in Account Details and Academic Position.",
    };
  }

  if (!/^\d{1,20}$/.test(trimmedTeacherId)) {
    return {
      errorTitle: "Invalid Teacher ID",
      errorMessage: "Teacher ID must be a numeric integer (up to 20 digits).",
    };
  }

  if (trimmedName.length < 2) {
    return {
      errorTitle: "Invalid Name",
      errorMessage: "Full name must be at least 2 characters long.",
    };
  }

  if (!isValidEmail(trimmedEmail)) {
    return {
      errorTitle: "Invalid Email",
      errorMessage:
        "Please enter a valid institutional email address (e.g., name@smuct.ac.bd).",
    };
  }

  if (trimmedPassword.length > 0) {
    const passwordValidation = validatePasswordComplexity(trimmedPassword);
    if (!passwordValidation.isValid) {
      return {
        errorTitle: "Password Requirement",
        errorMessage:
          passwordValidation.message ||
          "Must be 8-128 characters with uppercase, lowercase, number, and special character.",
      };
    }
  }

  let parsedBatch: number | undefined;
  const batchDigits = formData.advisoryBatch.replace(/\D/g, "");
  if (batchDigits) {
    const candidate = parseInt(batchDigits, 10);
    if (isNaN(candidate) || candidate < 1 || candidate > 99999) {
      return {
        errorTitle: "Invalid Advisory Batch",
        errorMessage:
          "Advisory batch must be a positive number between 1 and 99999.",
      };
    }
    parsedBatch = candidate;
  }

  const normalizedLinkedIn = normalizeOptionalHttpUrl(formData.linkedInUrl);
  if (normalizedLinkedIn.error) {
    return {
      errorTitle: "Invalid LinkedIn URL",
      errorMessage: normalizedLinkedIn.error,
    };
  }

  return {
    payload: {
      teacherId: trimmedTeacherId,
      name: trimmedName,
      email: trimmedEmail,
      password: trimmedPassword.length > 0 ? trimmedPassword : undefined,
      faculty: formData.faculty.trim(),
      department: formData.department.trim(),
      designation: formData.designation.trim(),
      officeRoom: formData.officeRoom.trim() || undefined,
      dayOff: formData.dayOff.trim() || undefined,
      advisoryBatch: parsedBatch,
      consultationSlots:
        formData.consultationSlots.length > 0
          ? formData.consultationSlots.map((s) => ({
              day: s.day,
              startTime: s.startTime,
              endTime: s.endTime,
            }))
          : undefined,
      expertiseFields:
        formData.expertiseFields.length > 0
          ? formData.expertiseFields
          : undefined,
      academicQualifications:
        formData.qualifications.length > 0
          ? formData.qualifications.map((q) => ({
              degree: q.degree,
              field: q.field,
              institution: q.institution,
              passingYear: q.passingYear,
            }))
          : undefined,
      linkedInUrl: normalizedLinkedIn.value,
    },
  };
}
