import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";
import { useQueryClient } from "@tanstack/react-query";
import { registerTeacher } from "@/services/teacher-service";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { universityPrograms } from "@/data/programs";
import {
  AddFacultyFormData,
  AddFacultyFormHookReturn,
  ConsultationSlot,
  ManualCredentialsNotice,
  Qualification,
  SelectorType,
} from "../types";
import {
  DESIGNATIONS,
  DAYS_OF_WEEK,
  MAX_CONSULTATION_SLOTS,
  MAX_EXPERTISE_FIELDS,
  MAX_QUALIFICATIONS,
} from "../constants";
import {
  sanitizeTeacherId,
  capitalizeWords,
  sanitizeEmail,
  isValidEmail,
  validatePasswordComplexity,
  normalizeOptionalHttpUrl,
  sanitizeDigitsOnly,
} from "../utils";
import { sortQualifications } from "@/utils/qualification-order";

const CREDENTIALS_NOTICE_TTL_MS = 5 * 60 * 1000;

function createInitialFormData(): AddFacultyFormData {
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

interface ApiErrorShape {
  message?: unknown;
  response?: {
    status?: unknown;
    data?: {
      message?: unknown;
      error?: unknown;
      errorSources?: { message?: unknown }[];
    };
  };
}

function extractApiError(error: unknown): {
  status?: number;
  message?: string;
} {
  if (!error || typeof error !== "object") {
    return {};
  }
  const err = error as ApiErrorShape;
  const status =
    typeof err.response?.status === "number" ? err.response.status : undefined;
  const firstSource = err.response?.data?.errorSources?.[0]?.message;
  const message =
    (typeof firstSource === "string" && firstSource) ||
    (typeof err.response?.data?.message === "string" &&
      err.response.data.message) ||
    (typeof err.response?.data?.error === "string" && err.response.data.error) ||
    (typeof err.message === "string" && err.message) ||
    undefined;
  return { status, message };
}

// Helper to extract unique faculties
const UNIQUE_FACULTIES = Array.from(
  new Set(universityPrograms.map((p) => p.faculty))
).sort();

// Helper to clean department names
const cleanDepartmentName = (name: string) => {
  return name
    .replace(
      /^(Bachelor|Masters|Master|B\.Sc|BSS|BA|MA|MSS|MBA)\s*(\(Hons\))?\s*(of|in)?\s*/i,
      ""
    )
    .replace(/\s*\(.*\)\s*$/, "")
    .trim();
};

export function useAddFacultyForm(): AddFacultyFormHookReturn {
  const queryClient = useQueryClient();
  const { isOffline } = useNetworkStatus();
  const submittingRef = useRef(false);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [formData, setFormData] = useState<AddFacultyFormData>(
    createInitialFormData,
  );

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAvailabilityExpanded, setIsAvailabilityExpanded] = useState(false);
  const [isProfileExpanded, setIsProfileExpanded] = useState(false);
  const [manualCredentialsNotice, setManualCredentialsNotice] =
    useState<ManualCredentialsNotice | null>(null);

  // Active selector state (for bottom sheet / dropdown modal)
  const [activeSelector, setActiveSelector] = useState<SelectorType>(null);

  // Sub-modals for adding custom slots, qualifications, tags
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [isQualModalOpen, setIsQualModalOpen] = useState(false);
  const [isExpertiseModalOpen, setIsExpertiseModalOpen] = useState(false);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearNoticeTimer();
    };
  }, [clearNoticeTimer]);

  // Sanitized field update
  const updateField = useCallback(
    <K extends keyof AddFacultyFormData>(field: K, value: AddFacultyFormData[K]) => {
      if (field === "teacherId") {
        const sanitizedId = sanitizeTeacherId(value as string);
        setFormData((prev) => ({ ...prev, teacherId: sanitizedId }));
        return;
      }

      if (field === "name") {
        const formattedName = capitalizeWords(value as string);
        setFormData((prev) => ({ ...prev, name: formattedName }));
        return;
      }

      if (field === "email") {
        const sanitizedEmailVal = sanitizeEmail(value as string);
        setFormData((prev) => ({ ...prev, email: sanitizedEmailVal }));
        return;
      }

      if (field === "officeRoom" || field === "advisoryBatch") {
        const digitsOnly = sanitizeDigitsOnly(value as string);
        setFormData((prev) => ({ ...prev, [field]: digitsOnly }));
        return;
      }

      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const copyPassword = useCallback(async () => {
    if (!formData.password) {
      Toast.show({
        type: "info",
        text1: "Auto-Generated on Server",
        text2: "Leave blank to auto-generate a secure password on creation.",
      });
      return;
    }
    try {
      await Clipboard.setStringAsync(formData.password);
      Toast.show({
        type: "success",
        text1: "Password Copied",
        text2: "Temporary password copied to clipboard.",
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Clipboard Unavailable",
        text2: "Could not copy password to clipboard.",
      });
    }
  }, [formData.password]);

  const dismissManualCredentialsNotice = useCallback(() => {
    clearNoticeTimer();
    setManualCredentialsNotice(null);
  }, [clearNoticeTimer]);

  const copyManualCredentialsPassword = useCallback(async () => {
    if (!manualCredentialsNotice?.temporaryPassword) return;
    try {
      await Clipboard.setStringAsync(manualCredentialsNotice.temporaryPassword);
      Toast.show({
        type: "success",
        text1: "Password Copied",
        text2: `Temporary password for ${manualCredentialsNotice.email} copied.`,
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Clipboard Unavailable",
        text2: "Could not copy password to clipboard.",
      });
    }
  }, [manualCredentialsNotice]);

  // Filtered departments based on selected faculty
  const departmentOptions = useMemo(() => {
    if (!formData.faculty) {
      return [];
    }
    const progs = universityPrograms.filter((p) => p.faculty === formData.faculty);
    const deps = progs.map((p) => p.department || cleanDepartmentName(p.name));
    return Array.from(new Set(deps)).filter(Boolean).sort();
  }, [formData.faculty]);

  // Selector options routing
  const selectorOptions = useMemo(() => {
    switch (activeSelector) {
      case "faculty":
        return UNIQUE_FACULTIES;
      case "department":
        return departmentOptions;
      case "designation":
        return DESIGNATIONS;
      case "dayOff":
        return DAYS_OF_WEEK;
      default:
        return [];
    }
  }, [activeSelector, departmentOptions]);

  const selectorTitle = useMemo(() => {
    switch (activeSelector) {
      case "faculty":
        return "Select Faculty";
      case "department":
        return "Select Department";
      case "designation":
        return "Select Designation";
      case "dayOff":
        return "Select Official Day Off";
      default:
        return "";
    }
  }, [activeSelector]);

  const handleSelectOption = useCallback(
    (value: string) => {
      if (!activeSelector) return;
      if (activeSelector === "faculty") {
        setFormData((prev) =>
          prev.faculty === value
            ? prev
            : { ...prev, faculty: value, department: "" },
        );
      } else if (activeSelector === "department") {
        updateField("department", value);
      } else if (activeSelector === "designation") {
        updateField("designation", value);
      } else if (activeSelector === "dayOff") {
        setFormData((prev) => ({
          ...prev,
          dayOff: prev.dayOff === value ? "" : value,
        }));
      }
      setActiveSelector(null);
    },
    [activeSelector, updateField],
  );

  const openSelector = useCallback(
    (type: SelectorType) => {
      if (type === "department" && !formData.faculty) {
        Toast.show({
          type: "info",
          text1: "Faculty Required",
          text2: "Please select a faculty first to choose its department.",
        });
        return;
      }
      setActiveSelector(type);
    },
    [formData.faculty]
  );

  const closeSelectorModal = useCallback(() => {
    setActiveSelector(null);
  }, []);

  // Consultation slots management
  const addConsultationSlot = useCallback(
    (slot: Omit<ConsultationSlot, "id">) => {
      setFormData((prev) => {
        if (prev.consultationSlots.length >= MAX_CONSULTATION_SLOTS) {
          Toast.show({
            type: "info",
            text1: "Slot Limit Reached",
            text2: `Maximum ${MAX_CONSULTATION_SLOTS} consultation slots allowed.`,
          });
          return prev;
        }
        const newSlot: ConsultationSlot = {
          ...slot,
          id: `slot-${Date.now()}-${prev.consultationSlots.length}`,
        };
        return {
          ...prev,
          consultationSlots: [...prev.consultationSlots, newSlot],
        };
      });
    },
    []
  );

  const removeConsultationSlot = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      consultationSlots: prev.consultationSlots.filter((s) => s.id !== id),
    }));
  }, []);

  // Academic Profile actions
  const addExpertiseField = useCallback((field: string) => {
    const trimmed = field.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      if (prev.expertiseFields.includes(trimmed)) return prev;
      if (prev.expertiseFields.length >= MAX_EXPERTISE_FIELDS) {
        Toast.show({
          type: "info",
          text1: "Expertise Limit Reached",
          text2: `Maximum ${MAX_EXPERTISE_FIELDS} expertise fields allowed.`,
        });
        return prev;
      }
      return {
        ...prev,
        expertiseFields: [...prev.expertiseFields, trimmed],
      };
    });
  }, []);

  const removeExpertiseField = useCallback((field: string) => {
    setFormData((prev) => ({
      ...prev,
      expertiseFields: prev.expertiseFields.filter((f) => f !== field),
    }));
  }, []);

  const addQualification = useCallback(
    (qual: Omit<Qualification, "id">) => {
      setFormData((prev) => {
        if (prev.qualifications.length >= MAX_QUALIFICATIONS) {
          Toast.show({
            type: "info",
            text1: "Qualification Limit Reached",
            text2: `Maximum ${MAX_QUALIFICATIONS} academic qualifications allowed.`,
          });
          return prev;
        }
        const newQual: Qualification = {
          ...qual,
          id: `qual-${Date.now()}-${prev.qualifications.length}`,
        };
        return {
          ...prev,
          qualifications: sortQualifications(
            [...prev.qualifications, newQual],
            (q) => q.degree || q.field || "",
            (q) => q.passingYear || q.institution || "",
          ),
        };
      });
    },
    [],
  );

  const removeQualification = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      qualifications: prev.qualifications.filter((q) => q.id !== id),
    }));
  }, []);

  // Form Submission (returns true when registration succeeds)
  const handleSubmit = useCallback(async (): Promise<boolean> => {
    if (submittingRef.current || isLoading) return false;

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Reconnect to the internet to create a faculty account.",
      });
      return false;
    }

    const trimmedTeacherId = formData.teacherId.trim();
    const trimmedName = formData.name.trim();
    const trimmedEmail = sanitizeEmail(formData.email);
    const trimmedPassword = formData.password;

    // 1. Required fields check (password is optional; server generates CSPRNG password when blank)
    if (
      !trimmedTeacherId ||
      !trimmedName ||
      !trimmedEmail ||
      !formData.faculty ||
      !formData.department ||
      !formData.designation
    ) {
      Toast.show({
        type: "error",
        text1: "Missing Required Fields",
        text2: "Please fill out all required fields in Account Details and Academic Position.",
      });
      return false;
    }

    // 2. Teacher ID & Name validation
    if (!/^\d{1,20}$/.test(trimmedTeacherId)) {
      Toast.show({
        type: "error",
        text1: "Invalid Teacher ID",
        text2: "Teacher ID must be a numeric integer (up to 20 digits).",
      });
      return false;
    }

    if (trimmedName.length < 2) {
      Toast.show({
        type: "error",
        text1: "Invalid Name",
        text2: "Full name must be at least 2 characters long.",
      });
      return false;
    }

    // 3. Email format validation
    if (!isValidEmail(trimmedEmail)) {
      Toast.show({
        type: "error",
        text1: "Invalid Email",
        text2: "Please enter a valid institutional email address (e.g., name@smuct.ac.bd).",
      });
      return false;
    }

    // 4. Validate optional custom password if administrator entered one
    if (trimmedPassword.length > 0) {
      const passwordValidation = validatePasswordComplexity(trimmedPassword);
      if (!passwordValidation.isValid) {
        Toast.show({
          type: "error",
          text1: "Password Requirement",
          text2:
            passwordValidation.message ||
            "Must be 8-128 characters with uppercase, lowercase, number, and special character.",
        });
        return false;
      }
    }

    // 5. Advisory batch validation (positive integer 1..99999)
    let parsedBatch: number | undefined;
    const batchDigits = formData.advisoryBatch.replace(/\D/g, "");
    if (batchDigits) {
      const candidate = parseInt(batchDigits, 10);
      if (isNaN(candidate) || candidate < 1 || candidate > 99999) {
        Toast.show({
          type: "error",
          text1: "Invalid Advisory Batch",
          text2: "Advisory batch must be a positive number between 1 and 99999.",
        });
        return false;
      }
      parsedBatch = candidate;
    }

    // 6. Validate optional LinkedIn URL against http(s) safety checks
    const normalizedLinkedIn = normalizeOptionalHttpUrl(formData.linkedInUrl);
    if (normalizedLinkedIn.error) {
      Toast.show({
        type: "error",
        text1: "Invalid LinkedIn URL",
        text2: normalizedLinkedIn.error,
      });
      return false;
    }

    const payload = {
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
    };

    try {
      submittingRef.current = true;
      setIsLoading(true);
      const created = await registerTeacher(payload);

      void Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: ["teachersDirectory"] }),
        queryClient.invalidateQueries({ queryKey: ["adminUsers"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] }),
      ]);

      clearNoticeTimer();

      if (created?.welcomeEmailSent === false) {
        const fallbackPassword =
          created.temporaryPasswordFallback || trimmedPassword;
        if (fallbackPassword) {
          setManualCredentialsNotice({
            name: trimmedName,
            email: trimmedEmail,
            temporaryPassword: fallbackPassword,
          });
          noticeTimerRef.current = setTimeout(() => {
            setManualCredentialsNotice(null);
            noticeTimerRef.current = null;
          }, CREDENTIALS_NOTICE_TTL_MS);
        }
        Toast.show({
          type: "info",
          text1: "Account Created — Email Not Sent",
          text2: "Use the banner at the top to copy and share the temporary password.",
        });
      } else {
        setManualCredentialsNotice(null);
        Toast.show({
          type: "success",
          text1: "Faculty Account Created!",
          text2: `${trimmedName} registered and welcome email sent.`,
        });
      }

      // Reset form cleanly and stay on screen for batch onboarding
      setFormData(createInitialFormData());
      setShowPassword(false);
      setIsAvailabilityExpanded(false);
      setIsProfileExpanded(false);
      setActiveSelector(null);
      setIsSlotModalOpen(false);
      setIsQualModalOpen(false);
      setIsExpertiseModalOpen(false);
      return true;
    } catch (error: unknown) {
      // Preserve form inputs and expanded section states on error
      const { status, message: backendMessage } = extractApiError(error);

      if (status === 409) {
        Toast.show({
          type: "error",
          text1: "Account Already Exists",
          text2:
            backendMessage || "This Email or Teacher ID is already registered.",
        });
      } else if (status === 401 || status === 403) {
        Toast.show({
          type: "error",
          text1: "Unauthorized Action",
          text2:
            backendMessage ||
            "You do not have administrative permission to create faculty accounts.",
        });
      } else if (status === 429) {
        Toast.show({
          type: "error",
          text1: "Too Many Requests",
          text2:
            backendMessage ||
            "Please wait a moment before creating more faculty accounts.",
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Registration Failed",
          text2: backendMessage || "An unexpected error occurred.",
        });
      }
      return false;
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  }, [clearNoticeTimer, formData, isLoading, isOffline, queryClient]);

  return {
    formData,
    updateField,
    showPassword,
    setShowPassword,
    isLoading,
    isOffline,
    activeSelector,
    setActiveSelector: openSelector,
    selectorModalVisible: activeSelector !== null,
    selectorOptions,
    selectorTitle,
    handleSelectOption,
    closeSelectorModal,
    copyPassword,
    manualCredentialsNotice,
    dismissManualCredentialsNotice,
    copyManualCredentialsPassword,

    isAvailabilityExpanded,
    setIsAvailabilityExpanded,
    addConsultationSlot,
    removeConsultationSlot,

    isProfileExpanded,
    setIsProfileExpanded,
    addExpertiseField,
    removeExpertiseField,
    addQualification,
    removeQualification,

    handleSubmit,

    isSlotModalOpen,
    setIsSlotModalOpen,
    isQualModalOpen,
    setIsQualModalOpen,
    isExpertiseModalOpen,
    setIsExpertiseModalOpen,
  };
}
