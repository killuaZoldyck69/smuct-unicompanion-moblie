import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { Alert, Platform } from "react-native";
import type { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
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

export function useEditHub({
  isVisible,
  isPending = false,
  hubDetails,
  onSubmit,
}: UseEditHubProps) {
  const { isOffline } = useNetworkStatus();
  const wasVisibleRef = useRef(false);
  const [form, setForm] = useState<EditHubFormState>(EMPTY_FORM);
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([]);
  const [midterm, setMidterm] = useState<ExamState>(EMPTY_EXAM_STATE);
  const [final, setFinal] = useState<ExamState>(EMPTY_EXAM_STATE);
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

    setForm({
      courseName: hubDetails.courseName ?? "",
      courseCode: hubDetails.courseCode ?? "",
      credit: hubDetails.credit != null ? String(hubDetails.credit) : "",
      department: hubDetails.department ?? "",
      batch: hubDetails.batch ?? "",
      section: hubDetails.section ?? "",
      semesterNumber:
        hubDetails.semesterNumber != null
          ? String(hubDetails.semesterNumber)
          : "",
      termOffer: hubDetails.termOffer ?? "",
      meetUrl: hubDetails.meetUrl ?? "",
    });

    setSchedules(parseScheduleBlocks(hubDetails));
    setMidterm(parseExamState(hubDetails, "Midterm"));
    setFinal(parseExamState(hubDetails, "Final"));
  }, [isVisible, hubDetails]);

  const updateField = useCallback(
    <K extends keyof EditHubFormState>(key: K, raw: string) => {
      const formatters: Partial<Record<keyof EditHubFormState, (v: string) => string>> = {
        courseName: formatCourseName,
        courseCode: formatCourseCode,
        credit: formatCredit,
        department: (v) => v.toUpperCase(),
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

  const handleSubmit = useCallback(() => {
    if (isPending) return;

    if (isOffline) {
      Alert.alert(
        "You're Offline",
        "Please reconnect to the internet before saving course hub changes.",
      );
      return;
    }

    const trimmedCredit = form.credit.trim();
    const parsedCredit = trimmedCredit ? Number(trimmedCredit) : undefined;
    if (
      parsedCredit !== undefined &&
      (!Number.isFinite(parsedCredit) ||
        parsedCredit <= 0 ||
        parsedCredit > MAX_HUB_CREDIT)
    ) {
      Alert.alert(
        "Invalid Credit",
        `Credit must be a positive number up to ${MAX_HUB_CREDIT} (e.g. 3 or 1.5).`,
      );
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
      Alert.alert(
        "Invalid Semester",
        `Semester number must be a whole number between 1 and ${MAX_HUB_SEMESTER}.`,
      );
      return;
    }

    const trimmedMeetUrl = form.meetUrl.trim();
    let safeMeetUrl: string | null = null;
    if (trimmedMeetUrl) {
      safeMeetUrl = normalizeSafeMeetUrl(trimmedMeetUrl);
      if (!safeMeetUrl) {
        Alert.alert(
          "Invalid Class Link",
          "Please enter a valid http:// or https:// online classroom link.",
        );
        return;
      }
    }

    const rangeCheck = validateScheduleTimeRanges(schedules);
    if (!rangeCheck.ok) {
      Alert.alert("Invalid Class Time", rangeCheck.message);
      return;
    }

    const examCheck = validateExamDrafts(midterm, final);
    if (!examCheck.ok) {
      Alert.alert("Invalid Exam Schedule", examCheck.message);
      return;
    }

    const payload: EditHubPayload = {
      courseName: form.courseName.trim(),
      courseCode: form.courseCode.trim() || undefined,
      credit: parsedCredit,
      department: form.department.trim(),
      batch: form.batch.trim(),
      section: form.section.trim() || undefined,
      semesterNumber: parsedSemester,
      termOffer: form.termOffer.trim() || undefined,
      meetUrl: safeMeetUrl,
      weeklyClassSchedule: buildSchedulePayload(schedules),
      termExams: examCheck.entries,
    };

    onSubmit(payload);
  }, [isPending, isOffline, form, schedules, midterm, final, onSubmit]);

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
    isFormValid,
  };
}
