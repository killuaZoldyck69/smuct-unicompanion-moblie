import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Platform } from "react-native";
import Toast from "react-native-toast-message";
import { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import {
  FIELD_LIMITS,
  extractFieldBookingErrorMessage,
  getScheduleDateBounds,
  isValidCalendarYmd,
  validateFieldBookingDraft,
} from "@/features/field-booking/field-logic";
import { useCreateFieldBooking } from "@/features/field-booking/useFieldBooking";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { NativePickerMode } from "../types";
import { calculateDurationString, toISODateString } from "../utils";

interface UseFieldBookingFormOptions {
  visible?: boolean;
  initialDate?: string | null;
  onSuccess?: () => void;
}

function createDateFromYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDaysToYmd(ymd: string, days: number): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d + days);
}

function toYmdEpochMs(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function clampDateToBounds(
  candidate: Date,
  todayDateKey: string,
  maxBookableDateKey: string,
): Date {
  if (!(candidate instanceof Date) || Number.isNaN(candidate.getTime())) {
    return createDateFromYmd(todayDateKey);
  }
  const year = candidate.getFullYear();
  if (year < 2000 || year > 2100) {
    return createDateFromYmd(
      year < 2000 ? todayDateKey : maxBookableDateKey,
    );
  }
  const candMs = Date.UTC(year, candidate.getMonth(), candidate.getDate());
  if (candMs < toYmdEpochMs(todayDateKey)) {
    return createDateFromYmd(todayDateKey);
  }
  if (candMs > toYmdEpochMs(maxBookableDateKey)) {
    return createDateFromYmd(maxBookableDateKey);
  }
  return candidate;
}

function computeUpcomingWeekendYmd(
  todayDateKey: string,
  dayOfWeek: number,
  maxBookableDateKey: string,
): string {
  const base = createDateFromYmd(todayDateKey);
  let diff = dayOfWeek - base.getDay();
  if (diff <= 0) diff += 7;
  base.setDate(base.getDate() + diff);
  return toISODateString(
    clampDateToBounds(base, todayDateKey, maxBookableDateKey),
  );
}

export function useFieldBookingForm(
  optionsOrCallback?: UseFieldBookingFormOptions | (() => void),
) {
  const isFn = typeof optionsOrCallback === "function";
  const onSuccessCallback = isFn
    ? optionsOrCallback
    : optionsOrCallback?.onSuccess;
  const visible = isFn ? true : (optionsOrCallback?.visible ?? true);
  const initialDate = isFn ? null : optionsOrCallback?.initialDate;

  const { isOffline } = useNetworkStatus();
  const createBookingMutation = useCreateFieldBooking();
  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const dateBounds = useMemo(() => {
    void visible;
    return getScheduleDateBounds();
  }, [visible]);

  const minDate = useMemo(
    () => createDateFromYmd(dateBounds.todayDateKey),
    [dateBounds.todayDateKey],
  );
  const maxDate = useMemo(
    () => createDateFromYmd(dateBounds.maxBookableDateKey),
    [dateBounds.maxBookableDateKey],
  );

  const shortcutDateKeys = useMemo(
    () => ({
      today: dateBounds.todayDateKey,
      tomorrow: toISODateString(
        clampDateToBounds(
          addDaysToYmd(dateBounds.todayDateKey, 1),
          dateBounds.todayDateKey,
          dateBounds.maxBookableDateKey,
        ),
      ),
      saturday: computeUpcomingWeekendYmd(
        dateBounds.todayDateKey,
        6,
        dateBounds.maxBookableDateKey,
      ),
      sunday: computeUpcomingWeekendYmd(
        dateBounds.todayDateKey,
        0,
        dateBounds.maxBookableDateKey,
      ),
    }),
    [dateBounds.todayDateKey, dateBounds.maxBookableDateKey],
  );

  const resolveInitialDate = useCallback(
    (overrideYmd?: string | null): Date => {
      if (
        overrideYmd &&
        isValidCalendarYmd(overrideYmd) &&
        toYmdEpochMs(overrideYmd) >= toYmdEpochMs(dateBounds.todayDateKey) &&
        toYmdEpochMs(overrideYmd) <= toYmdEpochMs(dateBounds.maxBookableDateKey)
      ) {
        return createDateFromYmd(overrideYmd);
      }
      return clampDateToBounds(
        addDaysToYmd(dateBounds.todayDateKey, 1),
        dateBounds.todayDateKey,
        dateBounds.maxBookableDateKey,
      );
    },
    [dateBounds.todayDateKey, dateBounds.maxBookableDateKey],
  );

  const [purpose, setPurpose] = useState("");
  const [selectedDate, setSelectedDateState] = useState<Date>(() =>
    resolveInitialDate(initialDate),
  );
  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("16:30");
  const [nativePickerMode, setNativePickerMode] =
    useState<NativePickerMode>(null);

  useEffect(() => {
    if (visible) {
      setPurpose("");
      setSelectedDateState(resolveInitialDate(initialDate));
      setStartTime("14:00");
      setEndTime("16:30");
      setNativePickerMode(null);
    }
  }, [visible, initialDate, resolveInitialDate]);

  const setSelectedDate = useCallback(
    (date: Date) => {
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
      setSelectedDateState(
        clampDateToBounds(
          date,
          dateBounds.todayDateKey,
          dateBounds.maxBookableDateKey,
        ),
      );
    },
    [dateBounds.todayDateKey, dateBounds.maxBookableDateKey],
  );

  const selectedDateStr = useMemo(
    () => toISODateString(selectedDate),
    [selectedDate],
  );

  const durationInfo = useMemo(() => {
    const base = calculateDurationString(selectedDateStr, startTime, endTime);
    if (!base.isValid) return base;
    if (base.minutes < FIELD_LIMITS.minDurationMinutes) {
      return {
        ...base,
        isValid: false,
        durationText: `Minimum duration is ${FIELD_LIMITS.minDurationMinutes} minutes`,
      };
    }
    if (base.minutes > FIELD_LIMITS.maxDurationMinutes) {
      return {
        ...base,
        isValid: false,
        durationText: `Maximum duration is ${FIELD_LIMITS.maxDurationMinutes / 60} hours`,
      };
    }
    return base;
  }, [selectedDateStr, startTime, endTime]);

  const applyDateOffset = useCallback(
    (days: number) => {
      const target = addDaysToYmd(dateBounds.todayDateKey, days);
      setSelectedDateState(
        clampDateToBounds(
          target,
          dateBounds.todayDateKey,
          dateBounds.maxBookableDateKey,
        ),
      );
    },
    [dateBounds.todayDateKey, dateBounds.maxBookableDateKey],
  );

  const applyUpcomingWeekend = useCallback(
    (dayOfWeek: number) => {
      const ymd = computeUpcomingWeekendYmd(
        dateBounds.todayDateKey,
        dayOfWeek,
        dateBounds.maxBookableDateKey,
      );
      setSelectedDateState(createDateFromYmd(ymd));
    },
    [dateBounds.todayDateKey, dateBounds.maxBookableDateKey],
  );

  const applyTimeSlotPreset = useCallback((start: string, end: string) => {
    setStartTime(start);
    setEndTime(end);
  }, []);

  const openNativePicker = useCallback(
    (mode: Exclude<NativePickerMode, null>) => {
      Keyboard.dismiss();
      setNativePickerMode(mode);
    },
    [],
  );

  const handleDismissNativePicker = useCallback(() => {
    setNativePickerMode(null);
  }, []);

  const handleNativePickerChange = useCallback(
    (_event: DateTimePickerChangeEvent, date?: Date) => {
      const mode = nativePickerMode;
      if (Platform.OS !== "ios") {
        setNativePickerMode(null);
      }
      if (!date) return;

      if (mode === "date") {
        setSelectedDate(date);
      } else if (mode === "start") {
        const h = String(date.getHours()).padStart(2, "0");
        const m = String(date.getMinutes()).padStart(2, "0");
        setStartTime(`${h}:${m}`);
      } else if (mode === "end") {
        const h = String(date.getHours()).padStart(2, "0");
        const m = String(date.getMinutes()).padStart(2, "0");
        setEndTime(`${h}:${m}`);
      }
    },
    [nativePickerMode, setSelectedDate],
  );

  const resetForm = useCallback(() => {
    setPurpose("");
    setSelectedDateState(resolveInitialDate(null));
    setStartTime("14:00");
    setEndTime("16:30");
    setNativePickerMode(null);
  }, [resolveInitialDate]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || createBookingMutation.isPending) return;

    if (isOffline) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Reconnect to the internet before submitting a booking request.",
      });
      return;
    }

    const validation = validateFieldBookingDraft({
      purpose,
      dateYmd: selectedDateStr,
      startTime,
      endTime,
    });

    if (!validation.ok) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: validation.title,
        text2: validation.message,
      });
      return;
    }

    submittingRef.current = true;
    try {
      await createBookingMutation.mutateAsync(validation.payload);
      if (!isMountedRef.current) return;
      resetForm();
      onSuccessCallback?.();
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "Booking Failed",
        text2: extractFieldBookingErrorMessage(
          err,
          "Unable to submit booking request. Please try again.",
        ),
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    createBookingMutation,
    isOffline,
    purpose,
    selectedDateStr,
    startTime,
    endTime,
    resetForm,
    onSuccessCallback,
  ]);

  return {
    purpose,
    setPurpose,
    selectedDate,
    setSelectedDate,
    selectedDateStr,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
    nativePickerMode,
    openNativePicker,
    handleDismissNativePicker,
    shortcutDateKeys,
    durationInfo,
    dateBounds,
    minDate,
    maxDate,
    isOffline,
    isSubmitting: createBookingMutation.isPending,
    applyDateOffset,
    applyUpcomingWeekend,
    applyTimeSlotPreset,
    handleNativePickerChange,
    resetForm,
    handleSubmit,
  };
}
