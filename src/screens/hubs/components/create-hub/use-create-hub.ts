import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { Platform } from "react-native";
import Toast from "react-native-toast-message";
import type { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  MAX_HUB_ROOM_LENGTH,
  MAX_HUB_SCHEDULE_SLOTS,
} from "@/features/hubs/hub-core-logic";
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
import { resolveCanonicalDepartmentName, validateHubForm } from "./utils";

interface UseCreateHubProps {
  isVisible: boolean;
  isPending: boolean;
  submitError?: string | null;
  currentUser?: CreateHubCurrentUser | null;
  onSubmit: (payload: CreateHubPayload) => void;
}

export function useCreateHub({
  isVisible,
  isPending,
  submitError,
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
        department: resolveCanonicalDepartmentName(sp?.department),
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
      setForm(INITIAL_FORM_STATE);
      setSchedules([createDefaultScheduleBlock("Sunday")]);
      inFlightRef.current = false;
      populateInitialData();
    } else if (!isVisible && wasVisibleRef.current) {
      inFlightRef.current = false;
      setActivePicker(null);
      setActiveDayPickerId(null);
    }
    wasVisibleRef.current = isVisible;
  }, [isVisible, populateInitialData]);

  useEffect(() => {
    if (!isPending || submitError) {
      inFlightRef.current = false;
    }
  }, [isPending, submitError]);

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
    Toast.show({
      type: "info",
      text1: "Form Cleared",
      text2: isCR
        ? "Course fields cleared. Your CR cohort details were kept."
        : "All course hub fields have been reset.",
    });
  }, [isCR, populateInitialData]);

  const addSchedule = useCallback(() => {
    setLocalError(null);
    setSchedules((prev) => {
      if (prev.length >= MAX_HUB_SCHEDULE_SLOTS) {
        Toast.show({
          type: "info",
          text1: "Schedule Limit Reached",
          text2: `You can add up to ${MAX_HUB_SCHEDULE_SLOTS} weekly class slots.`,
        });
        return prev;
      }
      return [...prev, createDefaultScheduleBlock("Monday")];
    });
  }, []);

  const removeSchedule = useCallback(
    (id: string) => {
      setLocalError(null);
      if (schedules.length <= 1) {
        Toast.show({
          type: "info",
          text1: "Schedule Required",
          text2: "At least one weekly class slot is required.",
        });
        return;
      }
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    },
    [schedules.length],
  );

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
      if (!selectedDate) {
        setActivePicker(null);
        return;
      }
      if (activePicker) {
        const field = activePicker.type === "start" ? "startTime" : "endTime";
        updateScheduleField(activePicker.id, field, selectedDate);
      }
      if (Platform.OS !== "ios") {
        setActivePicker(null);
      }
    },
    [activePicker, updateScheduleField],
  );

  const handleCreate = useCallback(() => {
    if (isPending || inFlightRef.current) return;

    if (isOffline) {
      const offlineMsg =
        "You appear to be offline. Reconnect to the internet to create a course hub.";
      setLocalError(offlineMsg);
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: offlineMsg,
      });
      return;
    }

    const validation = validateHubForm(form, isCR);
    if (!validation.isValid) {
      setLocalError(validation.errorMessage);
      Toast.show({
        type: "error",
        text1: "Check Course Details",
        text2: validation.errorMessage,
      });
      return;
    }

    if (schedules.length > MAX_HUB_SCHEDULE_SLOTS) {
      const limitMsg = `A course hub can have at most ${MAX_HUB_SCHEDULE_SLOTS} weekly class slots.`;
      setLocalError(limitMsg);
      Toast.show({
        type: "error",
        text1: "Too Many Class Slots",
        text2: limitMsg,
      });
      return;
    }

    if (schedules.some((s) => s.room.trim().length > MAX_HUB_ROOM_LENGTH)) {
      const roomMsg = `Room or lab name must be at most ${MAX_HUB_ROOM_LENGTH} characters.`;
      setLocalError(roomMsg);
      Toast.show({
        type: "error",
        text1: "Invalid Room Name",
        text2: roomMsg,
      });
      return;
    }

    const rangeCheck = validateScheduleTimeRanges(schedules);
    if (!rangeCheck.ok) {
      const rangeMsg =
        rangeCheck.message || "Please check your weekly class times.";
      setLocalError(rangeMsg);
      Toast.show({
        type: "error",
        text1: "Invalid Class Schedule",
        text2: rangeMsg,
      });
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
