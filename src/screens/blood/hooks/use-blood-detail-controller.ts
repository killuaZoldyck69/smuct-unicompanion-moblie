import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Linking, Share } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  extractBloodErrorMessage,
  isUgcTermsRequiredError,
  isValidBloodUuid,
} from "@/features/blood/blood-logic";
import {
  useBloodPostById,
  useDeleteBloodPost,
  useReportBloodPost,
  useResolveBloodPost,
  useRespondBloodPost,
} from "@/features/blood/useBlood";
import { useAcceptUgcTerms } from "@/features/ugc/useUgcModeration";
import type { BloodAuthor, BloodResponseItem } from "@/features/blood/types";
import type { UgcReportReason } from "@/services/ugc-service";
import { BLOOD_THEME } from "../constants";
import { formatBloodGroupSymbol, parseHospitalLocation } from "../utils";

export interface DetailConfirmState {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  confirmColor?: string;
  onConfirm: () => void;
}

function firstParam(val?: string | string[]): string {
  if (Array.isArray(val)) return (val[0] || "").trim();
  return typeof val === "string" ? val.trim() : "";
}

export function useBloodDetailController() {
  const rawParams = useLocalSearchParams<{
    id?: string | string[];
    from?: string | string[];
  }>();
  const postId = firstParam(rawParams.id);
  const fromParam = firstParam(rawParams.from);
  const isValidId = isValidBloodUuid(postId);

  const router = useRouter();
  const {
    user: currentUser,
    isPending: isAuthPending,
    isAuthenticated,
  } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const [selectedProfile, setSelectedProfile] = useState<BloodAuthor | null>(
    null,
  );
  const [confirmModal, setConfirmModal] = useState<DetailConfirmState>({
    visible: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    onConfirm: () => {},
  });
  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [profileMissing, setProfileMissing] = useState({
    missingPhone: false,
    missingBloodGroup: false,
  });
  const [isGuidelinesVisible, setIsGuidelinesVisible] = useState(false);
  const [pendingRetryVolunteer, setPendingRetryVolunteer] = useState(false);
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);

  const mutatingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const {
    data: post,
    isLoading,
    isError,
    error,
    refetch,
  } = useBloodPostById(isAuthenticated && isValidId ? postId : undefined);

  const { mutateAsync: respondAsync, isPending: isResponding } =
    useRespondBloodPost(postId);
  const { mutateAsync: resolveAsync, isPending: isResolving } =
    useResolveBloodPost();
  const { mutateAsync: deleteAsync, isPending: isDeleting } =
    useDeleteBloodPost();
  const { mutateAsync: reportAsync, isPending: isSubmittingReport } =
    useReportBloodPost();
  const { mutateAsync: acceptUgcAsync, isPending: isAcceptingGuidelines } =
    useAcceptUgcTerms(currentUser?.id);

  const isAdmin = currentUser?.role === "ADMIN";
  const isPostAuthor = Boolean(post && currentUser?.id === post.authorId);
  const canManage = isPostAuthor || isAdmin;
  const canReport = Boolean(
    post && !isAdmin && !isPostAuthor && !post.isHiddenByModeration,
  );

  const hasVolunteered = Boolean(
    post?.responses?.some(
      (r: BloodResponseItem) => r.responder?.id === currentUser?.id,
    ),
  );

  const parsedHospital = useMemo(
    () =>
      post
        ? parseHospitalLocation(
            post.location,
            post.latitude,
            post.longitude,
            post.hospitalName,
            post.hospitalAddress,
          )
        : null,
    [post],
  );

  const statusCode = (error as { response?: { status?: number } } | null)
    ?.response?.status;
  const isNotFoundError = !isValidId || statusCode === 404;
  const hasCachedError = Boolean(isError && post);
  const errorMessage = !isValidId
    ? "Invalid blood request link."
    : statusCode === 404
      ? "This blood request is no longer available or has been hidden."
      : extractBloodErrorMessage(
          error,
          "Could not load blood request details.",
        );

  const handleGoBack = useCallback(() => {
    if (fromParam === "admin" && isAdmin) {
      router.replace("/(tabs)/admin_blood" as never);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/blood" as never);
  }, [fromParam, isAdmin, router]);

  const handleCompleteProfile = useCallback(() => {
    setIsProfileModalVisible(false);
    router.push("/(tabs)/profile" as never);
  }, [router]);

  const requireOnline = useCallback(
    (actionLabel: string): boolean => {
      if (!isOffline) return true;
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: `Reconnect to the internet before ${actionLabel}.`,
      });
      return false;
    },
    [isOffline],
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    const onBackPress = () => {
      if (isReportModalVisible) {
        if (!isSubmittingReport) setIsReportModalVisible(false);
        return true;
      }
      if (isGuidelinesVisible) {
        if (!isAcceptingGuidelines) {
          setIsGuidelinesVisible(false);
          setPendingRetryVolunteer(false);
        }
        return true;
      }
      if (isProfileModalVisible) {
        setIsProfileModalVisible(false);
        return true;
      }
      if (selectedProfile) {
        setSelectedProfile(null);
        return true;
      }
      if (confirmModal.visible) {
        if (!mutatingRef.current && !isResolving && !isDeleting) {
          setConfirmModal((prev) => ({ ...prev, visible: false }));
        }
        return true;
      }
      if (mutatingRef.current || isResponding || isResolving || isDeleting) {
        return true;
      }
      handleGoBack();
      return true;
    };
    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [
    confirmModal.visible,
    handleGoBack,
    isAcceptingGuidelines,
    isAuthenticated,
    isDeleting,
    isGuidelinesVisible,
    isProfileModalVisible,
    isReportModalVisible,
    isResolving,
    isResponding,
    isSubmittingReport,
    selectedProfile,
  ]);

  const submitVolunteer = useCallback(
    async (fromGuidelinesRetry = false) => {
      if (!isValidId) return;
      if (!requireOnline("volunteering to donate") || mutatingRef.current) {
        return;
      }

      mutatingRef.current = true;
      try {
        await respondAsync({ message: "I am available to donate blood." });
        if (!isMountedRef.current) return;
        setPendingRetryVolunteer(false);
        Toast.show({
          type: "success",
          text1: "Volunteer Recorded",
          text2: "Thank you! The requester can now contact you.",
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        if (isUgcTermsRequiredError(err) && !fromGuidelinesRetry) {
          setPendingRetryVolunteer(true);
          setIsGuidelinesVisible(true);
          return;
        }
        const msg = extractBloodErrorMessage(
          err,
          "Could not record volunteer response.",
        );
        if (
          msg.toLowerCase().includes("profile incomplete") ||
          msg.toLowerCase().includes("phone number and blood group")
        ) {
          setProfileMissing({
            missingPhone: !currentUser?.phoneNumber?.trim(),
            missingBloodGroup: !currentUser?.bloodGroup,
          });
          setIsProfileModalVisible(true);
        }
        Toast.show({
          type: "error",
          text1: "Failed to Volunteer",
          text2: msg,
        });
      } finally {
        mutatingRef.current = false;
      }
    },
    [currentUser, isValidId, requireOnline, respondAsync],
  );

  const handleVolunteer = useCallback(() => {
    const hasPhone = Boolean(currentUser?.phoneNumber?.trim());
    const hasBlood = Boolean(currentUser?.bloodGroup);
    if (!hasPhone || !hasBlood) {
      setProfileMissing({
        missingPhone: !hasPhone,
        missingBloodGroup: !hasBlood,
      });
      setIsProfileModalVisible(true);
      return;
    }
    setConfirmModal({
      visible: true,
      title: "Volunteer to Donate",
      message:
        "Are you sure you want to volunteer? The requester will be able to see your contact details.",
      confirmText: "Yes, Volunteer",
      confirmColor: BLOOD_THEME.emerald,
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, visible: false }));
        void submitVolunteer(false);
      },
    });
  }, [currentUser, submitVolunteer]);

  const handleAcceptGuidelines = useCallback(async () => {
    if (!requireOnline("accepting Community Guidelines") || mutatingRef.current) {
      return;
    }
    mutatingRef.current = true;
    try {
      await acceptUgcAsync();
      if (!isMountedRef.current) return;
      setIsGuidelinesVisible(false);
      const shouldRetry = pendingRetryVolunteer;
      setPendingRetryVolunteer(false);
      mutatingRef.current = false;
      if (shouldRetry) {
        await submitVolunteer(true);
      }
    } catch (err: unknown) {
      mutatingRef.current = false;
      if (!isMountedRef.current) return;
      Toast.show({
        type: "error",
        text1: "Could Not Save Acceptance",
        text2: extractBloodErrorMessage(
          err,
          "Please try accepting the guidelines again.",
        ),
      });
    }
  }, [acceptUgcAsync, pendingRetryVolunteer, requireOnline, submitVolunteer]);

  const handleCloseGuidelines = useCallback(() => {
    setIsGuidelinesVisible(false);
    setPendingRetryVolunteer(false);
  }, []);

  const handleResolvePress = useCallback(() => {
    if (!isValidId) return;
    setConfirmModal({
      visible: true,
      title: "Mark as Fulfilled",
      message:
        "Are you sure this blood request has been fulfilled? It will be marked as resolved for the campus community.",
      confirmText: "Mark Fulfilled",
      confirmColor: BLOOD_THEME.emerald,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, visible: false }));
        if (!requireOnline("marking a request fulfilled") || mutatingRef.current) {
          return;
        }
        mutatingRef.current = true;
        try {
          await resolveAsync(postId);
          if (!isMountedRef.current) return;
          Toast.show({
            type: "success",
            text1: "Marked as Fulfilled",
            text2: "The request has been updated as resolved.",
          });
        } catch (err: unknown) {
          if (!isMountedRef.current) return;
          Toast.show({
            type: "error",
            text1: "Failed to Update",
            text2: extractBloodErrorMessage(
              err,
              "Could not mark request as fulfilled.",
            ),
          });
        } finally {
          mutatingRef.current = false;
        }
      },
    });
  }, [isValidId, postId, requireOnline, resolveAsync]);

  const handleDeletePress = useCallback(() => {
    if (!isValidId) return;
    setConfirmModal({
      visible: true,
      title: "Delete Request",
      message:
        "Are you sure you want to delete this emergency request? This action cannot be undone.",
      confirmText: "Delete",
      confirmColor: BLOOD_THEME.crimson,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, visible: false }));
        if (!requireOnline("deleting a blood request") || mutatingRef.current) {
          return;
        }
        mutatingRef.current = true;
        try {
          await deleteAsync(postId);
          if (!isMountedRef.current) return;
          Toast.show({
            type: "info",
            text1: "Request Deleted",
            text2: "Blood request has been permanently deleted.",
          });
          handleGoBack();
        } catch (err: unknown) {
          if (!isMountedRef.current) return;
          Toast.show({
            type: "error",
            text1: "Failed to Delete",
            text2: extractBloodErrorMessage(err, "Could not delete request."),
          });
        } finally {
          mutatingRef.current = false;
        }
      },
    });
  }, [deleteAsync, handleGoBack, isValidId, postId, requireOnline]);

  const handleSubmitReport = useCallback(
    async (payload: { reason: UgcReportReason; details?: string }) => {
      if (!isValidId) return;
      if (!requireOnline("submitting a report") || mutatingRef.current) return;

      mutatingRef.current = true;
      try {
        await reportAsync({ postId, input: payload });
        if (!isMountedRef.current) return;
        setIsReportModalVisible(false);
        Toast.show({
          type: "info",
          text1: "Report Submitted",
          text2:
            "This blood request has been hidden from your feed for moderator review.",
          visibilityTime: 4000,
        });
        handleGoBack();
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        const errStatus = (err as { response?: { status?: number } })?.response
          ?.status;
        if (errStatus === 409) {
          setIsReportModalVisible(false);
          Toast.show({
            type: "info",
            text1: "Already Reported",
            text2: "You have already reported this blood request.",
          });
          handleGoBack();
          return;
        }
        Toast.show({
          type: "error",
          text1: "Could Not Submit Report",
          text2: extractBloodErrorMessage(
            err,
            "Failed to submit report. Please try again.",
          ),
        });
      } finally {
        mutatingRef.current = false;
      }
    },
    [handleGoBack, isValidId, postId, reportAsync, requireOnline],
  );

  const handleCall = useCallback((phoneNumber?: string) => {
    if (!phoneNumber) return;
    const sanitized = phoneNumber.replace(/[^\d+]/g, "");
    if (!sanitized) return;
    Linking.openURL(`tel:${sanitized}`).catch(() => {
      Toast.show({
        type: "error",
        text1: "Cannot Make Call",
        text2: "Your device does not support direct phone calls.",
      });
    });
  }, []);

  const handleCopyPhone = useCallback(async (phone?: string) => {
    if (!phone) return;
    try {
      await Clipboard.setStringAsync(phone);
      Toast.show({
        type: "success",
        text1: "Copied Phone Number",
        text2: phone,
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Copy Failed",
        text2: "Could not copy phone number to clipboard.",
      });
    }
  }, []);

  const handleShare = useCallback(async () => {
    if (!post) return;
    try {
      const symbol = formatBloodGroupSymbol(post.bloodGroup);
      const bags = post.bagsNeeded || 1;
      const includeContact =
        Boolean(post.contactPhone) &&
        !post.isFulfilled &&
        !post.isHiddenByModeration;
      const contactLine = includeContact
        ? `\nEmergency Contact: ${post.contactPhone}`
        : "";
      const msg = `BLOOD NEEDED: ${symbol} (${bags} ${bags === 1 ? "Bag" : "Bags"})\n\nPatient: ${
        post.patientName
      }\nCondition: ${post.patientCondition || "Emergency"}\nHospital: ${
        post.location
      }${contactLine}\n\nPlease help or share via SMUCT UniCompanion.`;
      await Share.share({ message: msg });
    } catch {
      // Share cancelled or unavailable
    }
  }, [post]);

  const handleRetryFeed = useCallback(() => {
    if (!isValidId) return;
    void refetch();
  }, [isValidId, refetch]);

  return {
    currentUser,
    isAuthPending,
    isAuthenticated,
    isOffline,
    postId,
    isValidId,
    post,
    parsedHospital,
    isLoading,
    isError,
    isNotFoundError,
    hasCachedError,
    errorMessage,
    isAdmin,
    isPostAuthor,
    canManage,
    canReport,
    hasVolunteered,
    selectedProfile,
    setSelectedProfile,
    confirmModal,
    setConfirmModal,
    isProfileModalVisible,
    setIsProfileModalVisible,
    profileMissing,
    isGuidelinesVisible,
    isReportModalVisible,
    setIsReportModalVisible,
    isResponding,
    isResolving,
    isDeleting,
    isAcceptingGuidelines,
    isSubmittingReport,
    handleGoBack,
    handleCompleteProfile,
    handleVolunteer,
    handleAcceptGuidelines,
    handleCloseGuidelines,
    handleResolvePress,
    handleDeletePress,
    handleSubmitReport,
    handleCall,
    handleCopyPhone,
    handleShare,
    handleRetryFeed,
  };
}
