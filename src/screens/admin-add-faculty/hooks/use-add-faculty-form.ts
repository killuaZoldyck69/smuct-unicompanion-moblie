import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";
import { useQueryClient } from "@tanstack/react-query";
import { registerTeacher } from "@/services/teacher-service";
import { useNetworkStatus } from "@/hooks/use-network-status";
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
  sanitizeDigitsOnly,
} from "../utils";
import {
  UNIQUE_FACULTIES,
  createInitialFormData,
  extractRegistrationApiError,
  getDepartmentsForFaculty,
  validateAndBuildRegisterTeacherPayload,
} from "../form-helpers";
import { sortQualifications } from "@/utils/qualification-order";

const CREDENTIALS_NOTICE_TTL_MS = 5 * 60 * 1000;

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
  const [activeSelector, setActiveSelector] = useState<SelectorType>(null);
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [isQualModalOpen, setIsQualModalOpen] = useState(false);
  const [isExpertiseModalOpen, setIsExpertiseModalOpen] = useState(false);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearNoticeTimer, [clearNoticeTimer]);

  const updateField = useCallback(
    <K extends keyof AddFacultyFormData>(field: K, value: AddFacultyFormData[K]) => {
      if (field === "teacherId") {
        setFormData((prev) => ({ ...prev, teacherId: sanitizeTeacherId(value as string) }));
        return;
      }
      if (field === "name") {
        setFormData((prev) => ({ ...prev, name: capitalizeWords(value as string) }));
        return;
      }
      if (field === "email") {
        setFormData((prev) => ({ ...prev, email: sanitizeEmail(value as string) }));
        return;
      }
      if (field === "officeRoom" || field === "advisoryBatch") {
        setFormData((prev) => ({ ...prev, [field]: sanitizeDigitsOnly(value as string) }));
        return;
      }
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    [],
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

  const departmentOptions = useMemo(
    () => getDepartmentsForFaculty(formData.faculty),
    [formData.faculty],
  );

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
          prev.faculty === value ? prev : { ...prev, faculty: value, department: "" },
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
    [formData.faculty],
  );

  const closeSelectorModal = useCallback(() => setActiveSelector(null), []);

  const addConsultationSlot = useCallback((slot: Omit<ConsultationSlot, "id">) => {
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
      return { ...prev, consultationSlots: [...prev.consultationSlots, newSlot] };
    });
  }, []);

  const removeConsultationSlot = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      consultationSlots: prev.consultationSlots.filter((s) => s.id !== id),
    }));
  }, []);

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
      return { ...prev, expertiseFields: [...prev.expertiseFields, trimmed] };
    });
  }, []);

  const removeExpertiseField = useCallback((field: string) => {
    setFormData((prev) => ({
      ...prev,
      expertiseFields: prev.expertiseFields.filter((f) => f !== field),
    }));
  }, []);

  const addQualification = useCallback((qual: Omit<Qualification, "id">) => {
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
  }, []);

  const removeQualification = useCallback((id: string) => {
    setFormData((prev) => ({
      ...prev,
      qualifications: prev.qualifications.filter((q) => q.id !== id),
    }));
  }, []);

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

    const { payload, errorTitle, errorMessage } =
      validateAndBuildRegisterTeacherPayload(formData);
    if (!payload) {
      Toast.show({
        type: "error",
        text1: errorTitle || "Invalid Input",
        text2: errorMessage || "Please check all required fields.",
      });
      return false;
    }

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
          created.temporaryPasswordFallback || payload.password;
        if (fallbackPassword) {
          setManualCredentialsNotice({
            name: payload.name,
            email: payload.email,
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
          text2: `${payload.name} registered and welcome email sent.`,
        });
      }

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
      const { status, message: backendMessage } = extractRegistrationApiError(error);
      const titleByStatus: Record<number, { title: string; fallback: string }> = {
        409: { title: "Account Already Exists", fallback: "This Email or Teacher ID is already registered." },
        401: { title: "Unauthorized Action", fallback: "You do not have administrative permission to create faculty accounts." },
        403: { title: "Unauthorized Action", fallback: "You do not have administrative permission to create faculty accounts." },
        429: { title: "Too Many Requests", fallback: "Please wait a moment before creating more faculty accounts." },
      };
      const meta = status ? titleByStatus[status] : undefined;
      Toast.show({
        type: "error",
        text1: meta?.title || "Registration Failed",
        text2: backendMessage || meta?.fallback || "An unexpected error occurred.",
      });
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
