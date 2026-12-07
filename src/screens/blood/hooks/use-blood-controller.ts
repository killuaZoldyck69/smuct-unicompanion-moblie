import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler } from "react-native";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  BLOOD_LIMITS,
  buildCreateBloodPostPayload,
  deduplicateBloodPostsById,
  extractBloodErrorMessage,
  isUgcTermsRequiredError,
} from "@/features/blood/blood-logic";
import {
  useCreateBloodPost,
  useDeleteBloodPost,
  useInfiniteBloodFeed,
  useReportBloodPost,
  useResolveBloodPost,
} from "@/features/blood/useBlood";
import { useAcceptUgcTerms } from "@/features/ugc/useUgcModeration";
import type { BloodPostItem, GetBloodFeedParams } from "@/features/blood/types";
import type { UgcReportReason } from "@/services/ugc-service";
import {
  BLOOD_THEME,
  DEFAULT_BLOOD_FILTERS,
  type NewBloodPostForm,
} from "../constants";
import { formatBloodGroupSymbol, validateBloodPostInput } from "../utils";
import type { BloodFilterState } from "../components/blood-filter-modal";

const EMPTY_BLOOD_COUNTS = {
  total: 0,
  active: 0,
  urgent: 0,
  fulfilled: 0,
  myPosts: 0,
} as const;

const createEmptyPostForm = (contactPhone = ""): NewBloodPostForm => ({
  patientName: "",
  patientCondition: "",
  details: "",
  bloodGroup: "A_POSITIVE",
  bagsNeeded: 1,
  location: "",
  hospitalName: "",
  hospitalAddress: "",
  urgency: "High",
  contactPhone,
  floor: "",
  ward: "",
  bed: "",
  additionalLocationNotes: "",
  latitude: undefined,
  longitude: undefined,
});

export interface ConfirmModalState {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  confirmColor?: string;
  onConfirm: () => void;
}

export function useBloodController() {
  const router = useRouter();
  const { user: currentUser } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = currentUser?.role === "ADMIN";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<BloodFilterState>({
    ...DEFAULT_BLOOD_FILTERS,
  });
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);
  const [isComposeVisible, setIsComposeVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [newPost, setNewPost] = useState<NewBloodPostForm>(() =>
    createEmptyPostForm(currentUser?.phoneNumber || ""),
  );

  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
  const [profileMissing, setProfileMissing] = useState({
    missingPhone: false,
    missingBloodGroup: false,
  });

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState>({
    visible: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    onConfirm: () => {},
  });

  const [isGuidelinesVisible, setIsGuidelinesVisible] = useState(false);
  const [pendingRetryCreate, setPendingRetryCreate] = useState(false);
  const [reportTarget, setReportTarget] = useState<BloodPostItem | null>(null);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshingRef = useRef(false);
  const mutatingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setDebouncedSearch("");
      return;
    }
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, 300);

    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [searchInput]);

  useEffect(() => {
    if (currentUser?.phoneNumber) {
      setNewPost((prev) =>
        prev.contactPhone ? prev : { ...prev, contactPhone: currentUser.phoneNumber || "" },
      );
    }
  }, [currentUser?.phoneNumber]);

  const handleSubmitSearch = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setDebouncedSearch(searchInput.trim());
  }, [searchInput]);

  const handleClearSearch = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setSearchInput("");
    setDebouncedSearch("");
  }, []);

  const queryParams = useMemo<GetBloodFeedParams>(() => {
    return {
      limit: BLOOD_LIMITS.defaultLimit,
      search: debouncedSearch.trim() || undefined,
      bloodGroup: filters.bloodGroup !== "ALL" ? filters.bloodGroup : undefined,
      urgency: filters.urgency !== "ALL" ? filters.urgency : undefined,
      isFulfilled:
        filters.status === "ACTIVE"
          ? false
          : filters.status === "FULFILLED"
            ? true
            : undefined,
      myPosts: filters.myPostsOnly ? true : undefined,
    };
  }, [debouncedSearch, filters]);

  const {
    data,
    isLoading,
    isError,
    isPlaceholderData,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteBloodFeed(queryParams, {
    enabled: Boolean(currentUser?.id),
  });

  const { mutateAsync: createPostAsync, isPending: isCreatingPost } =
    useCreateBloodPost();
  const { mutateAsync: resolvePostAsync } = useResolveBloodPost();
  const { mutateAsync: deletePostAsync } = useDeleteBloodPost();
  const { mutateAsync: reportPostAsync, isPending: isSubmittingReport } =
    useReportBloodPost();
  const { mutateAsync: acceptUgcAsync, isPending: isAcceptingGuidelines } =
    useAcceptUgcTerms(currentUser?.id);

  const posts = useMemo(
    () => deduplicateBloodPostsById(data?.pages),
    [data?.pages],
  );

  const firstUrgentPost = useMemo(
    () => posts.find((p) => p.urgency === "High" && !p.isFulfilled),
    [posts],
  );

  const counts = data?.pages[0]?.meta?.counts ?? EMPTY_BLOOD_COUNTS;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.urgency !== DEFAULT_BLOOD_FILTERS.urgency) count++;
    if (filters.status !== DEFAULT_BLOOD_FILTERS.status) count++;
    if (filters.bloodGroup !== DEFAULT_BLOOD_FILTERS.bloodGroup) count++;
    if (filters.myPostsOnly) count++;
    return count;
  }, [filters]);

  const hasActiveFilters = activeFilterCount > 0 || debouncedSearch.length > 0;
  const isSearchPending = searchInput.trim() !== debouncedSearch;
  const hasCachedError = Boolean(isError && posts.length > 0);
  const errorMessage = extractBloodErrorMessage(
    error,
    "Unable to load blood requests.",
  );

  const onRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to the internet to refresh blood requests.",
      });
      return;
    }
    refreshingRef.current = true;
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [isOffline, refetch]);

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

  const verifyProfileAndCompose = useCallback(() => {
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
    setIsComposeVisible(true);
  }, [currentUser]);

  const handleCompleteProfile = useCallback(() => {
    setIsProfileModalVisible(false);
    router.push("/(tabs)/profile" as never);
  }, [router]);

  const handleResolveRequest = useCallback(
    (item: BloodPostItem) => {
      const symbol = formatBloodGroupSymbol(item.bloodGroup);
      setConfirmModal({
        visible: true,
        title: "Mark Request as Fulfilled",
        message: `Are you sure you want to mark the blood request for patient "${item.patientName}" (${symbol}) as fulfilled? It will be updated as resolved for the entire campus community.`,
        confirmText: "Mark Fulfilled",
        confirmColor: BLOOD_THEME.emerald,
        onConfirm: async () => {
          setConfirmModal((prev) => ({ ...prev, visible: false }));
          if (!requireOnline("marking a request as fulfilled") || mutatingRef.current) {
            return;
          }
          mutatingRef.current = true;
          try {
            await resolvePostAsync(item.id);
            if (!isMountedRef.current) return;
            Toast.show({
              type: "success",
              text1: "Request Fulfilled",
              text2: `Blood request for ${item.patientName} marked as fulfilled.`,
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
    },
    [requireOnline, resolvePostAsync],
  );

  const handleDeleteRequest = useCallback(
    (item: BloodPostItem) => {
      const symbol = formatBloodGroupSymbol(item.bloodGroup);
      setConfirmModal({
        visible: true,
        title: "Delete Blood Request",
        message: `Are you sure you want to permanently delete the emergency blood request for patient "${item.patientName}" (${symbol})? This action cannot be undone.`,
        confirmText: "Delete Request",
        confirmColor: BLOOD_THEME.crimson,
        onConfirm: async () => {
          setConfirmModal((prev) => ({ ...prev, visible: false }));
          if (!requireOnline("deleting a blood request") || mutatingRef.current) {
            return;
          }
          mutatingRef.current = true;
          try {
            await deletePostAsync(item.id);
            if (!isMountedRef.current) return;
            Toast.show({
              type: "info",
              text1: "Request Deleted",
              text2: "The blood request was removed successfully.",
            });
          } catch (err: unknown) {
            if (!isMountedRef.current) return;
            Toast.show({
              type: "error",
              text1: "Failed to Delete",
              text2: extractBloodErrorMessage(
                err,
                "Could not delete blood request.",
              ),
            });
          } finally {
            mutatingRef.current = false;
          }
        },
      });
    },
    [deletePostAsync, requireOnline],
  );

  const submitCreatePost = useCallback(
    async (fromGuidelinesRetry = false) => {
      if (!requireOnline("publishing a blood request") || mutatingRef.current) {
        if (fromGuidelinesRetry) {
          setIsComposeVisible(true);
        }
        return;
      }

      const hasPhone = Boolean(currentUser?.phoneNumber?.trim());
      const hasBlood = Boolean(currentUser?.bloodGroup);
      if (!hasPhone || !hasBlood) {
        setIsComposeVisible(false);
        setProfileMissing({
          missingPhone: !hasPhone,
          missingBloodGroup: !hasBlood,
        });
        setIsProfileModalVisible(true);
        return;
      }

      const { isValid, error: validationError } = validateBloodPostInput(newPost);
      if (!isValid) {
        if (fromGuidelinesRetry) {
          setIsComposeVisible(true);
        }
        Toast.show({
          type: "error",
          text1: "Missing Required Information",
          text2: validationError || "Please complete all required fields.",
          visibilityTime: 4000,
        });
        return;
      }

      mutatingRef.current = true;
      try {
        const payload = buildCreateBloodPostPayload(newPost);
        await createPostAsync(payload);
        if (!isMountedRef.current) return;

        setPendingRetryCreate(false);
        setIsComposeVisible(false);
        setNewPost(createEmptyPostForm(currentUser?.phoneNumber || ""));

        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => {
          if (!isMountedRef.current) return;
          Toast.show({
            type: "success",
            text1: "Blood Request Published!",
            text2: "Your request is now live for matching donors across campus.",
            visibilityTime: 4500,
          });
        }, 300);
      } catch (err: unknown) {
        if (!isMountedRef.current) return;

        if (isUgcTermsRequiredError(err)) {
          setPendingRetryCreate(true);
          setIsComposeVisible(false);
          setIsGuidelinesVisible(true);
          return;
        }

        const errMsg = extractBloodErrorMessage(
          err,
          "Failed to publish blood request. Please check your connection and try again.",
        );
        if (
          errMsg.toLowerCase().includes("profile incomplete") ||
          errMsg.toLowerCase().includes("phone number and blood group")
        ) {
          setIsComposeVisible(false);
          setProfileMissing({
            missingPhone: !currentUser?.phoneNumber?.trim(),
            missingBloodGroup: !currentUser?.bloodGroup,
          });
          setIsProfileModalVisible(true);
        } else if (fromGuidelinesRetry) {
          setIsComposeVisible(true);
        }
        Toast.show({
          type: "error",
          text1: "Could Not Publish Request",
          text2: errMsg,
          visibilityTime: 5000,
        });
      } finally {
        mutatingRef.current = false;
      }
    },
    [createPostAsync, currentUser, newPost, requireOnline],
  );

  const handlePost = useCallback(() => {
    void submitCreatePost(false);
  }, [submitCreatePost]);

  const handleAcceptGuidelines = useCallback(async () => {
    if (!requireOnline("accepting Community Guidelines") || mutatingRef.current) {
      return;
    }
    mutatingRef.current = true;
    try {
      await acceptUgcAsync();
      if (!isMountedRef.current) return;
      setIsGuidelinesVisible(false);
      const shouldRetry = pendingRetryCreate;
      setPendingRetryCreate(false);
      mutatingRef.current = false;
      if (shouldRetry) {
        await submitCreatePost(true);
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
  }, [acceptUgcAsync, pendingRetryCreate, requireOnline, submitCreatePost]);

  const handleCloseGuidelines = useCallback(() => {
    setIsGuidelinesVisible(false);
    if (pendingRetryCreate) {
      setPendingRetryCreate(false);
      setIsComposeVisible(true);
    }
  }, [pendingRetryCreate]);

  const handleSubmitReport = useCallback(
    async (payload: { reason: UgcReportReason; details?: string }) => {
      if (!reportTarget) return;
      if (!requireOnline("submitting a report") || mutatingRef.current) return;

      mutatingRef.current = true;
      try {
        await reportPostAsync({
          postId: reportTarget.id,
          input: payload,
        });
        if (!isMountedRef.current) return;
        setReportTarget(null);
        Toast.show({
          type: "info",
          text1: "Report Submitted",
          text2:
            "This blood request has been hidden from your feed for moderator review.",
          visibilityTime: 4000,
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        const statusCode = (err as { response?: { status?: number } })?.response
          ?.status;
        if (statusCode === 409) {
          setReportTarget(null);
          Toast.show({
            type: "info",
            text1: "Already Reported",
            text2: "You have already reported this blood request.",
            visibilityTime: 3500,
          });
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
    [reportPostAsync, reportTarget, requireOnline],
  );

  useEffect(() => {
    if (!isComposeVisible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setIsComposeVisible(false);
      return true;
    });
    return () => sub.remove();
  }, [isComposeVisible]);

  const handleApplyFilters = useCallback((nextFilters: BloodFilterState) => {
    setFilters(nextFilters);
    setIsFilterModalVisible(false);
  }, []);

  const handleOpenFilterModal = useCallback(() => {
    setIsFilterModalVisible(true);
  }, []);

  const handleCloseFilterModal = useCallback(() => {
    setIsFilterModalVisible(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setFilters({ ...DEFAULT_BLOOD_FILTERS });
    setSearchInput("");
    setDebouncedSearch("");
    setIsFilterModalVisible(false);
  }, []);

  const handleHeroStatPress = useCallback(
    (type: "ALL" | "ACTIVE" | "FULFILLED" | "URGENT") => {
      if (type === "ALL") {
        setFilters((prev) => ({
          ...prev,
          status: "ALL",
          urgency: "ALL",
        }));
      } else if (type === "ACTIVE") {
        setFilters((prev) => ({
          ...prev,
          urgency: "ALL",
          status:
            prev.status === "ACTIVE" && prev.urgency === "ALL"
              ? "ALL"
              : "ACTIVE",
        }));
      } else if (type === "FULFILLED") {
        setFilters((prev) => ({
          ...prev,
          urgency: "ALL",
          status: prev.status === "FULFILLED" ? "ALL" : "FULFILLED",
        }));
      } else if (type === "URGENT") {
        setFilters((prev) => ({
          ...prev,
          urgency: prev.urgency === "High" ? "ALL" : "High",
          status: "ACTIVE",
        }));
      }
    },
    [],
  );

  const handleRetryFeed = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleRetryNextPage = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const handleEndReached = useCallback(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      !isOffline &&
      !isPlaceholderData
    ) {
      void fetchNextPage();
    }
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    isOffline,
    isPlaceholderData,
  ]);

  return {
    currentUser,
    isAdmin,
    isOffline,
    searchInput,
    setSearchInput,
    debouncedSearch,
    isSearchPending,
    handleSubmitSearch,
    handleClearSearch,
    filters,
    setFilters,
    isFilterModalVisible,
    handleOpenFilterModal,
    handleCloseFilterModal,
    isComposeVisible,
    setIsComposeVisible,
    isRefreshing,
    newPost,
    setNewPost,
    isProfileModalVisible,
    setIsProfileModalVisible,
    profileMissing,
    confirmModal,
    setConfirmModal,
    isGuidelinesVisible,
    reportTarget,
    setReportTarget,
    posts,
    firstUrgentPost,
    counts,
    activeFilterCount,
    hasActiveFilters,
    isLoading,
    isError,
    isPlaceholderData,
    hasCachedError,
    errorMessage,
    handleRetryFeed,
    handleRetryNextPage,
    handleEndReached,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isFetchNextPageError,
    isCreatingPost,
    isAcceptingGuidelines,
    isSubmittingReport,
    onRefresh,
    verifyProfileAndCompose,
    handleCompleteProfile,
    handleResolveRequest,
    handleDeleteRequest,
    handlePost,
    handleAcceptGuidelines,
    handleCloseGuidelines,
    handleSubmitReport,
    handleApplyFilters,
    handleResetFilters,
    handleHeroStatPress,
  };
}
