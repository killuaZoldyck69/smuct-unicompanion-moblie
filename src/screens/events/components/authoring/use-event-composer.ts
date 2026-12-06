import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Keyboard } from "react-native";
import { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";

import {
  useCreateCampusEvent,
  useUpdateCampusEvent,
} from "@/features/events/useEvents";
import {
  EventCategory,
  EventDraftFieldErrors,
  applyDhakaDateSelection,
  applyDhakaTimeSelection,
  applyDhakaWebDate,
  applyDhakaWebTime,
  convertEventDescriptionToEditorHtml,
  extractPlainTextForEventCopyShare,
  generateEventIdempotencyKey,
  isValidEventIdempotencyKey,
  normalizeEventCategory,
  parseSafeEventDate,
  validateEventDraft,
} from "@/features/events/event-logic";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { CampusEventItem } from "@/services/event-service";

export interface UseEventComposerOptions {
  visible: boolean;
  modalVisible: boolean;
  eventToEdit?: CampusEventItem | null;
  onClose: () => void;
  onSuccess?: (mode: "create" | "edit", title: string) => void;
  onPendingChange?: (pending: boolean) => void;
}

export function useEventComposer({
  visible,
  modalVisible,
  eventToEdit,
  onClose,
  onSuccess,
  onPendingChange,
}: UseEventComposerOptions) {
  const isEditing = Boolean(eventToEdit);
  const { isOffline } = useNetworkStatus();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("GENERAL");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [eventDate, setEventDate] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [errors, setErrors] = useState<EventDraftFieldErrors>({});

  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const lastIsEditingRef = useRef(false);

  if (visible) {
    lastIsEditingRef.current = isEditing;
  }

  const { mutateAsync: createMutateAsync, isPending: isCreating } =
    useCreateCampusEvent();
  const { mutateAsync: updateMutateAsync, isPending: isUpdating } =
    useUpdateCampusEvent();
  const isPending = isCreating || isUpdating;

  useEffect(() => {
    onPendingChange?.(isPending);
    return () => {
      onPendingChange?.(false);
    };
  }, [isPending, onPendingChange]);

  const descriptionPlainLength = useMemo(
    () => extractPlainTextForEventCopyShare(description).length,
    [description],
  );

  const clearForm = useCallback(() => {
    setTitle("");
    setCategory("GENERAL");
    setDescription("");
    setLocation("");
    setOrganizer("");
    setEventDate(new Date());
    setShowDatePicker(false);
    setShowTimePicker(false);
    setErrors({});
    idempotencyKeyRef.current = null;
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (eventToEdit) {
      setTitle(eventToEdit.title || "");
      setCategory(normalizeEventCategory(eventToEdit.category));
      setDescription(
        convertEventDescriptionToEditorHtml(eventToEdit.description || ""),
      );
      setLocation(eventToEdit.location || "");
      setOrganizer(eventToEdit.organizer || "");
      setEventDate(parseSafeEventDate(eventToEdit.eventDate));
      setShowDatePicker(false);
      setShowTimePicker(false);
      setErrors({});
      idempotencyKeyRef.current = null;
    } else {
      clearForm();
      idempotencyKeyRef.current = generateEventIdempotencyKey();
    }
  }, [eventToEdit, visible, clearForm]);

  useEffect(() => {
    if (!modalVisible && !visible) {
      lastIsEditingRef.current = false;
      clearForm();
    }
  }, [modalVisible, visible, clearForm]);

  const handleClose = useCallback(() => {
    if (isPending || submittingRef.current) return;
    Keyboard.dismiss();
    setShowDatePicker(false);
    setShowTimePicker(false);
    onClose();
  }, [isPending, onClose]);

  const clearFieldError = useCallback((field: keyof EventDraftFieldErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const handleTitleChange = useCallback(
    (text: string) => {
      setTitle(text);
      clearFieldError("title");
    },
    [clearFieldError],
  );

  const handleCategorySelect = useCallback(
    (key: string) => {
      setCategory(normalizeEventCategory(key));
      clearFieldError("category");
    },
    [clearFieldError],
  );

  const handleLocationChange = useCallback(
    (text: string) => {
      setLocation(text);
      clearFieldError("location");
    },
    [clearFieldError],
  );

  const handleOrganizerChange = useCallback(
    (text: string) => {
      setOrganizer(text);
      clearFieldError("organizer");
    },
    [clearFieldError],
  );

  const handleDescriptionChange = useCallback(
    (html: string) => {
      setDescription(html);
      clearFieldError("description");
    },
    [clearFieldError],
  );

  const handleDateValueChange = useCallback(
    (_event: DateTimePickerChangeEvent, selectedDate?: Date) => {
      setShowDatePicker(false);
      if (selectedDate && !Number.isNaN(selectedDate.getTime())) {
        setEventDate((prev) => applyDhakaDateSelection(prev, selectedDate));
        clearFieldError("eventDate");
      }
    },
    [clearFieldError],
  );

  const handleTimeValueChange = useCallback(
    (_event: DateTimePickerChangeEvent, selectedDate?: Date) => {
      setShowTimePicker(false);
      if (selectedDate && !Number.isNaN(selectedDate.getTime())) {
        setEventDate((prev) => applyDhakaTimeSelection(prev, selectedDate));
        clearFieldError("eventDate");
      }
    },
    [clearFieldError],
  );

  const handleWebDateChange = useCallback(
    (rawValue: string) => {
      setEventDate((prev) => applyDhakaWebDate(prev, rawValue));
      clearFieldError("eventDate");
    },
    [clearFieldError],
  );

  const handleWebTimeChange = useCallback(
    (rawValue: string) => {
      setEventDate((prev) => applyDhakaWebTime(prev, rawValue));
      clearFieldError("eventDate");
    },
    [clearFieldError],
  );

  const handleSubmit = useCallback(async () => {
    if (isPending || submittingRef.current) return;
    Keyboard.dismiss();

    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Connect to the internet to publish or update this event.",
      });
      return;
    }

    const validation = validateEventDraft({
      title,
      category,
      description,
      location,
      organizer,
      eventDate,
    });

    if (!validation.valid) {
      setErrors({ [validation.field]: validation.fieldError });
      Toast.show({
        type: "error",
        text1: validation.errorTitle,
        text2: validation.errorMessage,
      });
      return;
    }

    setErrors({});
    submittingRef.current = true;
    const { sanitized } = validation;

    try {
      if (isEditing && eventToEdit) {
        await updateMutateAsync({
          id: eventToEdit.id,
          data: sanitized,
        });
      } else {
        if (!isValidEventIdempotencyKey(idempotencyKeyRef.current)) {
          idempotencyKeyRef.current = generateEventIdempotencyKey();
        }
        await createMutateAsync({
          ...sanitized,
          idempotencyKey: idempotencyKeyRef.current ?? undefined,
        });
      }

      idempotencyKeyRef.current = null;
      onClose();
      onSuccess?.(isEditing ? "edit" : "create", sanitized.title);
    } catch (error: unknown) {
      Toast.show({
        type: "error",
        text1: isEditing ? "Update Failed" : "Publish Failed",
        text2: extractApiErrorMessage(
          error,
          isEditing
            ? "Unable to update campus event. Please try again."
            : "Unable to publish campus event. Please try again.",
        ),
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    isPending,
    isOffline,
    title,
    category,
    description,
    location,
    organizer,
    eventDate,
    isEditing,
    eventToEdit,
    updateMutateAsync,
    createMutateAsync,
    onClose,
    onSuccess,
  ]);

  const displayIsEditing = visible ? isEditing : lastIsEditingRef.current;

  return {
    isEditing: displayIsEditing,
    isPending,
    title,
    category,
    description,
    descriptionPlainLength,
    location,
    organizer,
    eventDate,
    showDatePicker,
    setShowDatePicker,
    showTimePicker,
    setShowTimePicker,
    errors,
    handleClose,
    handleRequestClose: handleClose,
    handleTitleChange,
    handleCategorySelect,
    handleLocationChange,
    handleOrganizerChange,
    handleDescriptionChange,
    handleDateValueChange,
    handleTimeValueChange,
    handleWebDateChange,
    handleWebTimeChange,
    handleSubmit,
  };
}
