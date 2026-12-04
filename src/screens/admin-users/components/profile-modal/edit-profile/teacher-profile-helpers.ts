import { sortQualifications } from "@/utils/qualification-order";
import { BLOOD_GROUP_API_TO_UI, BLOOD_GROUP_UI_TO_API } from "../../../constants";
import {
  AdminUser,
  ConsultationSlot,
  TeacherProfile,
  UpdateAdminTeacherProfilePayload,
} from "../../../types";
import {
  capitalizeWords,
  isValidOptionalPhoneNumber,
  normalizeBangladeshPhone,
  normalizeOptionalHttpUrl,
  resolveDefaultFacultyForDepartment,
} from "../../../utils";

export interface EditableConsultationSlot {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
}

export interface EditableQualification {
  id: string;
  degree: string;
  field: string;
  institution: string;
}

export interface TeacherFormDraft {
  name: string;
  phoneNumber: string;
  bloodGroup: string | null;
  designation: string;
  administrativeRole: string | null;
  faculty: string;
  department: string;
  officeRoom: string;
  dayOff: string;
  consultationSlots: EditableConsultationSlot[];
  advisoryBatch: string;
  expertiseFields: string[];
  qualifications: EditableQualification[];
  linkedInUrl: string;
  personalWebsiteUrl: string;
}

export function parseConsultationSlots(
  rawSlots: TeacherProfile["consultationSlots"],
): EditableConsultationSlot[] {
  if (!Array.isArray(rawSlots) || rawSlots.length === 0) {
    return [];
  }
  return rawSlots.map((slot: ConsultationSlot, idx: number) => ({
    id: slot.id || `slot_${idx}`,
    day: slot.day || slot.days || "Monday",
    startTime:
      slot.startTime ||
      (slot.time ? slot.time.split(/[-–—]/)[0]?.trim() : "10:00 AM"),
    endTime:
      slot.endTime ||
      (slot.time ? slot.time.split(/[-–—]/)[1]?.trim() : "11:00 AM"),
  }));
}

export function parseExpertiseFields(
  rawExp: TeacherProfile["expertiseFields"],
): string[] {
  if (Array.isArray(rawExp)) {
    return rawExp.filter((e) => typeof e === "string" && e.trim());
  }
  if (typeof rawExp === "string" && rawExp.trim()) {
    try {
      const parsed = JSON.parse(rawExp);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (e): e is string => typeof e === "string" && e.trim().length > 0,
        );
      }
    } catch {
      return rawExp
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export function parseAcademicQualifications(
  rawQual: TeacherProfile["academicQualifications"],
): EditableQualification[] {
  const parsed: EditableQualification[] = [];
  if (Array.isArray(rawQual)) {
    rawQual.forEach((q, idx) => {
      if (!q) return;
      if (typeof q === "string") {
        const parts = q.split(" - ");
        parsed.push({
          id: `q_${idx}`,
          degree: parts[0]?.trim() || "",
          field: "",
          institution: parts.slice(1).join(" - ").trim() || "",
        });
      } else if (typeof q === "object") {
        parsed.push({
          id: q.id || `q_${idx}`,
          degree: q.degree || "",
          field: q.field || "",
          institution: q.institution || q.institute || "",
        });
      }
    });
  } else if (typeof rawQual === "object" && rawQual !== null) {
    Object.entries(rawQual).forEach(([key, val], idx) => {
      parsed.push({
        id: `q_${idx}`,
        degree: key,
        field: "",
        institution: typeof val === "string" ? val : "",
      });
    });
  }
  return sortQualifications(parsed, (q) => q.degree);
}

export function buildTeacherInitialValues(
  user: Pick<AdminUser, "name" | "phoneNumber" | "bloodGroup">,
  profile?: TeacherProfile | null,
): TeacherFormDraft {
  const rawBlood = user.bloodGroup || null;
  return {
    name: capitalizeWords(user.name || ""),
    phoneNumber: normalizeBangladeshPhone(user.phoneNumber),
    bloodGroup: rawBlood ? BLOOD_GROUP_API_TO_UI[rawBlood] || rawBlood : null,
    designation: profile?.designation || "Lecturer",
    administrativeRole: profile?.administrativeRole || null,
    department: profile?.department || "",
    faculty: resolveDefaultFacultyForDepartment(
      profile?.faculty,
      profile?.department,
    ),
    advisoryBatch:
      profile?.advisoryBatch !== null && profile?.advisoryBatch !== undefined
        ? String(profile.advisoryBatch)
        : "",
    officeRoom: profile?.officeRoom || "",
    dayOff: profile?.dayOff || "",
    consultationSlots: parseConsultationSlots(profile?.consultationSlots),
    linkedInUrl: profile?.linkedInUrl || "",
    personalWebsiteUrl: profile?.personalWebsiteUrl || "",
    expertiseFields: parseExpertiseFields(profile?.expertiseFields),
    qualifications: parseAcademicQualifications(
      profile?.academicQualifications,
    ),
  };
}

export function validateAndBuildTeacherPayload(draft: TeacherFormDraft): {
  payload?: UpdateAdminTeacherProfilePayload;
  errorTitle?: string;
  errorMessage?: string;
} {
  const cleanName = capitalizeWords(draft.name.trim());
  if (cleanName.length < 2) {
    return {
      errorTitle: "Invalid Name",
      errorMessage: "Faculty name must be at least 2 characters.",
    };
  }

  const cleanFaculty = draft.faculty.trim();
  const cleanDept = draft.department.trim();
  if (!cleanFaculty || !cleanDept) {
    return {
      errorTitle: "Affiliation Required",
      errorMessage: "Please select both a faculty division and a department.",
    };
  }

  const phoneCheck = isValidOptionalPhoneNumber(draft.phoneNumber);
  if (phoneCheck.error) {
    return {
      errorTitle: "Invalid Phone Number",
      errorMessage: phoneCheck.error,
    };
  }

  const trimmedBatch = draft.advisoryBatch.trim();
  let batchNum: number | null = null;
  if (trimmedBatch) {
    if (!/^\d+$/.test(trimmedBatch)) {
      return {
        errorTitle: "Invalid Advisory Batch",
        errorMessage: "Advisory batch must be a positive whole number.",
      };
    }
    const parsedBatch = parseInt(trimmedBatch, 10);
    if (parsedBatch < 1 || parsedBatch > 99999) {
      return {
        errorTitle: "Invalid Advisory Batch",
        errorMessage: "Advisory batch must be between 1 and 99999.",
      };
    }
    batchNum = parsedBatch;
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

  const cleanSlots =
    draft.consultationSlots.length > 0
      ? draft.consultationSlots.map((s) => ({
          day: s.day,
          startTime: s.startTime,
          endTime: s.endTime,
        }))
      : null;

  const dbBloodGroup =
    draft.bloodGroup && BLOOD_GROUP_UI_TO_API[draft.bloodGroup]
      ? BLOOD_GROUP_UI_TO_API[draft.bloodGroup]
      : null;

  const sortedValidQuals = sortQualifications(
    draft.qualifications.filter((q) => q.degree.trim() || q.institution.trim()),
    (q) => q.degree,
  );
  const formattedQuals = sortedValidQuals.map((q) => ({
    degree: q.degree.trim() || "Degree",
    field: q.field.trim() || q.degree.trim() || "Academics",
    institution: q.institution.trim() || "University",
  }));

  return {
    payload: {
      name: cleanName,
      phoneNumber: phoneCheck.cleanPhone,
      bloodGroup: dbBloodGroup,
      designation: draft.designation.trim() || "Lecturer",
      administrativeRole: draft.administrativeRole
        ? draft.administrativeRole.trim()
        : null,
      department: cleanDept,
      faculty: cleanFaculty,
      officeRoom: draft.officeRoom.trim() || null,
      dayOff: draft.dayOff.trim() || null,
      consultationSlots: cleanSlots,
      advisoryBatch: batchNum,
      expertiseFields:
        draft.expertiseFields.length > 0 ? draft.expertiseFields : [],
      academicQualifications:
        formattedQuals.length > 0 ? formattedQuals : null,
      linkedInUrl: linkedInCheck.value,
      personalWebsiteUrl: websiteCheck.value,
    },
  };
}
