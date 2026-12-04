import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView } from "react-native";
import Toast from "react-native-toast-message";

import { getDepartmentShortName } from "@/data/programs";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { sortQualifications } from "@/utils/qualification-order";
import {
  ADMIN_USERS_MAX_CONSULTATION_SLOTS,
  ADMIN_USERS_MAX_EXPERTISE_FIELDS,
  ADMIN_USERS_MAX_QUALIFICATIONS,
  DESIGNATION_OPTIONS,
} from "../../../constants";
import { AdminUser, UpdateAdminTeacherProfilePayload } from "../../../types";
import {
  capitalizeWords,
  formatBangladeshPhoneInput,
  getDepartmentsForFaculty,
  getFacultyOptions,
} from "../../../utils";
import {
  buildTeacherInitialValues,
  EditableConsultationSlot,
  EditableQualification,
  validateAndBuildTeacherPayload,
} from "./teacher-profile-helpers";

export type TeacherSelectorKind = "designation" | "faculty" | "department";

interface UseEditTeacherProfileFormParams {
  visible: boolean;
  user: AdminUser;
  onClose: () => void;
  onSave: (
    userId: string,
    data: UpdateAdminTeacherProfilePayload,
  ) => Promise<unknown> | void;
  isSaving: boolean;
}

export function useEditTeacherProfileForm({
  visible,
  user,
  onClose,
  onSave,
  isSaving,
}: UseEditTeacherProfileFormParams) {
  const profile = user.teacherProfile;
  const submittingRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const hydratedUserIdRef = useRef<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const nextLocalIdRef = useRef(0);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+880");
  const [bloodGroup, setBloodGroup] = useState<string | null>(null);
  const [designation, setDesignation] = useState("Lecturer");
  const [administrativeRole, setAdministrativeRole] = useState<string | null>(null);
  const [department, setDepartment] = useState("CSE");
  const [faculty, setFaculty] = useState("");
  const [advisoryBatch, setAdvisoryBatch] = useState("");
  const [activeSelector, setActiveSelector] = useState<TeacherSelectorKind | null>(null);
  const [officeRoom, setOfficeRoom] = useState("");
  const [dayOff, setDayOff] = useState("");
  const [consultationSlots, setConsultationSlots] = useState<EditableConsultationSlot[]>([]);
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [personalWebsiteUrl, setPersonalWebsiteUrl] = useState("");
  const [expertiseFields, setExpertiseFields] = useState<string[]>([]);
  const [newExpertiseInput, setNewExpertiseInput] = useState("");
  const [qualifications, setQualifications] = useState<EditableQualification[]>([]);
  const [newQualDegree, setNewQualDegree] = useState("");
  const [newQualField, setNewQualField] = useState("");
  const [newQualInstitution, setNewQualInstitution] = useState("");
  const [isAddingQual, setIsAddingQual] = useState(false);

  const handleNameChange = useCallback((val: string) => setName(capitalizeWords(val)), []);
  const handlePhoneChange = useCallback((val: string) => setPhoneNumber(formatBangladeshPhoneInput(val)), []);
  const handleOfficeRoomChange = useCallback((val: string) => setOfficeRoom(val.replace(/\D/g, "")), []);

  const facultyOptions = useMemo(() => getFacultyOptions(faculty), [faculty]);
  const departmentOptions = useMemo(
    () => getDepartmentsForFaculty(faculty, department),
    [faculty, department],
  );

  const selectorTitle = useMemo(() => {
    if (activeSelector === "designation") return "Select Academic Designation";
    if (activeSelector === "faculty") return "Select Faculty Division";
    if (activeSelector === "department") return "Select Department";
    return "";
  }, [activeSelector]);

  const selectorOptions = useMemo(() => {
    if (activeSelector === "designation") return [...DESIGNATION_OPTIONS];
    if (activeSelector === "faculty") return facultyOptions;
    if (activeSelector === "department") return departmentOptions;
    return [];
  }, [activeSelector, facultyOptions, departmentOptions]);

  const currentSelectorValue = useMemo(() => {
    if (activeSelector === "designation") return designation;
    if (activeSelector === "faculty") {
      return facultyOptions.find((f) => f.toLowerCase() === faculty.toLowerCase()) || faculty;
    }
    if (activeSelector === "department") {
      return (
        departmentOptions.find(
          (d) =>
            d.toLowerCase() === department.toLowerCase() ||
            getDepartmentShortName(d).toLowerCase() === department.toLowerCase(),
        ) || department
      );
    }
    return "";
  }, [activeSelector, designation, faculty, department, facultyOptions, departmentOptions]);

  const handleCloseSelector = useCallback(() => setActiveSelector(null), []);
  const handleCloseSlotModal = useCallback(() => setIsSlotModalOpen(false), []);

  const handleRequestClose = useCallback(() => {
    if (!isSaving && !submittingRef.current) onClose();
  }, [isSaving, onClose]);

  const handleSelectOption = useCallback(
    (value: string) => {
      if (!activeSelector) return;
      if (activeSelector === "designation") {
        setDesignation(value);
      } else if (activeSelector === "faculty") {
        if (faculty !== value) {
          setFaculty(value);
          const allowedDeps = getDepartmentsForFaculty(value).map((d) => d.toLowerCase());
          if (department && !allowedDeps.includes(department.toLowerCase())) {
            setDepartment("");
          }
        }
      } else if (activeSelector === "department") {
        setDepartment(value);
      }
      setActiveSelector(null);
    },
    [activeSelector, faculty, department],
  );

  const handleDepartmentPress = useCallback(() => {
    if (!faculty) {
      Toast.show({
        type: "info",
        text1: "Faculty Required",
        text2: "Please select a faculty first to choose its department.",
      });
      return;
    }
    setActiveSelector("department");
  }, [faculty]);

  // Sync initial state only when opening or switching users
  useEffect(() => {
    const wasVisible = wasVisibleRef.current;
    wasVisibleRef.current = visible;

    if (!visible) {
      setActiveSelector(null);
      setIsSlotModalOpen(false);
      hydratedUserIdRef.current = null;
      return;
    }
    if (wasVisible && hydratedUserIdRef.current === user.id) return;
    hydratedUserIdRef.current = user.id;

    const initial = buildTeacherInitialValues(user, profile);
    setName(initial.name);
    setPhoneNumber(initial.phoneNumber);
    setBloodGroup(initial.bloodGroup);
    setDesignation(initial.designation);
    setAdministrativeRole(initial.administrativeRole);
    setDepartment(initial.department);
    setFaculty(initial.faculty);
    setAdvisoryBatch(initial.advisoryBatch);
    setOfficeRoom(initial.officeRoom);
    setDayOff(initial.dayOff);
    setConsultationSlots(initial.consultationSlots);
    setIsSlotModalOpen(false);
    setLinkedInUrl(initial.linkedInUrl);
    setPersonalWebsiteUrl(initial.personalWebsiteUrl);
    setExpertiseFields(initial.expertiseFields);
    setNewExpertiseInput("");
    setQualifications(initial.qualifications);
    setIsAddingQual(false);
    setNewQualDegree("");
    setNewQualField("");
    setNewQualInstitution("");
  }, [visible, user, profile]);

  const handleAddExpertise = useCallback(() => {
    const trimmed = newExpertiseInput.trim();
    if (!trimmed) return;
    if (expertiseFields.length >= ADMIN_USERS_MAX_EXPERTISE_FIELDS) {
      Toast.show({
        type: "error",
        text1: "Limit Reached",
        text2: `Maximum ${ADMIN_USERS_MAX_EXPERTISE_FIELDS} expertise fields can be added.`,
      });
      return;
    }
    if (expertiseFields.some((e) => e.toLowerCase() === trimmed.toLowerCase())) {
      Toast.show({
        type: "info",
        text1: "Already Added",
        text2: `"${trimmed}" is already in the expertise list.`,
      });
      return;
    }
    setExpertiseFields((prev) => [...prev, trimmed]);
    setNewExpertiseInput("");
  }, [newExpertiseInput, expertiseFields]);

  const handleRemoveExpertise = useCallback((item: string) => {
    setExpertiseFields((prev) => prev.filter((e) => e !== item));
  }, []);

  const handleAddQualification = useCallback(() => {
    const cleanDegree = newQualDegree.trim();
    const cleanField = newQualField.trim();
    const cleanInst = newQualInstitution.trim();

    if (!cleanDegree && !cleanInst) {
      Toast.show({
        type: "error",
        text1: "Missing Details",
        text2: "Please enter at least a degree or institution name.",
      });
      return;
    }
    if (qualifications.length >= ADMIN_USERS_MAX_QUALIFICATIONS) {
      Toast.show({
        type: "error",
        text1: "Limit Reached",
        text2: `Maximum ${ADMIN_USERS_MAX_QUALIFICATIONS} academic qualifications can be added.`,
      });
      return;
    }

    setQualifications((prev) =>
      sortQualifications(
        [
          ...prev,
          {
            id: `q_new_${Date.now()}_${++nextLocalIdRef.current}`,
            degree: cleanDegree,
            field: cleanField,
            institution: cleanInst,
          },
        ],
        (q) => q.degree,
      ),
    );
    setNewQualDegree("");
    setNewQualField("");
    setNewQualInstitution("");
    setIsAddingQual(false);
  }, [newQualDegree, newQualField, newQualInstitution, qualifications.length]);

  const handleRemoveQualification = useCallback((id: string) => {
    setQualifications((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const handleToggleAddingQual = useCallback(() => {
    setIsAddingQual((prev) => {
      const next = !prev;
      if (next) {
        requestAnimationFrame(() =>
          scrollViewRef.current?.scrollToEnd({ animated: true }),
        );
      }
      return next;
    });
  }, []);

  const handleAddSlot = useCallback(
    (newSlot: Omit<EditableConsultationSlot, "id">) => {
      if (consultationSlots.length >= ADMIN_USERS_MAX_CONSULTATION_SLOTS) {
        Toast.show({
          type: "error",
          text1: "Limit Reached",
          text2: `Maximum ${ADMIN_USERS_MAX_CONSULTATION_SLOTS} consultation slots can be added.`,
        });
        setIsSlotModalOpen(false);
        return;
      }
      setConsultationSlots((prev) => [
        ...prev,
        { ...newSlot, id: `slot_${Date.now()}_${++nextLocalIdRef.current}` },
      ]);
      setIsSlotModalOpen(false);
    },
    [consultationSlots.length],
  );

  const handleRemoveSlot = useCallback((id: string) => {
    setConsultationSlots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleSave = useCallback(async () => {
    if (isSaving || submittingRef.current) return;

    const { payload, errorTitle, errorMessage } = validateAndBuildTeacherPayload({
      name, phoneNumber, bloodGroup, designation, administrativeRole,
      faculty, department, officeRoom, dayOff, consultationSlots,
      advisoryBatch, expertiseFields, qualifications, linkedInUrl, personalWebsiteUrl,
    });

    if (!payload) {
      Toast.show({
        type: "error",
        text1: errorTitle || "Invalid Input",
        text2: errorMessage || "Please check all fields and try again.",
      });
      return;
    }

    submittingRef.current = true;
    try {
      await onSave(user.id, payload);
      onClose();
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: extractApiErrorMessage(
          err,
          "Failed to save faculty profile changes. Please try again.",
        ),
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    isSaving, name, phoneNumber, bloodGroup, designation, administrativeRole,
    faculty, department, officeRoom, dayOff, consultationSlots,
    advisoryBatch, expertiseFields, qualifications, linkedInUrl, personalWebsiteUrl,
    onSave, user.id, onClose,
  ]);

  return {
    profile, scrollViewRef, name, handleNameChange, phoneNumber, handlePhoneChange,
    bloodGroup, setBloodGroup, designation, administrativeRole, setAdministrativeRole,
    department, faculty, advisoryBatch, setAdvisoryBatch, activeSelector, setActiveSelector,
    selectorTitle, selectorOptions, currentSelectorValue, handleCloseSelector,
    handleSelectOption, handleDepartmentPress, officeRoom, handleOfficeRoomChange,
    dayOff, setDayOff, consultationSlots, isSlotModalOpen, setIsSlotModalOpen,
    handleCloseSlotModal, handleAddSlot, handleRemoveSlot, linkedInUrl, setLinkedInUrl,
    personalWebsiteUrl, setPersonalWebsiteUrl, expertiseFields, newExpertiseInput,
    setNewExpertiseInput, handleAddExpertise, handleRemoveExpertise, qualifications,
    newQualDegree, setNewQualDegree, newQualField, setNewQualField,
    newQualInstitution, setNewQualInstitution, isAddingQual, setIsAddingQual,
    handleToggleAddingQual, handleAddQualification, handleRemoveQualification,
    handleRequestClose, handleSave,
  };
}
