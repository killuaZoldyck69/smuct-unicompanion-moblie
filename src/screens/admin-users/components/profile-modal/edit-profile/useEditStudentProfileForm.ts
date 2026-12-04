import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";

import { universityPrograms } from "@/data/programs";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import {
  ADMIN_USERS_MAX_SKILLS,
  BLOOD_GROUP_API_TO_UI,
} from "../../../constants";
import { AdminUser, UpdateAdminStudentProfilePayload } from "../../../types";
import {
  capitalizeWords,
  cleanDepartmentName,
  formatBangladeshPhoneInput,
  getDepartmentsForFaculty,
  getFacultyOptions,
  normalizeBangladeshPhone,
  resolveDefaultFacultyForDepartment,
} from "../../../utils";
import { validateAndBuildStudentPayload } from "./student-profile-helpers";

export type StudentSelectorKind = "program" | "faculty" | "department";

interface UseEditStudentProfileFormParams {
  visible: boolean;
  user: AdminUser;
  onClose: () => void;
  onSave: (
    userId: string,
    data: UpdateAdminStudentProfilePayload,
  ) => Promise<unknown> | void;
  isSaving: boolean;
}

export function useEditStudentProfileForm({
  visible,
  user,
  onClose,
  onSave,
  isSaving,
}: UseEditStudentProfileFormParams) {
  const profile = user.studentProfile;
  const submittingRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const hydratedUserIdRef = useRef<string | null>(null);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+880");
  const [bloodGroup, setBloodGroup] = useState<string | null>(null);
  const [studentId, setStudentId] = useState("");
  const [program, setProgram] = useState("");
  const [department, setDepartment] = useState("");
  const [faculty, setFaculty] = useState("");
  const [batch, setBatch] = useState("");
  const [currentSemester, setCurrentSemester] = useState<number>(1);
  const [section, setSection] = useState("A");
  const [currentTerm, setCurrentTerm] = useState("");
  const [isCR, setIsCR] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [personalWebsiteUrl, setPersonalWebsiteUrl] = useState("");
  const [activeSelector, setActiveSelector] =
    useState<StudentSelectorKind | null>(null);

  const handleNameChange = useCallback((val: string) => {
    setName(capitalizeWords(val));
  }, []);

  const handlePhoneChange = useCallback((val: string) => {
    setPhoneNumber(formatBangladeshPhoneInput(val));
  }, []);

  const programOptions = useMemo(
    () => universityPrograms.map((p) => p.name).sort(),
    [],
  );
  const facultyOptions = useMemo(() => getFacultyOptions(faculty), [faculty]);
  const departmentOptions = useMemo(
    () => getDepartmentsForFaculty(faculty, department),
    [faculty, department],
  );

  const handleCloseSelector = useCallback(() => {
    setActiveSelector(null);
  }, []);

  const handleRequestClose = useCallback(() => {
    if (!isSaving && !submittingRef.current) {
      onClose();
    }
  }, [isSaving, onClose]);

  const handleSelectorSelect = useCallback(
    (value: string) => {
      if (!activeSelector) return;

      if (activeSelector === "program") {
        setProgram(value);
        const matched = universityPrograms.find(
          (p) => p.name.toLowerCase() === value.toLowerCase(),
        );
        if (matched) {
          setDepartment(matched.department || cleanDepartmentName(matched.name));
          setFaculty(matched.faculty);
        }
      } else if (activeSelector === "faculty") {
        if (faculty !== value) {
          setFaculty(value);
          const allowedDeps = getDepartmentsForFaculty(value).map((d) =>
            d.toLowerCase(),
          );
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

  // Hydrate form only on open transition or user switch so refetches do not wipe unsaved edits
  useEffect(() => {
    const wasVisible = wasVisibleRef.current;
    wasVisibleRef.current = visible;

    if (!visible) {
      setActiveSelector(null);
      hydratedUserIdRef.current = null;
      return;
    }

    if (wasVisible && hydratedUserIdRef.current === user.id) {
      return;
    }
    hydratedUserIdRef.current = user.id;

    setName(capitalizeWords(user.name || ""));
    setPhoneNumber(normalizeBangladeshPhone(user.phoneNumber));

    const rawBlood = user.bloodGroup || null;
    setBloodGroup(
      rawBlood ? BLOOD_GROUP_API_TO_UI[rawBlood] || rawBlood : null,
    );

    setStudentId(profile?.studentId || "");
    setProgram(profile?.program || "");
    setDepartment(profile?.department || "");
    setFaculty(
      resolveDefaultFacultyForDepartment(
        profile?.faculty,
        profile?.department,
      ),
    );
    setBatch(profile?.batch ? String(profile.batch) : "");
    setCurrentSemester(
      profile?.currentSemester ? Number(profile.currentSemester) : 1,
    );
    setSection(profile?.section || "A");
    setCurrentTerm(profile?.currentTerm || "");
    setIsCR(Boolean(profile?.isCR));

    const rawSkills = profile?.skills;
    setSkills(
      Array.isArray(rawSkills)
        ? rawSkills.filter((s) => typeof s === "string" && s.trim())
        : [],
    );
    setNewSkillInput("");
    setLinkedInUrl(profile?.linkedInUrl || "");
    setPersonalWebsiteUrl(profile?.personalWebsiteUrl || "");
  }, [visible, user, profile]);

  const handleAddSkill = useCallback(() => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (skills.length >= ADMIN_USERS_MAX_SKILLS) {
      Toast.show({
        type: "error",
        text1: "Limit Reached",
        text2: `Maximum ${ADMIN_USERS_MAX_SKILLS} skills can be added.`,
      });
      return;
    }
    if (skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      Toast.show({
        type: "info",
        text1: "Already Added",
        text2: `"${trimmed}" is already in the skills list.`,
      });
      return;
    }
    setSkills((prev) => [...prev, trimmed]);
    setNewSkillInput("");
  }, [newSkillInput, skills]);

  const handleRemoveSkill = useCallback((skillToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  }, []);

  const handleSave = useCallback(async () => {
    if (isSaving || submittingRef.current) return;

    const { payload, errorTitle, errorMessage } = validateAndBuildStudentPayload({
      name,
      phoneNumber,
      bloodGroup,
      studentId,
      program,
      faculty,
      department,
      batch,
      currentSemester,
      section,
      currentTerm,
      isCR,
      skills,
      linkedInUrl,
      personalWebsiteUrl,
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
          "Failed to save student profile changes. Please try again.",
        ),
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    isSaving,
    name,
    phoneNumber,
    bloodGroup,
    studentId,
    program,
    faculty,
    department,
    batch,
    currentSemester,
    section,
    currentTerm,
    isCR,
    skills,
    linkedInUrl,
    personalWebsiteUrl,
    onSave,
    user.id,
    onClose,
  ]);

  return {
    profile,
    name,
    handleNameChange,
    phoneNumber,
    handlePhoneChange,
    bloodGroup,
    setBloodGroup,
    studentId,
    setStudentId,
    program,
    faculty,
    department,
    batch,
    setBatch,
    currentSemester,
    setCurrentSemester,
    section,
    setSection,
    currentTerm,
    setCurrentTerm,
    isCR,
    setIsCR,
    skills,
    newSkillInput,
    setNewSkillInput,
    handleAddSkill,
    handleRemoveSkill,
    linkedInUrl,
    setLinkedInUrl,
    personalWebsiteUrl,
    setPersonalWebsiteUrl,
    activeSelector,
    setActiveSelector,
    programOptions,
    facultyOptions,
    departmentOptions,
    handleCloseSelector,
    handleSelectorSelect,
    handleRequestClose,
    handleSave,
  };
}
