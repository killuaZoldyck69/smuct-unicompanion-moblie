import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList } from "react-native";
import Toast from "react-native-toast-message";

import { useMyHubsCgpa } from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { clearCgpaDraft, loadCgpaDraft, saveCgpaDraft } from "../draft-storage";
import {
  calculateCGPA,
  CGPA_DRAFT_VERSION,
  CourseEntry,
  createBlankCourse,
  createInitialCourses,
  extractCoursesFromHubMemberships,
  hasUserEnteredCourseData,
  MAX_COURSES,
  PreviousAcademicInput,
} from "../utils";

const INITIAL_PREVIOUS_INPUT: PreviousAcademicInput = {
  previousCgpa: "",
  previousCredits: "",
};

export type PendingConfirmation =
  | { type: "clear" }
  | { type: "autofill_replace"; courses: CourseEntry[] }
  | null;

function showAutoFillErrorToast() {
  Toast.show({
    type: "error",
    text1: "Auto-fill Failed",
    text2: "Unable to retrieve course hubs. Your current courses were kept.",
  });
}

export function useCgpaCalculator() {
  const listRef = useRef<FlatList<CourseEntry>>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoFillInFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  const { user, role, isPending: isUserPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const { refetch: refetchHubs } = useMyHubsCgpa(false);

  const isNonStudent = !isUserPending && role !== "STUDENT";
  const isStudent = !isUserPending && role === "STUDENT";
  const userId = user?.id ?? "";

  const [courses, setCourses] = useState<CourseEntry[]>(() =>
    createInitialCourses(),
  );
  const [isPreviousExpanded, setIsPreviousExpanded] = useState(false);
  const [previousInput, setPreviousInput] = useState<PreviousAcademicInput>(
    INITIAL_PREVIOUS_INPUT,
  );
  const [activePickerCourseId, setActivePickerCourseId] = useState<
    string | null
  >(null);
  const [isScaleModalVisible, setIsScaleModalVisible] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmation>(null);
  const [hydratedUserId, setHydratedUserId] = useState<string | null>(null);

  const coursesRef = useRef<CourseEntry[]>(courses);
  coursesRef.current = courses;

  const resetLocalStateToDefault = useCallback((initialId?: string) => {
    setCourses(createInitialCourses(initialId));
    setIsPreviousExpanded(false);
    setPreviousInput(INITIAL_PREVIOUS_INPUT);
    setPendingConfirm(null);
    setActivePickerCourseId(null);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    setHydratedUserId(null);
    resetLocalStateToDefault();

    if (!isStudent || !userId) {
      return;
    }

    loadCgpaDraft(userId).then((draft) => {
      if (!active) return;
      if (draft) {
        setCourses(draft.courses);
        setIsPreviousExpanded(draft.includePrevious);
        setPreviousInput(draft.previousInput);
      }
      setHydratedUserId(userId);
    });

    return () => {
      active = false;
    };
  }, [isStudent, resetLocalStateToDefault, userId]);

  useEffect(() => {
    if (!isStudent || !userId || hydratedUserId !== userId) {
      return;
    }

    const timer = setTimeout(() => {
      if (!hasUserEnteredCourseData(courses, previousInput)) {
        void clearCgpaDraft(userId);
        return;
      }
      const hasPreviousValues =
        previousInput.previousCgpa.trim().length > 0 ||
        previousInput.previousCredits.trim().length > 0;
      void saveCgpaDraft(userId, {
        version: CGPA_DRAFT_VERSION,
        courses,
        includePrevious: isPreviousExpanded || hasPreviousValues,
        previousInput,
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [
    courses,
    hydratedUserId,
    isPreviousExpanded,
    isStudent,
    previousInput,
    userId,
  ]);

  const activePickerGrade = useMemo(() => {
    if (!activePickerCourseId) return "";
    return (
      courses.find((course) => course.id === activePickerCourseId)?.grade ?? ""
    );
  }, [activePickerCourseId, courses]);

  const cgpaResult = useMemo(
    () => calculateCGPA(courses, previousInput),
    [courses, previousInput],
  );

  const isHydratingDraft =
    isUserPending ||
    (isStudent && userId.length > 0 && hydratedUserId !== userId);
  const canDelete = courses.length > 1;
  const isAtCourseLimit = courses.length >= MAX_COURSES;

  const addCourseRow = useCallback(() => {
    if (coursesRef.current.length >= MAX_COURSES) {
      Toast.show({
        type: "info",
        text1: "Course Limit Reached",
        text2: `You can add up to ${MAX_COURSES} courses per calculation.`,
      });
      return;
    }

    setCourses((prev) => [...prev, createBlankCourse()]);

    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      scrollTimerRef.current = null;
      if (isMountedRef.current) {
        listRef.current?.scrollToEnd({ animated: true });
      }
    }, 60);
  }, []);

  const removeCourseRow = useCallback((id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateCourse = useCallback(
    (id: string, field: keyof CourseEntry, value: string) => {
      setCourses((prev) =>
        prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)),
      );
    },
    [],
  );

  const applyAutoFilledCourses = useCallback((nextCourses: CourseEntry[]) => {
    setCourses(nextCourses);
    Toast.show({
      type: "success",
      text1: "Courses Auto-filled!",
      text2: `Loaded ${nextCourses.length} course${nextCourses.length === 1 ? "" : "s"} from your active hubs.`,
    });
  }, []);

  const handleAutoFill = useCallback(async () => {
    if (autoFillInFlightRef.current || !isStudent) return;
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2:
          "Connect to the internet to auto-fill courses, or enter them manually.",
      });
      return;
    }

    autoFillInFlightRef.current = true;
    setIsAutoFilling(true);
    try {
      const result = await refetchHubs();
      if (!isMountedRef.current) return;
      if (result.isError) {
        showAutoFillErrorToast();
        return;
      }

      const latestCourses = coursesRef.current;
      const extracted = extractCoursesFromHubMemberships(
        result.data,
        latestCourses,
      );
      if (extracted.length === 0) {
        Toast.show({
          type: "info",
          text1: "No Active Hubs Found",
          text2:
            "Join an active Course Hub first, or add your semester courses manually.",
        });
        return;
      }

      if (hasUserEnteredCourseData(latestCourses)) {
        setPendingConfirm({ type: "autofill_replace", courses: extracted });
        return;
      }

      applyAutoFilledCourses(extracted);
    } catch {
      if (isMountedRef.current) {
        showAutoFillErrorToast();
      }
    } finally {
      autoFillInFlightRef.current = false;
      if (isMountedRef.current) {
        setIsAutoFilling(false);
      }
    }
  }, [applyAutoFilledCourses, isOffline, isStudent, refetchHubs]);

  const resetAllCalculatorState = useCallback(() => {
    resetLocalStateToDefault(`empty-${Date.now()}`);
    if (userId) {
      void clearCgpaDraft(userId);
    }
    Toast.show({
      type: "info",
      text1: "Courses Cleared",
      text2: "You can tap 'Auto-fill My Courses' to load them again.",
    });
  }, [resetLocalStateToDefault, userId]);

  const handleClearAll = useCallback(() => {
    if (!hasUserEnteredCourseData(courses, previousInput)) {
      resetAllCalculatorState();
      return;
    }
    setPendingConfirm({ type: "clear" });
  }, [courses, previousInput, resetAllCalculatorState]);

  const handleTogglePrevious = useCallback(() => {
    setIsPreviousExpanded((prev) => !prev);
  }, []);

  const handleChangePrevious = useCallback(
    (field: keyof PreviousAcademicInput, raw: string) => {
      setPreviousInput((prev) => ({ ...prev, [field]: raw }));
    },
    [],
  );

  const handleResetPrevious = useCallback(() => {
    setPreviousInput(INITIAL_PREVIOUS_INPUT);
    setIsPreviousExpanded(false);
  }, []);

  const handleSelectGrade = useCallback(
    (grade: string) => {
      if (!activePickerCourseId) return;
      updateCourse(activePickerCourseId, "grade", grade);
      setActivePickerCourseId(null);
    },
    [activePickerCourseId, updateCourse],
  );

  const handleClosePicker = useCallback(() => {
    setActivePickerCourseId(null);
  }, []);

  const handleOpenScale = useCallback(() => {
    setIsScaleModalVisible(true);
  }, []);

  const handleCloseScale = useCallback(() => {
    setIsScaleModalVisible(false);
  }, []);

  const handleCancelConfirm = useCallback(() => {
    setPendingConfirm(null);
  }, []);

  const handleConfirmAction = useCallback(() => {
    if (pendingConfirm?.type === "clear") {
      resetAllCalculatorState();
    } else if (pendingConfirm?.type === "autofill_replace") {
      applyAutoFilledCourses(pendingConfirm.courses);
    }
    setPendingConfirm(null);
  }, [applyAutoFilledCourses, pendingConfirm, resetAllCalculatorState]);

  return {
    listRef,
    isNonStudent,
    isHydratingDraft,
    isOffline,
    isAutoFilling,
    courses,
    canDelete,
    isAtCourseLimit,
    previousInput,
    isPreviousExpanded,
    cgpaResult,
    activePickerCourseId,
    activePickerGrade,
    isScaleModalVisible,
    pendingConfirm,
    setActivePickerCourseId,
    addCourseRow,
    removeCourseRow,
    updateCourse,
    handleAutoFill,
    handleClearAll,
    handleTogglePrevious,
    handleChangePrevious,
    handleResetPrevious,
    handleSelectGrade,
    handleClosePicker,
    handleOpenScale,
    handleCloseScale,
    handleCancelConfirm,
    handleConfirmAction,
  };
}
