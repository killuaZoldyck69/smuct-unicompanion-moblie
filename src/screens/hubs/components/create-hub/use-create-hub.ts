import { useState, useCallback, useEffect, useMemo } from "react";
import Toast from "react-native-toast-message";
import type { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import {
  formatDateTo12hTime,
  validateScheduleTimeRanges,
} from "@/screens/schedule/schedule-logic";
import {
  CreateHubCurrentUser,
  CreateHubFormState,
  ScheduleBlock,
  ActiveTimePickerState,
  CreateHubPayload,
} from "./types";
import {
  INITIAL_FORM_STATE,
  createDefaultScheduleBlock,
} from "./constants";
import { validateHubForm } from "./utils";

interface UseCreateHubProps {
  isVisible: boolean;
  currentUser?: CreateHubCurrentUser | null;
  onSubmit: (payload: CreateHubPayload) => void;
}

export function useCreateHub({
  isVisible,
  currentUser,
  onSubmit,
}: UseCreateHubProps) {
  const isTeacher = currentUser?.role === "TEACHER";
  const isCR = currentUser?.studentProfile?.isCR === true;

  const [form, setForm] = useState<CreateHubFormState>(INITIAL_FORM_STATE);
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([
    createDefaultScheduleBlock("Sunday"),
  ]);
  const [activePicker, setActivePicker] =
    useState<ActiveTimePickerState | null>(null);
  const [activeDayPickerId, setActiveDayPickerId] = useState<string | null>(
    null,
  );

  const populateInitialData = useCallback(() => {
    if (isTeacher) {
      setForm((prev) => ({
        ...prev,
        teacherId: currentUser?.id || "",
      }));
    } else if (isCR) {
      const sp = currentUser?.studentProfile;
      setForm((prev) => ({
        ...prev,
        department: sp?.department || "",
        batch: sp?.batch || "",
        section: sp?.section || "",
        semesterNumber: sp?.currentSemester?.toString() || "",
        termOffer: sp?.currentTerm || `Fall ${new Date().getFullYear()}`,
      }));
    }
  }, [isTeacher, isCR, currentUser]);

  useEffect(() => {
    if (isVisible) {
      populateInitialData();
    }
  }, [isVisible, populateInitialData]);

  const updateFormField = useCallback(
    <K extends keyof CreateHubFormState>(key: K, value: CreateHubFormState[K]) => {
      setForm((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
    },
    [],
  );

  const handleResetForm = useCallback(() => {
    setForm(INITIAL_FORM_STATE);
    setSchedules([createDefaultScheduleBlock("Sunday")]);
    populateInitialData();
    Toast.show({ type: "info", text1: "Form Cleared" });
  }, [populateInitialData]);

  const addSchedule = useCallback(() => {
    setSchedules((prev) => [...prev, createDefaultScheduleBlock("Monday")]);
  }, []);

  const removeSchedule = useCallback((id: string) => {
    setSchedules((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((s) => s.id !== id);
    });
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

  const handleTimeChange = useCallback(
    (_event: DateTimePickerChangeEvent, selectedDate?: Date) => {
      if (activePicker && selectedDate) {
        const field = activePicker.type === "start" ? "startTime" : "endTime";
        updateScheduleField(activePicker.id, field, selectedDate);
      }
      setActivePicker(null);
    },
    [activePicker, updateScheduleField],
  );

  const handleCreate = useCallback(() => {
    const validation = validateHubForm(form, isCR);
    if (!validation.isValid) {
      Toast.show({
        type: "error",
        text1: validation.errorTitle,
        text2: validation.errorMessage,
      });
      return;
    }

    const rangeCheck = validateScheduleTimeRanges(schedules);
    if (!rangeCheck.ok) {
      Toast.show({
        type: "error",
        text1: "Invalid Class Time",
        text2: rangeCheck.message,
      });
      return;
    }

    const formattedSchedules = schedules.map((s) => ({
      day: s.day,
      startTime: formatDateTo12hTime(s.startTime),
      endTime: formatDateTo12hTime(s.endTime),
      room: s.room.trim() || "TBA",
    }));

    const payload: CreateHubPayload = {
      ...validation.normalized,
      teacherId: form.teacherId || undefined,
      weeklyClassSchedule: formattedSchedules,
    };

    onSubmit(payload);
  }, [form, isCR, schedules, onSubmit]);

  const selectedPickerSchedule = useMemo(() => {
    return activePicker
      ? schedules.find((s) => s.id === activePicker.id) || null
      : null;
  }, [activePicker, schedules]);

  const pickerDateValue = useMemo(() => {
    if (!selectedPickerSchedule || !activePicker) return new Date();
    return activePicker.type === "start"
      ? selectedPickerSchedule.startTime
      : selectedPickerSchedule.endTime;
  }, [selectedPickerSchedule, activePicker]);

  return {
    form,
    setForm,
    updateFormField,
    schedules,
    addSchedule,
    removeSchedule,
    updateScheduleField,
    activePicker,
    setActivePicker,
    activeDayPickerId,
    setActiveDayPickerId,
    handleTimeChange,
    handleResetForm,
    handleCreate,
    isTeacher,
    isCR,
    pickerDateValue,
  };
}
