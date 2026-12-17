import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { AssessmentData, AssessmentSubmission } from "../types";
import {
  MAX_BULK_GRADE_ENTRIES,
  MAX_GRADE_FEEDBACK_LENGTH,
  parseValidGradeMarks,
  sanitizeMarksInput,
} from "../../classwork/classwork-logic";
import type {
  BulkFilterTab,
  BulkGradeEntry,
  BulkHubMember,
  BulkStudentRowItem,
} from "./types";

const buildRowFromSubmission = (
  studentId: string,
  name: string,
  avatar: string | undefined,
  studentIdDisplay: string | null | undefined,
  sub: AssessmentSubmission | undefined,
  isOffline: boolean,
): BulkStudentRowItem => {
  const hasSubmitted = Boolean(
    sub &&
      sub.status !== "UNSUBMITTED" &&
      (sub.submittedUrl || sub.attachments?.length || sub.content),
  );
  return {
    studentId,
    name,
    avatar,
    studentIdDisplay,
    submission: sub,
    hasSubmitted: isOffline ? true : hasSubmitted,
    isLate: sub?.isLate,
    submittedAt: sub?.createdAt,
    attachments: sub?.attachments || [],
    links: sub?.links || [],
    content: sub?.content,
    initialMarks:
      sub?.marks !== undefined && sub?.marks !== null ? sub.marks : null,
    initialFeedback: sub?.feedback || "",
  };
};

interface UseBulkGradingParams {
  assessment: AssessmentData;
  submissions: AssessmentSubmission[];
  hubMembers: BulkHubMember[];
  isOffline: boolean;
  isPending: boolean;
  onClose: () => void;
  onSaveBulk: (grades: BulkGradeEntry[]) => Promise<void> | void;
}

export function useBulkGrading({
  assessment,
  submissions,
  hubMembers,
  isOffline,
  isPending,
  onClose,
  onSaveBulk,
}: UseBulkGradingParams) {
  const { isOffline: isNetworkOffline } = useNetworkStatus();
  const inFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<BulkFilterTab>("ALL");
  const [gradesState, setGradesState] = useState<
    Record<string, { marks: string; feedback: string }>
  >({});
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(
    null,
  );
  const [showQuickActionMenu, setShowQuickActionMenu] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const allStudents = useMemo<BulkStudentRowItem[]>(() => {
    const enrolled = (hubMembers || []).filter(
      (m) => m.role === "STUDENT" || m.role === "CR",
    );
    const submissionByStudentId = new Map<string, AssessmentSubmission>();
    for (const sub of submissions) {
      if (sub.studentId && !submissionByStudentId.has(sub.studentId)) {
        submissionByStudentId.set(sub.studentId, sub);
      }
      if (sub.student?.id && !submissionByStudentId.has(sub.student.id)) {
        submissionByStudentId.set(sub.student.id, sub);
      }
    }
    const studentMap = new Map<string, BulkStudentRowItem>();

    for (const member of enrolled) {
      const studentUser = member.user;
      const studentId = member.userId || studentUser?.id || member.id;
      if (!studentId) continue;

      const name = studentUser?.name || member.name || "Student";
      const avatar =
        studentUser?.image ||
        studentUser?.avatar ||
        member.image ||
        undefined;
      const studentIdDisplay =
        studentUser?.studentProfile?.studentId ||
        studentUser?.studentId ||
        member.studentId;

      const sub =
        submissionByStudentId.get(studentId) ||
        (member.userId ? submissionByStudentId.get(member.userId) : undefined);

      studentMap.set(
        studentId,
        buildRowFromSubmission(
          studentId,
          name,
          avatar,
          studentIdDisplay,
          sub,
          isOffline,
        ),
      );
    }

    for (const sub of submissions) {
      const sId = sub.studentId || sub.student?.id;
      if (sId && !studentMap.has(sId)) {
        const name = sub.student?.name || "Student";
        const avatar = sub.student?.image || sub.student?.avatar;
        const studentIdDisplay =
          sub.student?.studentProfile?.studentId || sub.student?.studentId;
        studentMap.set(
          sId,
          buildRowFromSubmission(
            sId,
            name,
            avatar,
            studentIdDisplay,
            sub,
            isOffline,
          ),
        );
      }
    }

    return Array.from(studentMap.values()).sort((a, b) => {
      if (a.studentIdDisplay && b.studentIdDisplay) {
        return a.studentIdDisplay.localeCompare(b.studentIdDisplay, undefined, {
          numeric: true,
        });
      }
      return a.name.localeCompare(b.name);
    });
  }, [hubMembers, submissions, isOffline]);

  const initializeGrades = useCallback(() => {
    const initial: Record<string, { marks: string; feedback: string }> = {};
    for (const st of allStudents) {
      initial[st.studentId] = {
        marks: st.initialMarks !== null ? String(st.initialMarks) : "",
        feedback: st.initialFeedback || "",
      };
    }
    setGradesState(initial);
    setSearchQuery("");
    setActiveTab("ALL");
    setExpandedStudentId(null);
    setShowQuickActionMenu(false);
    setIsConfirmingReset(false);
  }, [allStudents]);

  const handleMarksChange = useCallback((studentId: string, val: string) => {
    const sanitized = sanitizeMarksInput(val);
    setGradesState((prev) => ({
      ...prev,
      [studentId]: {
        marks: sanitized,
        feedback: prev[studentId]?.feedback || "",
      },
    }));
  }, []);

  const handleFeedbackChange = useCallback((studentId: string, val: string) => {
    setGradesState((prev) => ({
      ...prev,
      [studentId]: {
        marks: prev[studentId]?.marks || "",
        feedback: val.slice(0, MAX_GRADE_FEEDBACK_LENGTH),
      },
    }));
  }, []);

  const handleApplyPresetFeedback = useCallback(
    (studentId: string, text: string) => {
      setGradesState((prev) => ({
        ...prev,
        [studentId]: {
          marks: prev[studentId]?.marks || "",
          feedback: text,
        },
      }));
    },
    [],
  );

  const handleToggleExpand = useCallback((studentId: string) => {
    setExpandedStudentId((prev) => (prev === studentId ? null : studentId));
  }, []);

  const isValidGradedMark = useCallback(
    (raw?: string): boolean => {
      const trimmed = raw?.trim();
      if (!trimmed) return false;
      return parseValidGradeMarks(trimmed, assessment.totalMarks) !== null;
    },
    [assessment.totalMarks],
  );

  const handleFillUngraded = useCallback(
    (fillMarks: number) => {
      const marksStr = String(fillMarks);
      let updatedCount = 0;
      for (const st of allStudents) {
        const current = gradesState[st.studentId]?.marks?.trim();
        if (!current && current !== "0") {
          updatedCount++;
        }
      }

      setShowQuickActionMenu(false);
      if (updatedCount === 0) {
        Toast.show({
          type: "info",
          text1: "All Students Graded",
          text2: "Every student already has a mark entered.",
        });
        return;
      }

      setGradesState((prev) => {
        const next = { ...prev };
        for (const st of allStudents) {
          const current = next[st.studentId]?.marks?.trim();
          if (!current && current !== "0") {
            next[st.studentId] = {
              marks: marksStr,
              feedback: next[st.studentId]?.feedback || "",
            };
          }
        }
        return next;
      });
      Toast.show({
        type: "success",
        text1: "Marks Filled",
        text2: `Filled ${updatedCount} ungraded student${updatedCount > 1 ? "s" : ""} with ${fillMarks} marks.`,
      });
    },
    [allStudents, gradesState],
  );

  const handleFillMissingWithZero = useCallback(() => {
    let updatedCount = 0;
    for (const st of allStudents) {
      if (!st.hasSubmitted && gradesState[st.studentId]?.marks?.trim() !== "0") {
        updatedCount++;
      }
    }

    setShowQuickActionMenu(false);
    if (updatedCount === 0) {
      Toast.show({
        type: "info",
        text1: "No Missing Students",
        text2: "No missing submissions need 0 marks.",
      });
      return;
    }

    setGradesState((prev) => {
      const next = { ...prev };
      for (const st of allStudents) {
        if (!st.hasSubmitted) {
          next[st.studentId] = {
            marks: "0",
            feedback: next[st.studentId]?.feedback || "Not submitted",
          };
        }
      }
      return next;
    });
    Toast.show({
      type: "success",
      text1: "Zero Marks Assigned",
      text2: `Assigned 0 marks to ${updatedCount} missing submission${updatedCount > 1 ? "s" : ""}.`,
    });
  }, [allStudents, gradesState]);

  const modifiedEntries = useMemo(() => {
    const list: BulkGradeEntry[] = [];
    for (const st of allStudents) {
      const current = gradesState[st.studentId];
      if (!current) continue;

      const currentMarksTrim = current.marks.trim();
      const currentFeedbackTrim = current.feedback.trim();
      const origMarksStr =
        st.initialMarks !== null ? String(st.initialMarks) : "";
      const origFeedbackStr = st.initialFeedback.trim();

      const isChanged =
        currentMarksTrim !== origMarksStr ||
        currentFeedbackTrim !== origFeedbackStr;

      if (isChanged && currentMarksTrim.length > 0) {
        const num = parseValidGradeMarks(currentMarksTrim, assessment.totalMarks);
        if (num !== null) {
          list.push({
            studentId: st.studentId,
            marks: num,
            feedback: currentFeedbackTrim || undefined,
          });
        }
      }
    }
    return list;
  }, [allStudents, gradesState, assessment.totalMarks]);

  const { invalidEntriesCount, totalGradedCount } = useMemo(() => {
    let invalid = 0;
    let graded = 0;
    for (const st of allStudents) {
      const current = gradesState[st.studentId];
      if (!current || !current.marks.trim()) continue;
      if (parseValidGradeMarks(current.marks.trim(), assessment.totalMarks) === null) {
        invalid++;
      } else {
        graded++;
      }
    }
    return { invalidEntriesCount: invalid, totalGradedCount: graded };
  }, [allStudents, gradesState, assessment.totalMarks]);

  const handleResetChanges = useCallback(() => {
    const hasFeedbackEdits = allStudents.some((st) => {
      const currentFeedback = gradesState[st.studentId]?.feedback?.trim() || "";
      return currentFeedback !== st.initialFeedback.trim();
    });
    if (
      modifiedEntries.length === 0 &&
      invalidEntriesCount === 0 &&
      !hasFeedbackEdits
    ) {
      setIsConfirmingReset(false);
      setShowQuickActionMenu(false);
      Toast.show({
        type: "info",
        text1: "Already Up to Date",
        text2: "There are no unsaved changes to reset.",
      });
      return;
    }

    if (!isConfirmingReset) {
      setIsConfirmingReset(true);
      return;
    }

    const initial: Record<string, { marks: string; feedback: string }> = {};
    for (const st of allStudents) {
      initial[st.studentId] = {
        marks: st.initialMarks !== null ? String(st.initialMarks) : "",
        feedback: st.initialFeedback || "",
      };
    }
    setGradesState(initial);
    setIsConfirmingReset(false);
    setShowQuickActionMenu(false);
    Toast.show({ type: "info", text1: "Reverted", text2: "All edits reset." });
  }, [
    allStudents,
    gradesState,
    modifiedEntries.length,
    invalidEntriesCount,
    isConfirmingReset,
  ]);

  const submittedCount = useMemo(
    () => allStudents.filter((s) => s.hasSubmitted).length,
    [allStudents],
  );

  const ungradedCount = allStudents.length - totalGradedCount;
  const missingCount = allStudents.length - submittedCount;

  const filteredStudents = useMemo(() => {
    return allStudents.filter((st) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = st.name.toLowerCase().includes(q);
        const idMatch = st.studentIdDisplay?.toLowerCase().includes(q);
        if (!nameMatch && !idMatch) return false;
      }

      const currentMarks = gradesState[st.studentId]?.marks;
      const isCurrentlyGraded = isValidGradedMark(currentMarks);

      switch (activeTab) {
        case "UNGRADED":
          return !isCurrentlyGraded;
        case "GRADED":
          return isCurrentlyGraded;
        case "SUBMITTED":
          return st.hasSubmitted;
        case "MISSING":
          return !st.hasSubmitted;
        case "ALL":
        default:
          return true;
      }
    });
  }, [allStudents, searchQuery, activeTab, gradesState, isValidGradedMark]);

  const filterTabs: { id: BulkFilterTab; label: string; count: number }[] = [
    { id: "ALL", label: "All", count: allStudents.length },
    {
      id: "UNGRADED",
      label: "Ungraded",
      count: ungradedCount,
    },
    { id: "GRADED", label: "Graded", count: totalGradedCount },
    ...(!isOffline
      ? [
          {
            id: "SUBMITTED" as const,
            label: "Submitted",
            count: submittedCount,
          },
          {
            id: "MISSING" as const,
            label: "Missing",
            count: missingCount,
          },
        ]
      : []),
  ];

  const handleSaveAll = async () => {
    if (isPending || inFlightRef.current) return;

    if (isNetworkOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect to the internet before saving bulk grades.",
      });
      return;
    }

    if (invalidEntriesCount > 0) {
      Toast.show({
        type: "error",
        text1: "Invalid Marks Found",
        text2: `Some students have marks greater than ${assessment.totalMarks} or negative. Please fix before saving.`,
      });
      return;
    }

    if (modifiedEntries.length === 0) {
      Toast.show({
        type: "info",
        text1: "No Changes",
        text2: "No marks or feedback modifications to save.",
      });
      return;
    }

    if (modifiedEntries.length > MAX_BULK_GRADE_ENTRIES) {
      Toast.show({
        type: "error",
        text1: "Batch Limit Exceeded",
        text2: `You can save up to ${MAX_BULK_GRADE_ENTRIES} student grades at once.`,
      });
      return;
    }

    inFlightRef.current = true;
    try {
      await onSaveBulk(modifiedEntries);
      onClose();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        Toast.show({
          type: "success",
          text1: "Bulk Marks Saved!",
          text2: `Successfully updated grades for ${modifiedEntries.length} student${
            modifiedEntries.length > 1 ? "s" : ""
          }.`,
        });
      }, 350);
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Save Failed",
        text2: extractApiErrorMessage(err, "Failed to save bulk grades."),
      });
    } finally {
      inFlightRef.current = false;
    }
  };

  return {
    searchQuery,
    setSearchQuery,
    activeTab,
    setActiveTab,
    gradesState,
    expandedStudentId,
    showQuickActionMenu,
    setShowQuickActionMenu,
    isConfirmingReset,
    allStudents,
    filteredStudents,
    filterTabs,
    modifiedEntries,
    invalidEntriesCount,
    totalGradedCount,
    ungradedCount,
    missingCount,
    initializeGrades,
    handleMarksChange,
    handleFeedbackChange,
    handleApplyPresetFeedback,
    handleToggleExpand,
    handleFillUngraded,
    handleFillMissingWithZero,
    handleResetChanges,
    handleSaveAll,
  };
}
