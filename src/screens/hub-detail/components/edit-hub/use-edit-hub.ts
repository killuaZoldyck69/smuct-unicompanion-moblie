import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
import type { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  MIN_HUB_CREDIT,
  MAX_HUB_CREDIT,
  MAX_HUB_SEMESTER,
} from "@/features/hubs/hub-core-logic";
import { formatLocalDateYmd } from "@/utils/calendar-date";
import {
  formatDateTo12hTime,
  normalizeSafeMeetUrl,
  validateScheduleTimeRanges,
} from "@/screens/schedule/schedule-logic";
import {
  parseExamState,
  parseTime12hToLocalDate,
  parseYmdToLocalDate,
  validateExamDrafts,
} from "@/utils/exam-schedule";
import {
  createDefaultScheduleBlock,
  formatCourseName,
  formatCourseCode,
  formatCredit,
  formatBatch,
  formatSection,
  formatTermOffer,
  formatSemester,
  resolveCanonicalDepartmentName,
} from "@/screens/hubs/components/create-hub";
import type {
  EditableHubDetails,
  EditHubFormState,
  ExamState,
  DateTimePickerTarget,
  EditHubPayload,
  ScheduleBlock,
} from "./types";
import {
  parseScheduleBlocks,
  buildSchedulePayload,
  isEditFormValid,
} from "./utils";

interface UseEditHubProps {
  isVisible: boolean;
  isPending?: boolean;
  hubDetails: EditableHubDetails | null | undefined;
  onSubmit: (payload: EditHubPayload) => void;
  onExpandSection?: (section: "schedule" | "exams") => void;
}

const EMPTY_FORM: EditHubFormState = {
  courseName: "",
  courseCode: "",
  credit: "",
  department: "",
  batch: "",
  section: "",
  semesterNumber: "",
  termOffer: "",
  meetUrl: "",
};

const EMPTY_EXAM_STATE: ExamState = { date: null, time: null, room: "" };

function buildEditHubSnapshot(hubDetails: EditableHubDetails) {
  const form: EditHubFormState = {
    courseName: hubDetails.courseName ?? "",
    courseCode: hubDetails.courseCode ?? "",
    credit: hubDetails.credit != null ? String(hubDetails.credit) : "",
    department: resolveCanonicalDepartmentName(hubDetails.department),
    batch: hubDetails.batch ?? "",
    section: hubDetails.section ?? "",
    semesterNumber:
      hubDetails.semesterNumber != null
        ? String(hubDetails.semesterNumber)
        : "",
    termOffer: hubDetails.termOffer ?? "",
    meetUrl: hubDetails.meetUrl ?? "",
  };
  return {
    form,
    schedules: parseScheduleBlocks(hubDetails),
    midterm: parseExamState(hubDetails, "Midterm"),
    final: parseExamState(hubDetails, "Final"),
  };
}

function serializeEditState(
  form: EditHubFormState,
  schedules: ScheduleBlock[],
  midterm: ExamState,
  final: ExamState,
): string {
  return JSON.stringify({
    form: {
      courseName: form.courseName.trim(),
      courseCode: form.courseCode.trim(),
      credit: form.credit.trim(),
      department: resolveCanonicalDepartmentName(form.department),
      batch: form.batch.trim(),
      section: form.section.trim(),
      semesterNumber: form.semesterNumber.trim(),
      termOffer: form.termOffer.trim(),
      meetUrl: form.meetUrl.trim(),
    },
    schedules: schedules.map((s) => ({
      day: s.day,
      startTime: formatDateTo12hTime(s.startTime),
      endTime: formatDateTo12hTime(s.endTime),
      room: s.room.trim(),
    })),
    midterm: {
      date: midterm.date ?? "",
      time: midterm.time ?? "",
      room: midterm.room.trim(),
    },
    final: {
      date: final.date ?? "",
      time: final.time ?? "",
      room: final.room.trim(),
    },
  });
}

export function useEditHub({
  isVisible,
  isPending = false,
  hubDetails,
  onSubmit,
  onExpandSection,
}: UseEditHubProps) {
  const { isOffline } = useNetworkStatus();
  const wasVisibleRef = useRef(false);
  const [form, setForm] = useState<EditHubFormState>(EMPTY_FORM);
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([]);
  const [midterm, setMidterm] = useState<ExamState>(EMPTY_EXAM_STATE);
  const [final, setFinal] = useState<ExamState>(EMPTY_EXAM_STATE);
  const [initialSignature, setInitialSignature] = useState<string | null>(null);
  const [activePicker, setActivePicker] = useState<DateTimePickerTarget | null>(null);
  const [activeDayPickerId, setActiveDayPickerId] = useState<string | null>(null);

  useEffect(() => {
    if (!isVisible) {
      wasVisibleRef.current = false;
      setActivePicker(null);
      setActiveDayPickerId(null);
      return;
    }
    if (!hubDetails || wasVisibleRef.current) return;
    wasVisibleRef.current = true;

    const snapshot = buildEditHubSnapshot(hubDetails);
    setInitialSignature(
      serializeEditState(
        snapshot.form,
        snapshot.schedules,
        snapshot.midterm,
        snapshot.final,
      ),
    );
    setForm(snapshot.form);
    setSchedules(snapshot.schedules);
    setMidterm(snapshot.midterm);
    setFinal(snapshot.final);
  }, [isVisible, hubDetails]);

  const updateField = useCallback(
    <K extends keyof EditHubFormState>(key: K, raw: string) => {
      const formatters: Partial<Record<keyof EditHubFormState, (v: string) => string>> = {
        courseName: formatCourseName,
        courseCode: formatCourseCode,
        credit: formatCredit,
        batch: formatBatch,
        section: formatSection,
        semesterNumber: formatSemester,
        termOffer: formatTermOffer,
      };
      const value = (formatters[key]?.(raw) ?? raw) as EditHubFormState[K];
      setForm((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
    },
    [],
  );

  const addSchedule = useCallback(() => {
    setSchedules((prev) => [...prev, createDefaultScheduleBlock("Sunday")]);
  }, []);

  const removeSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const updateScheduleField = useCallback(
    <K extends keyof ScheduleBlock>(
      id: string,
      field: K,
      value: ScheduleBlock[K],
    ) => {
      setSchedules((prev) =>
        prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
      );
    },
    [],
  );

  const selectedDayForPicker = useMemo(
    () => schedules.find((s) => s.id === activeDayPickerId)?.day,
    [schedules, activeDayPickerId],
  );

  const handleSelectDay = useCallback(
    (day: string) => {
      if (activeDayPickerId) updateScheduleField(activeDayPickerId, "day", day);
      setActiveDayPickerId(null);
    },
    [activeDayPickerId, updateScheduleField],
  );

  const handlePickerDismiss = useCallback(() => {
    setActivePicker(null);
  }, []);

  const handlePickerChange = useCallback(
    (_event: DateTimePickerChangeEvent, selectedDate?: Date) => {
      if (!selectedDate) {
        setActivePicker(null);
        return;
      }

      if (activePicker?.target === "schedule") {
        const field = activePicker.type === "start" ? "startTime" : "endTime";
        updateScheduleField(activePicker.id, field, selectedDate);
      } else if (activePicker?.target === "midterm") {
        setMidterm((prev) =>
          activePicker.mode === "date"
            ? { ...prev, date: formatLocalDateYmd(selectedDate) }
            : { ...prev, time: formatDateTo12hTime(selectedDate) },
        );
      } else if (activePicker?.target === "final") {
        setFinal((prev) =>
          activePicker.mode === "date"
            ? { ...prev, date: formatLocalDateYmd(selectedDate) }
            : { ...prev, time: formatDateTo12hTime(selectedDate) },
        );
      }

      if (Platform.OS !== "ios") {
        setActivePicker(null);
      }
    },
    [activePicker, updateScheduleField],
  );

  const pickerDateValue = useMemo((): Date => {
    if (!activePicker) return new Date();
    if (activePicker.target === "schedule") {
      const s = schedules.find((sch) => sch.id === activePicker.id);
      const val =
        activePicker.type === "start" ? s?.startTime : s?.endTime;
      return val instanceof Date && !isNaN(val.getTime()) ? val : new Date();
    }
    const exam = activePicker.target === "midterm" ? midterm : final;
    return activePicker.mode === "date"
      ? parseYmdToLocalDate(exam.date)
      : parseTime12hToLocalDate(exam.time);
  }, [activePicker, schedules, midterm, final]);

  const currentSignature = useMemo(
    () => serializeEditState(form, schedules, midterm, final),
    [form, schedules, midterm, final],
  );

  const hasUnsavedChanges = useMemo(
    () => initialSignature !== null && currentSignature !== initialSignature,
    [initialSignature, currentSignature],
  );

  const handleResetChanges = useCallback(() => {
    if (!hubDetails) return;
    if (!hasUnsavedChanges) {
      Toast.show({
        type: "info",
        text1: "Already Up to Date",
        text2: "All fields match the saved course hub details.",
      });
      return;
    }

    const snapshot = buildEditHubSnapshot(hubDetails);
    setInitialSignature(
      serializeEditState(
        snapshot.form,
        snapshot.schedules,
        snapshot.midterm,
        snapshot.final,
      ),
    );
    setForm(snapshot.form);
    setSchedules(snapshot.schedules);
    setMidterm(snapshot.midterm);
    setFinal(snapshot.final);
    setActivePicker(null);
    setActiveDayPickerId(null);

    Toast.show({
      type: "info",
      text1: "Changes Cleared",
      text2: "Restored original course hub details.",
    });
  }, [hubDetails, hasUnsavedChanges]);

  const handleSubmit = useCallback(() => {
    if (isPending) return;

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2:
          "Please reconnect to the internet before saving course hub changes.",
      });
      return;
    }

    const trimmedCourseName = form.courseName.trim();
    const canonicalDepartment = resolveCanonicalDepartmentName(form.department);
    const trimmedBatch = form.batch.trim();

    if (!trimmedCourseName) {
      Toast.show({
        type: "error",
        text1: "Missing Course Name",
        text2: "Please enter the course name before saving.",
      });
      return;
    }

    if (!canonicalDepartment) {
      Toast.show({
        type: "error",
        text1: "Missing Department",
        text2: "Please select a department from the list.",
      });
      return;
    }

    if (!trimmedBatch) {
      Toast.show({
        type: "error",
        text1: "Missing Batch",
        text2: "Please enter the batch number before saving.",
      });
      return;
    }

    if (!hasUnsavedChanges) {
      Toast.show({
        type: "info",
        text1: "No Changes Made",
        text2: "Update any field before saving changes.",
      });
      return;
    }

    const trimmedCredit = form.credit.trim();
    const parsedCredit = trimmedCredit ? Number(trimmedCredit) : undefined;
    if (
      parsedCredit !== undefined &&
      (!Number.isFinite(parsedCredit) ||
        parsedCredit < MIN_HUB_CREDIT ||
        parsedCredit > MAX_HUB_CREDIT)
    ) {
      Toast.show({
        type: "error",
        text1: "Invalid Credit",
        text2: `Credit must be between ${MIN_HUB_CREDIT} and ${MAX_HUB_CREDIT} (e.g. 3 or 1.5).`,
      });
      return;
    }

    const trimmedSemester = form.semesterNumber.trim();
    const parsedSemester = trimmedSemester ? Number(trimmedSemester) : undefined;
    if (
      parsedSemester !== undefined &&
      (!Number.isInteger(parsedSemester) ||
        parsedSemester <= 0 ||
        parsedSemester > MAX_HUB_SEMESTER)
    ) {
      Toast.show({
        type: "error",
        text1: "Invalid Semester",
        text2: `Semester number must be a whole number between 1 and ${MAX_HUB_SEMESTER}.`,
      });
      return;
    }

    const trimmedMeetUrl = form.meetUrl.trim();
    let safeMeetUrl: string | null = null;
    if (trimmedMeetUrl) {
      safeMeetUrl = normalizeSafeMeetUrl(trimmedMeetUrl);
      if (!safeMeetUrl) {
        Toast.show({
          type: "error",
          text1: "Invalid Class Link",
          text2:
            "Please enter a valid http:// or https:// online classroom link.",
        });
        return;
      }
    }

    const rangeCheck = validateScheduleTimeRanges(schedules);
    if (!rangeCheck.ok) {
      onExpandSection?.("schedule");
      Toast.show({
        type: "error",
        text1: "Invalid Class Time",
        text2: rangeCheck.message || "Please check your weekly class times.",
      });
      return;
    }

    const examCheck = validateExamDrafts(midterm, final);
    if (!examCheck.ok) {
      onExpandSection?.("exams");
      Toast.show({
        type: "error",
        text1: "Invalid Exam Schedule",
        text2: examCheck.message || "Please check your exam date and time.",
      });
      return;
    }

    const payload: EditHubPayload = {
      courseName: trimmedCourseName,
      courseCode: form.courseCode.trim() || undefined,
      credit: parsedCredit,
      department: canonicalDepartment,
      batch: trimmedBatch,
      section: form.section.trim() || null,
      semesterNumber: parsedSemester,
      termOffer: form.termOffer.trim() || undefined,
      meetUrl: safeMeetUrl,
      weeklyClassSchedule: buildSchedulePayload(schedules),
      termExams: examCheck.entries,
    };

    onSubmit(payload);
  }, [
    isPending,
    isOffline,
    form,
    schedules,
    midterm,
    final,
    hasUnsavedChanges,
    onSubmit,
    onExpandSection,
  ]);

  const isFormValid = useMemo(
    () => isEditFormValid(form.courseName, form.department, form.batch),
    [form.courseName, form.department, form.batch],
  );

  return {
    form,
    updateField,
    schedules,
    addSchedule,
    removeSchedule,
    updateScheduleField,
    midterm,
    setMidterm,
    final,
    setFinal,
    activePicker,
    setActivePicker,
    activeDayPickerId,
    setActiveDayPickerId,
    selectedDayForPicker,
    handleSelectDay,
    handlePickerChange,
    handlePickerDismiss,
    pickerDateValue,
    handleSubmit,
    handleResetChanges,
    hasUnsavedChanges,
    isFormValid,
  };
}
