import { BLOOD_GROUP_UI_TO_API } from "../../../constants";
import { UpdateAdminStudentProfilePayload } from "../../../types";
import {
  capitalizeWords,
  isValidOptionalPhoneNumber,
  normalizeOptionalHttpUrl,
} from "../../../utils";

export interface StudentFormDraft {
  name: string;
  phoneNumber: string;
  bloodGroup: string | null;
  studentId: string;
  program: string;
  faculty: string;
  department: string;
  batch: string;
  currentSemester: number;
  section: string;
  currentTerm: string;
  isCR: boolean;
  skills: string[];
  linkedInUrl: string;
  personalWebsiteUrl: string;
}

export function validateAndBuildStudentPayload(draft: StudentFormDraft): {
  payload?: UpdateAdminStudentProfilePayload;
  errorTitle?: string;
  errorMessage?: string;
} {
  const cleanName = capitalizeWords(draft.name.trim());
  if (cleanName.length < 2) {
    return {
      errorTitle: "Invalid Name",
      errorMessage: "Student name must be at least 2 characters.",
    };
  }

  const cleanStudentId = draft.studentId.trim();
  if (!cleanStudentId) {
    return {
      errorTitle: "Missing Student ID",
      errorMessage: "Student ID is required.",
    };
  }

  const cleanFaculty = draft.faculty.trim();
  const cleanDepartment = draft.department.trim();
  if (!cleanFaculty || !cleanDepartment) {
    return {
      errorTitle: "Affiliation Required",
      errorMessage: "Please select both faculty and department.",
    };
  }

  const phoneCheck = isValidOptionalPhoneNumber(draft.phoneNumber);
  if (phoneCheck.error) {
    return {
      errorTitle: "Invalid Phone Number",
      errorMessage: phoneCheck.error,
    };
  }

  const linkedInCheck = normalizeOptionalHttpUrl(
    draft.linkedInUrl,
    "LinkedIn URL",
  );
  if (linkedInCheck.error) {
    return { errorTitle: "Invalid URL", errorMessage: linkedInCheck.error };
  }

  const websiteCheck = normalizeOptionalHttpUrl(
    draft.personalWebsiteUrl,
    "website URL",
  );
  if (websiteCheck.error) {
    return { errorTitle: "Invalid URL", errorMessage: websiteCheck.error };
  }

  const dbBloodGroup =
    draft.bloodGroup && BLOOD_GROUP_UI_TO_API[draft.bloodGroup]
      ? BLOOD_GROUP_UI_TO_API[draft.bloodGroup]
      : null;

  return {
    payload: {
      name: cleanName,
      phoneNumber: phoneCheck.cleanPhone,
      bloodGroup: dbBloodGroup,
      studentId: cleanStudentId,
      faculty: cleanFaculty,
      department: cleanDepartment,
      program: draft.program.trim() || undefined,
      batch: draft.batch.trim() || undefined,
      currentSemester: Number(draft.currentSemester) || 1,
      section: draft.section.trim() || "A",
      currentTerm: draft.currentTerm.trim() || null,
      isCR: draft.isCR,
      skills: draft.skills.length > 0 ? draft.skills : [],
      linkedInUrl: linkedInCheck.value,
      personalWebsiteUrl: websiteCheck.value,
    },
  };
}
