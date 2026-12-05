import { useState, useEffect, useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import Toast from "react-native-toast-message";

import {
  useCreateNotice,
  useUpdateNotice,
} from "@/features/notices/useNotices";
import {
  NoticeCategory,
  NOTICE_COPY_TO_ITEM_MAX_LENGTH,
  NOTICE_COPY_TO_MAX_ITEMS,
  convertNoticeBodyToEditorHtml,
  extractPlainTextForCopyShare,
  generateNoticeIdempotencyKey,
  isValidNoticeIdempotencyKey,
  normalizeNoticeCategory,
  normalizeNoticeCopyToList,
  validateNoticeDraft,
} from "@/features/notices/notice-logic";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { formatDate } from "@/utils/date-formatter";
import { NoticeCategoryKey, NormalizedNotice } from "../../types";
import { detectNoticeCategory } from "../../utils";
import { resolveNoticeVisualTheme } from "../../theme/notice-visual-theme-resolver";
import {
  clearNoticeDraft,
  loadNoticeDraft,
  saveNoticeDraft,
} from "./notice-draft-storage";

interface UseNoticeComposerOptions {
  visible: boolean;
  noticeToEdit?: NormalizedNotice | null;
  onClose: () => void;
  onSuccess?: (mode: "create" | "edit") => void;
}

export function useNoticeComposer({
  visible,
  noticeToEdit,
  onClose,
  onSuccess,
}: UseNoticeComposerOptions) {
  const { user } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const userId = user?.id ?? null;
  const isEditing = !!noticeToEdit;

  const [step, setStep] = useState<"compose" | "preview">("compose");
  const [title, setTitle] = useState(() => noticeToEdit?.title || "");
  const [referenceNo, setReferenceNo] = useState(
    () => noticeToEdit?.referenceNo || "",
  );
  const [category, setCategory] = useState<NoticeCategory | "">(() =>
    noticeToEdit?.category
      ? normalizeNoticeCategory(noticeToEdit.category)
      : "",
  );
  const [body, setBody] = useState(() =>
    noticeToEdit?.body ? convertNoticeBodyToEditorHtml(noticeToEdit.body) : "",
  );
  const [bodyPlainLength, setBodyPlainLength] = useState(() =>
    noticeToEdit?.body
      ? extractPlainTextForCopyShare(noticeToEdit.body).length
      : 0,
  );
  const [issuerName, setIssuerName] = useState(
    () => noticeToEdit?.issuerName || "",
  );
  const [issuerDesignation, setIssuerDesignation] = useState(
    () => noticeToEdit?.issuerDesignation || "",
  );
  const [copyTo, setCopyTo] = useState<string[]>(() =>
    normalizeNoticeCopyToList(noticeToEdit?.copyTo),
  );
  const [ccInput, setCcInput] = useState("");
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [draftSavedTime, setDraftSavedTime] = useState<string | null>(null);

  const { mutateAsync: createNoticeAsync, isPending: isCreating } =
    useCreateNotice();
  const { mutateAsync: updateNoticeAsync, isPending: isUpdating } =
    useUpdateNotice();
  const isPending = isCreating || isUpdating;

  const idempotencyKeyRef = useRef<string>(generateNoticeIdempotencyKey());
  const submittingRef = useRef(false);
  const hasLoadedDraftRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      hasLoadedDraftRef.current = false;
      return;
    }

    let cancelled = false;

    if (noticeToEdit) {
      if (hasLoadedDraftRef.current) return;
      hasLoadedDraftRef.current = true;
      const formattedBody = convertNoticeBodyToEditorHtml(noticeToEdit.body);
      setTitle(noticeToEdit.title || "");
      setReferenceNo(noticeToEdit.referenceNo || "");
      setCategory(
        noticeToEdit.category
          ? normalizeNoticeCategory(noticeToEdit.category)
          : detectNoticeCategory(noticeToEdit),
      );
      setBody(formattedBody);
      setBodyPlainLength(extractPlainTextForCopyShare(formattedBody).length);
      setIssuerName(noticeToEdit.issuerName || "");
      setIssuerDesignation(noticeToEdit.issuerDesignation || "");
      setCopyTo(normalizeNoticeCopyToList(noticeToEdit.copyTo));
      setStep("compose");
      setHasRestoredDraft(false);
      setDraftSavedTime(null);
      setCcInput("");
      return;
    }

    if (!userId || hasLoadedDraftRef.current) {
      return;
    }
    hasLoadedDraftRef.current = true;
    setStep("compose");
    setCcInput("");

    (async () => {
      const saved = await loadNoticeDraft(userId);
      if (cancelled) return;

      if (saved) {
        idempotencyKeyRef.current = isValidNoticeIdempotencyKey(
          saved.idempotencyKey,
        )
          ? saved.idempotencyKey!
          : generateNoticeIdempotencyKey();
        const formattedBody = convertNoticeBodyToEditorHtml(saved.body);
        setTitle(saved.title);
        setReferenceNo(saved.referenceNo);
        setCategory(saved.category || "");
        setBody(formattedBody);
        setBodyPlainLength(extractPlainTextForCopyShare(formattedBody).length);
        setIssuerName(saved.issuerName);
        setIssuerDesignation(saved.issuerDesignation);
        setCopyTo(saved.copyTo);
        setHasRestoredDraft(true);
        setDraftSavedTime(
          new Date(saved.savedAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
        return;
      }

      idempotencyKeyRef.current = generateNoticeIdempotencyKey();
      setTitle("");
      setReferenceNo("");
      setCategory("");
      setBody("");
      setBodyPlainLength(0);
      setIssuerName("");
      setIssuerDesignation("");
      setCopyTo([]);
      setHasRestoredDraft(false);
      setDraftSavedTime(null);
    })();

    return () => {
      cancelled = true;
    };
  }, [noticeToEdit, visible, userId]);

  const handleBodyChange = useCallback((html: string) => {
    setBody(html);
    setBodyPlainLength(extractPlainTextForCopyShare(html).length);
  }, []);

  const handleSaveDraft = useCallback(async () => {
    if (isEditing || !userId) return;

    const savedAt = new Date().toISOString();
    const ok = await saveNoticeDraft(userId, {
      title,
      referenceNo,
      category,
      body,
      issuerName,
      issuerDesignation,
      copyTo,
      idempotencyKey: idempotencyKeyRef.current,
      savedAt,
    });
    if (!ok) {
      Toast.show({
        type: "error",
        text1: "Save Failed",
        text2: "Unable to save draft locally. Please try again.",
      });
      return;
    }

    setDraftSavedTime(
      new Date(savedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
    setHasRestoredDraft(true);
    Toast.show({
      type: "success",
      text1: "Draft Saved",
      text2: "Notice draft has been saved locally.",
    });
  }, [
    isEditing,
    userId,
    title,
    referenceNo,
    category,
    body,
    issuerName,
    issuerDesignation,
    copyTo,
  ]);

  const handleDiscardDraft = useCallback(async () => {
    if (userId) {
      await clearNoticeDraft(userId);
    }
    idempotencyKeyRef.current = generateNoticeIdempotencyKey();
    setTitle("");
    setReferenceNo("");
    setCategory("");
    setBody("");
    setBodyPlainLength(0);
    setIssuerName("");
    setIssuerDesignation("");
    setCopyTo([]);
    setCcInput("");
    setHasRestoredDraft(false);
    setDraftSavedTime(null);
    Toast.show({
      type: "info",
      text1: "Draft Cleared",
      text2: "All draft content has been reset.",
    });
  }, [userId]);

  const handleAddCc = useCallback(() => {
    const trimmed = ccInput
      .trim()
      .slice(0, NOTICE_COPY_TO_ITEM_MAX_LENGTH);
    if (!trimmed) return;

    if (copyTo.length >= NOTICE_COPY_TO_MAX_ITEMS) {
      Toast.show({
        type: "error",
        text1: "Maximum Recipients Reached",
        text2: `You can add at most ${NOTICE_COPY_TO_MAX_ITEMS} CC recipients.`,
      });
      return;
    }

    const lower = trimmed.toLowerCase();
    if (copyTo.some((existing) => existing.trim().toLowerCase() === lower)) {
      setCcInput("");
      return;
    }

    setCopyTo((prev) => [...prev, trimmed]);
    setCcInput("");
  }, [ccInput, copyTo]);

  const handleRemoveCc = useCallback((indexToRemove: number) => {
    setCopyTo((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }, []);

  const handleProceedToPreview = useCallback(() => {
    Keyboard.dismiss();

    const pendingCc = ccInput.trim().slice(0, NOTICE_COPY_TO_ITEM_MAX_LENGTH);
    let effectiveCopyTo = copyTo;
    let shouldClearCcInput = false;

    if (pendingCc) {
      const pendingLower = pendingCc.toLowerCase();
      const exists = copyTo.some(
        (existing) => existing.trim().toLowerCase() === pendingLower,
      );
      if (exists) {
        shouldClearCcInput = true;
      } else {
        effectiveCopyTo = [...copyTo, pendingCc];
        shouldClearCcInput = true;
      }
    }

    const validation = validateNoticeDraft({
      title,
      referenceNo,
      category,
      body,
      issuerName,
      issuerDesignation,
      copyTo: effectiveCopyTo,
    });

    if (!validation.valid) {
      Toast.show({
        type: "error",
        text1: validation.errorTitle,
        text2: validation.errorMessage,
      });
      return;
    }

    if (shouldClearCcInput) {
      setCopyTo(validation.sanitized.copyTo);
      setCcInput("");
    }

    if (!isEditing && userId) {
      void saveNoticeDraft(userId, {
        title,
        referenceNo,
        category,
        body,
        issuerName,
        issuerDesignation,
        copyTo: validation.sanitized.copyTo,
        idempotencyKey: idempotencyKeyRef.current,
        savedAt: new Date().toISOString(),
      });
    }

    setStep("preview");
  }, [
    ccInput,
    copyTo,
    title,
    referenceNo,
    category,
    body,
    issuerName,
    issuerDesignation,
    isEditing,
    userId,
  ]);

  const handleBackToCompose = useCallback(() => {
    if (isPending || submittingRef.current) return;
    setStep("compose");
  }, [isPending]);

  const handlePublish = useCallback(async () => {
    if (submittingRef.current || isPending) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Connect to the internet before publishing a notice.",
      });
      return;
    }

    const validation = validateNoticeDraft({
      title,
      referenceNo,
      category,
      body,
      issuerName,
      issuerDesignation,
      copyTo,
    });

    if (!validation.valid) {
      Toast.show({
        type: "error",
        text1: validation.errorTitle,
        text2: validation.errorMessage,
      });
      return;
    }

    submittingRef.current = true;
    const { sanitized } = validation;

    try {
      if (isEditing && noticeToEdit) {
        await updateNoticeAsync({
          id: noticeToEdit.id,
          data: sanitized,
        });
      } else {
        await createNoticeAsync({
          ...sanitized,
          idempotencyKey: idempotencyKeyRef.current,
        });
        if (userId) {
          await clearNoticeDraft(userId);
        }
        idempotencyKeyRef.current = generateNoticeIdempotencyKey();
      }

      const mode: "create" | "edit" = isEditing ? "edit" : "create";
      onClose();
      if (onSuccess) {
        onSuccess(mode);
      } else {
        Toast.show({
          type: "success",
          text1: mode === "edit" ? "Notice Updated" : "Notice Published",
          text2:
            mode === "edit"
              ? "Official notice changes have been saved successfully."
              : "Official announcement published to the campus noticeboard.",
          visibilityTime: 4000,
        });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: isEditing ? "Update Failed" : "Publish Failed",
        text2: extractApiErrorMessage(
          err,
          "An error occurred while saving the notice. Please try again.",
          isOffline,
        ),
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    isPending,
    isOffline,
    title,
    referenceNo,
    category,
    body,
    issuerName,
    issuerDesignation,
    copyTo,
    isEditing,
    noticeToEdit,
    updateNoticeAsync,
    createNoticeAsync,
    userId,
    onClose,
    onSuccess,
  ]);

  const handleClose = useCallback(() => {
    if (isPending || submittingRef.current) return;
    Keyboard.dismiss();
    onClose();
  }, [isPending, onClose]);

  const handleRequestClose = useCallback(() => {
    if (isPending || submittingRef.current) return;
    if (step === "preview") {
      setStep("compose");
      return;
    }
    handleClose();
  }, [isPending, step, handleClose]);

  const previewCategory: NoticeCategoryKey =
    (category as NoticeCategoryKey) ||
    detectNoticeCategory({
      title,
      referenceNo,
      body,
      issuerName,
      issuerDesignation,
      copyTo,
    });
  const previewTheme = resolveNoticeVisualTheme(previewCategory);
  const previewDateLabel =
    isEditing && noticeToEdit?.formattedDate
      ? noticeToEdit.formattedDate
      : formatDate(new Date().toISOString());

  return {
    isEditing,
    isPending,
    step,
    title,
    setTitle,
    referenceNo,
    setReferenceNo,
    category,
    setCategory,
    body,
    bodyPlainLength,
    handleBodyChange,
    issuerName,
    setIssuerName,
    issuerDesignation,
    setIssuerDesignation,
    copyTo,
    ccInput,
    setCcInput,
    hasRestoredDraft,
    draftSavedTime,
    previewTheme,
    previewDateLabel,
    handleSaveDraft,
    handleDiscardDraft,
    handleAddCc,
    handleRemoveCc,
    handleProceedToPreview,
    handleBackToCompose,
    handlePublish,
    handleClose,
    handleRequestClose,
  };
}
