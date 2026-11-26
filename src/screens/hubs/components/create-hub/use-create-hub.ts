import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import Toast from "react-native-toast-message";
import type { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { useNetworkStatus } from "@/hooks/use-network-status";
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
  isPending: boolean;
  currentUser?: CreateHubCurrentUser | null;
  onSubmit: (payload: CreateHubPayload) => void;
}

export function useCreateHub({
  isVisible,
  isPending,
  currentUser,
  onSubmit,
}: UseCreateHubProps) {
  const isTeacher = currentUser?.role === "TEACHER";
  const isCR = currentUser?.studentProfile?.isCR === true;
  const { isOffline } = useNetworkStatus();

  const [form, setForm] = useState<CreateHubFormState>(INITIAL_FORM_STATE);
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([
    createDefaultScheduleBlock("Sunday"),
  ]);
  const [activePicker, setActivePicker] =
    useState<ActiveTimePickerState | null>(null);
  const [activeDayPickerId, setActiveDayPickerId] = useState<string | null>(
    null,
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const wasVisibleRef = useRef(false);
  const inFlightRef = useRef(false);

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
    if (isVisible && !wasVisibleRef.current) {
      setLocalError(null);
      populateInitialData();
    }
    wasVisibleRef.current = isVisible;
  }, [isVisible, populateInitialData]);

  useEffect(() => {
    if (!isPending) {
      inFlightRef.current = false;
    }
  }, [isPending]);

  const updateFormField = useCallback(
    <K extends keyof CreateHubFormState>(key: K, value: CreateHubFormState[K]) => {
      setLocalError(null);
      setForm((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
    },
    [],
  );

  const handleResetForm = useCallback(() => {
    setLocalError(null);
    setForm(INITIAL_FORM_STATE);
    setSchedules([createDefaultScheduleBlock("Sunday")]);
    populateInitialData();
    Toast.show({ type: "info", text1: "Form Cleared" });
  }, [populateInitialData]);

  const addSchedule = useCallback(() => {
    setLocalError(null);
    setSchedules((prev) => [...prev, createDefaultScheduleBlock("Monday")]);
  }, []);

  const removeSchedule = useCallback((id: string) => {
    setLocalError(null);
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
      setLocalError(null);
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
    if (isPending || inFlightRef.current) return;

    if (isOffline) {
      setLocalError(
        "You appear to be offline. Reconnect to the internet to create a course hub.",
      );
      return;
    }

    const validation = validateHubForm(form, isCR);
    if (!validation.isValid) {
      setLocalError(validation.errorMessage);
      return;
    }

    const rangeCheck = validateScheduleTimeRanges(schedules);
    if (!rangeCheck.ok) {
      setLocalError(rangeCheck.message || "Please check your weekly class times.");
      return;
    }

    setLocalError(null);
    inFlightRef.current = true;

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
  }, [form, isCR, isOffline, isPending, schedules, onSubmit]);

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
    localError,
    isTeacher,
    isCR,
    pickerDateValue,
  };
}
