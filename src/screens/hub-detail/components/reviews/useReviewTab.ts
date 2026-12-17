import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import Toast from "react-native-toast-message";

import {
  useReviews,
  useSubmitReview,
  useEditReview,
  useDeleteReview,
  useUpdateReviewSettings,
} from "@/features/hubs/useHubs";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { ReviewItem, ReviewsDataResponse } from "./types";
import {
  buildReviewSubmissionPayload,
  MAX_REVIEW_QUESTIONS,
  sanitizeCustomQuestionsDraft,
} from "./reviews-logic";

interface UseReviewTabProps {
  hubId: string;
}

export function useReviewTab({ hubId }: UseReviewTabProps) {
  const { isOffline } = useNetworkStatus();
  const inFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const schedulePostModalToast = useCallback(
    (text1: string, text2?: string) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null;
        Toast.show({ type: "success", text1, ...(text2 ? { text2 } : {}) });
      }, 320);
    },
    [],
  );

  const {
    data: rawReviewsData,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useReviews(hubId);
  const reviewsData = rawReviewsData as ReviewsDataResponse | undefined;

  const { mutate: submitReviewMutate, isPending: isSubmitPending } =
    useSubmitReview(hubId);
  const { mutate: editReviewMutate, isPending: isEditPending } =
    useEditReview(hubId);
  const { mutate: deleteReviewMutate, isPending: isDeletePending } =
    useDeleteReview(hubId);
  const { mutate: settingsMutate, isPending: isSettingsPending } =
    useUpdateReviewSettings(hubId);

  // Student Review Form Modal (Create & Edit)
  const [isSubmitModalVisible, setIsSubmitModalVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Teacher Settings Modal
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [newQuestionText, setNewQuestionText] = useState("");

  // Delete Confirmation Modal
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);

  const allReviews: ReviewItem[] = useMemo(
    () => (Array.isArray(reviewsData?.reviews) ? reviewsData.reviews : []),
    [reviewsData?.reviews],
  );
  const averageRating = reviewsData?.averageRating || 0;
  const totalReviews = reviewsData?.totalReviews || 0;
  const ratingDistribution = reviewsData?.ratingDistribution || {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  const isReviewOpen = Boolean(reviewsData?.isReviewOpen);
  const reviewQuestions: string[] = useMemo(
    () =>
      Array.isArray(reviewsData?.reviewQuestions)
        ? reviewsData.reviewQuestions
        : [],
    [reviewsData?.reviewQuestions],
  );
  const hasSubmitted = Boolean(reviewsData?.hasSubmitted);
  const myReview = reviewsData?.myReview || null;

  const otherReviews = useMemo(() => {
    if (!myReview) return allReviews;
    return allReviews.filter((r) => r.id !== myReview.id);
  }, [allReviews, myReview]);

  const handleRefresh = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You are offline",
        text2: "Reconnect to refresh course evaluations.",
      });
      return;
    }
    void refetch();
  }, [isOffline, refetch]);

  // Teacher settings handlers
  const handleOpenSettingsModal = useCallback(() => {
    setSettingsOpen(isReviewOpen);
    setCustomQuestions([...reviewQuestions]);
    setNewQuestionText("");
    setIsSettingsModalVisible(true);
  }, [isReviewOpen, reviewQuestions]);

  const handleCloseSettingsModal = useCallback(() => {
    if (!isSettingsPending) {
      setIsSettingsModalVisible(false);
    }
  }, [isSettingsPending]);

  const handleSaveSettings = useCallback(() => {
    if (isSettingsPending || inFlightRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect before updating evaluation settings.",
      });
      return;
    }

    const sanitizedQuestions = sanitizeCustomQuestionsDraft(
      customQuestions,
      newQuestionText,
    );

    inFlightRef.current = true;
    settingsMutate(
      {
        isReviewOpen: settingsOpen,
        reviewQuestions: sanitizedQuestions,
      },
      {
        onSuccess: () => {
          setNewQuestionText("");
          setIsSettingsModalVisible(false);
          schedulePostModalToast("Review Settings Updated");
        },
        onError: (err: unknown) => {
          Toast.show({
            type: "error",
            text1: "Failed to update settings",
            text2: extractApiErrorMessage(err, "Could not update evaluation settings."),
          });
        },
        onSettled: () => {
          inFlightRef.current = false;
        },
      },
    );
  }, [
    isSettingsPending,
    settingsMutate,
    isOffline,
    settingsOpen,
    customQuestions,
    newQuestionText,
    schedulePostModalToast,
  ]);

  const handleAddQuestion = useCallback(() => {
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    if (customQuestions.length >= MAX_REVIEW_QUESTIONS) {
      Toast.show({
        type: "error",
        text1: `Maximum ${MAX_REVIEW_QUESTIONS} questions`,
        text2: `You can configure up to ${MAX_REVIEW_QUESTIONS} evaluation questions.`,
      });
      return;
    }
    setCustomQuestions((prev) => sanitizeCustomQuestionsDraft(prev, trimmed));
    setNewQuestionText("");
  }, [newQuestionText, customQuestions.length]);

  const handleRemoveQuestion = useCallback((idx: number) => {
    setCustomQuestions((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  // Student review submission & edit handlers
  const handleOpenCreateModal = useCallback(() => {
    if (hasSubmitted || myReview) {
      Toast.show({
        type: "info",
        text1: "Review already submitted",
        text2: "You can only submit one review per course. You can edit your existing review.",
      });
      return;
    }
    setIsEditMode(false);
    setRating(5);
    setComment("");
    setAnswers({});
    setIsSubmitModalVisible(true);
  }, [hasSubmitted, myReview]);

  const handleOpenEditModal = useCallback(() => {
    if (!myReview) return;
    setIsEditMode(true);
    setRating(myReview.rating || 5);
    setComment(myReview.comment || "");
    setAnswers(
      myReview.answers && typeof myReview.answers === "object"
        ? { ...myReview.answers }
        : {},
    );
    setIsSubmitModalVisible(true);
  }, [myReview]);

  const handleCloseSubmitModal = useCallback(() => {
    if (!isSubmitPending && !isEditPending) {
      setIsSubmitModalVisible(false);
    }
  }, [isSubmitPending, isEditPending]);

  const handleSubmitOrEditReview = useCallback(() => {
    if (isSubmitPending || isEditPending || inFlightRef.current) {
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect to submit or update your evaluation.",
      });
      return;
    }

    const built = buildReviewSubmissionPayload({
      rating,
      comment,
      answers,
      isEditMode,
    });
    if (!built.ok) {
      Toast.show({ type: "error", text1: built.message });
      return;
    }

    if (isEditMode) {
      inFlightRef.current = true;
      editReviewMutate(
        {
          rating: built.payload.rating,
          comment: built.payload.comment,
          answers: built.payload.answers,
        },
        {
          onSuccess: () => {
            setIsSubmitModalVisible(false);
            schedulePostModalToast(
              "Review Updated",
              "Your evaluation has been updated successfully.",
            );
          },
          onError: (err: unknown) => {
            Toast.show({
              type: "error",
              text1: "Update Failed",
              text2: extractApiErrorMessage(err, "Failed to update evaluation."),
            });
          },
          onSettled: () => {
            inFlightRef.current = false;
          },
        },
      );
      return;
    }

    if (hasSubmitted || myReview) {
      Toast.show({
        type: "error",
        text1: "Already Submitted",
        text2: "You can only submit one evaluation per course. You can edit your existing evaluation.",
      });
      setIsSubmitModalVisible(false);
      return;
    }

    inFlightRef.current = true;
    submitReviewMutate(
      {
        rating: built.payload.rating,
        comment: built.payload.comment,
        isAnonymous: true,
        answers: built.payload.answers,
      },
      {
        onSuccess: () => {
          setIsSubmitModalVisible(false);
          schedulePostModalToast(
            "Review Submitted Anonymously",
            "Thank you for your academic evaluation!",
          );
        },
        onError: (err: unknown) => {
          Toast.show({
            type: "error",
            text1: "Submission Failed",
            text2: extractApiErrorMessage(err, "Failed to submit evaluation."),
          });
        },
        onSettled: () => {
          inFlightRef.current = false;
        },
      },
    );
  }, [
    isOffline,
    rating,
    comment,
    answers,
    isEditMode,
    isEditPending,
    isSubmitPending,
    editReviewMutate,
    submitReviewMutate,
    hasSubmitted,
    myReview,
    schedulePostModalToast,
  ]);

  const handleDeleteReview = useCallback(() => {
    if (isDeletePending || inFlightRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect before deleting your review.",
      });
      return;
    }

    inFlightRef.current = true;
    deleteReviewMutate(undefined, {
      onSuccess: () => {
        setIsDeleteModalVisible(false);
        schedulePostModalToast(
          "Review Deleted",
          "Your evaluation has been removed.",
        );
      },
      onError: (err: unknown) => {
        Toast.show({
          type: "error",
          text1: "Deletion Failed",
          text2: extractApiErrorMessage(err, "Failed to delete evaluation."),
        });
      },
      onSettled: () => {
        inFlightRef.current = false;
      },
    });
  }, [deleteReviewMutate, isDeletePending, isOffline, schedulePostModalToast]);

  const isFormSubmitting = isSubmitPending || isEditPending;

  return {
    allReviews,
    otherReviews,
    averageRating,
    totalReviews,
    ratingDistribution,
    isReviewOpen,
    reviewQuestions,
    hasSubmitted,
    myReview,
    isLoading,
    isError,
    error,
    isOffline,
    isRefetching,
    handleRefresh,

    // Student Modal State & Handlers
    isSubmitModalVisible,
    isEditMode,
    rating,
    setRating,
    comment,
    setComment,
    answers,
    setAnswers,
    isFormSubmitting,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCloseSubmitModal,
    handleSubmitOrEditReview,

    // Teacher Settings State & Handlers
    isSettingsModalVisible,
    settingsOpen,
    setSettingsOpen,
    customQuestions,
    newQuestionText,
    setNewQuestionText,
    isSavingSettings: isSettingsPending,
    handleOpenSettingsModal,
    handleCloseSettingsModal,
    handleSaveSettings,
    handleAddQuestion,
    handleRemoveQuestion,

    // Delete Modal State & Handlers
    isDeleteModalVisible,
    setIsDeleteModalVisible,
    isDeletingReview: isDeletePending,
    handleDeleteReview,
  };
}
