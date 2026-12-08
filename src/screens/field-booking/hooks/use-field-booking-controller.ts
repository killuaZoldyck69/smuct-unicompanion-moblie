import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, AppState } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";
import {
  FIELD_LIMITS,
  canMemberDeleteBooking,
  deduplicateFieldBookingsById,
  extractFieldBookingErrorMessage,
  formatDhakaDateKey,
  getScheduleDateBounds,
  isValidCalendarYmd,
} from "@/features/field-booking/field-logic";
import {
  fieldKeys,
  useDeleteFieldBooking,
  useFieldBookingCounts,
  useFieldSchedule,
  useFieldSettings,
  useInfiniteMyFieldBookings,
  useUpdateFieldBookingStatus,
  useUpdateFieldSettings,
} from "@/features/field-booking/useFieldBooking";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { FieldBookingItem } from "@/services/field-service";
import type { TabType } from "../types";

interface PostCloseToastPayload {
  type: "success" | "info" | "error";
  text1: string;
  text2: string;
}

export function useFieldBookingController(initialTab?: TabType) {
  const queryClient = useQueryClient();
  const { role, user, isAuthenticated } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const isAdmin =
    isAuthenticated && (role === "ADMIN" || user?.role === "ADMIN");
  const isMember =
    !isAdmin &&
    isAuthenticated &&
    (user?.role === "STUDENT" ||
      user?.role === "TEACHER" ||
      role === "STUDENT" ||
      role === "TEACHER");

  const [todayDateKey, setTodayDateKey] = useState(() =>
    formatDhakaDateKey(new Date()),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        const nextKey = formatDhakaDateKey(new Date());
        setTodayDateKey((prev) => (prev === nextKey ? prev : nextKey));
      }
    });
    return () => subscription.remove();
  }, []);

  const scheduleBounds = useMemo(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(todayDateKey)) {
      const [y, m, d] = todayDateKey.split("-").map(Number);
      return getScheduleDateBounds(new Date(Date.UTC(y, m - 1, d, 6, 0, 0)));
    }
    return getScheduleDateBounds();
  }, [todayDateKey]);

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (initialTab) {
      if (isAdmin && initialTab === "MY_BOOKINGS") return "REQUESTS";
      if (!isAdmin && initialTab === "REQUESTS") return "MY_BOOKINGS";
      return initialTab;
    }
    return isAdmin ? "REQUESTS" : "MY_BOOKINGS";
  });

  const effectiveTab: TabType =
    isAdmin && activeTab === "MY_BOOKINGS"
      ? "REQUESTS"
      : !isAdmin && activeTab === "REQUESTS"
        ? "MY_BOOKINGS"
        : activeTab;

  useEffect(() => {
    if (isAdmin && activeTab === "MY_BOOKINGS") {
      setActiveTab("REQUESTS");
    } else if (!isAdmin && activeTab === "REQUESTS") {
      setActiveTab("MY_BOOKINGS");
    }
  }, [isAdmin, activeTab]);

  const [isComposeVisible, setIsComposeVisible] = useState(false);
  const [composeInitialDate, setComposeInitialDate] = useState<string | null>(
    null,
  );
  const [isManageGroundVisible, setIsManageGroundVisible] = useState(false);
  const [selectedReserverBooking, setSelectedReserverBooking] =
    useState<FieldBookingItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<FieldBookingItem | null>(
    null,
  );
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [updatingAction, setUpdatingAction] = useState<
    "APPROVE" | "REJECT" | null
  >(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const isMountedRef = useRef(true);
  const statusMutatingRef = useRef(false);
  const deleteMutatingRef = useRef(false);
  const settingsMutatingRef = useRef(false);
  const refreshingRef = useRef(false);
  const postCloseToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (postCloseToastTimerRef.current) {
        clearTimeout(postCloseToastTimerRef.current);
      }
    };
  }, []);

  const notifyAfterModalClose = useCallback(
    (payload: PostCloseToastPayload) => {
      if (postCloseToastTimerRef.current) {
        clearTimeout(postCloseToastTimerRef.current);
      }
      postCloseToastTimerRef.current = setTimeout(() => {
        postCloseToastTimerRef.current = null;
        Toast.hide();
        Toast.show({
          type: payload.type,
          text1: payload.text1,
          text2: payload.text2,
          visibilityTime: 3500,
        });
      }, 220);
    },
    [],
  );

  const {
    data: settings,
    isLoading: isLoadingSettings,
    isError: isErrorSettings,
    refetch: refetchSettings,
  } = useFieldSettings({ enabled: isAuthenticated });

  const {
    data: myBookingsData,
    isLoading: isLoadingBookings,
    isError: isErrorBookings,
    error: bookingsError,
    refetch: refetchBookings,
    fetchNextPage: fetchNextMyBookings,
    hasNextPage: hasNextMyBookings,
    isFetchingNextPage: isFetchingNextMyBookings,
    isFetchNextPageError: isFetchNextPageErrorMyBookings,
  } = useInfiniteMyFieldBookings(
    { limit: FIELD_LIMITS.pageSize },
    { enabled: isMember && effectiveTab === "MY_BOOKINGS" },
  );

  const myBookingsList = useMemo(() => {
    if (!myBookingsData?.pages) return [];
    return deduplicateFieldBookingsById(
      myBookingsData.pages.flatMap((page) => page.data),
    );
  }, [myBookingsData?.pages]);

  const {
    data: publicSchedule,
    isLoading: isLoadingSchedule,
    isError: isErrorSchedule,
    error: scheduleError,
    refetch: refetchSchedule,
  } = useFieldSchedule(
    {
      startDate: scheduleBounds.todayDateKey,
      endDate: scheduleBounds.maxDateKey,
      limit: FIELD_LIMITS.scheduleMaxLimit,
    },
    { enabled: isAuthenticated },
  );

  const { data: countsData, refetch: refetchCounts } = useFieldBookingCounts({
    enabled: isAdmin,
  });

  const { mutateAsync: deleteBookingAsync, isPending: isDeletingBooking } =
    useDeleteFieldBooking();
  const { mutateAsync: updateStatusAsync } = useUpdateFieldBookingStatus();
  const { mutateAsync: updateSettingsAsync, isPending: isUpdatingSettings } =
    useUpdateFieldSettings();

  const pendingRequestsCount = countsData?.pending ?? 0;

  const handleOpenDeleteModal = useCallback(
    (item: FieldBookingItem) => {
      if (deleteMutatingRef.current || !canMemberDeleteBooking(item, isAdmin)) {
        return;
      }
      setDeletingItem(item);
    },
    [isAdmin],
  );

  const handleCloseDeleteModal = useCallback(() => {
    if (!isDeletingBooking && !deleteMutatingRef.current) {
      setDeletingItem(null);
    }
  }, [isDeletingBooking]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingItem || isDeletingBooking || deleteMutatingRef.current) return;

    if (isOffline) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Reconnect to the internet before deleting this booking.",
      });
      return;
    }

    const target = deletingItem;
    deleteMutatingRef.current = true;
    try {
      await deleteBookingAsync(target.id);
      if (!isMountedRef.current) return;
      setDeletingItem(null);
      notifyAfterModalClose({
        type: "success",
        text1: "Booking Deleted",
        text2: `Reservation for "${target.purpose}" was removed.`,
      });
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: extractFieldBookingErrorMessage(
          err,
          "Failed to delete booking.",
        ),
      });
    } finally {
      deleteMutatingRef.current = false;
    }
  }, [
    deletingItem,
    isDeletingBooking,
    isOffline,
    deleteBookingAsync,
    notifyAfterModalClose,
  ]);

  const handleApprove = useCallback(
    async (item: FieldBookingItem) => {
      if (statusMutatingRef.current) return;
      if (isOffline) {
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Reconnect before approving booking requests.",
        });
        return;
      }

      statusMutatingRef.current = true;
      setUpdatingStatusId(item.id);
      setUpdatingAction("APPROVE");
      try {
        await updateStatusAsync({
          id: item.id,
          data: { status: "APPROVED" },
        });
        if (!isMountedRef.current) return;
        Toast.show({
          type: "success",
          text1: "Booking Approved",
          text2: `"${item.purpose}" is now approved and live on public schedule.`,
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        Alert.alert(
          "Approval Failed",
          extractFieldBookingErrorMessage(
            err,
            "Failed to approve booking request.",
          ),
        );
      } finally {
        statusMutatingRef.current = false;
        if (isMountedRef.current) {
          setUpdatingStatusId(null);
          setUpdatingAction(null);
        }
      }
    },
    [isOffline, updateStatusAsync],
  );

  const handleReject = useCallback(
    async (item: FieldBookingItem) => {
      if (statusMutatingRef.current) return;
      if (isOffline) {
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Reconnect before rejecting booking requests.",
        });
        return;
      }

      statusMutatingRef.current = true;
      setUpdatingStatusId(item.id);
      setUpdatingAction("REJECT");
      try {
        await updateStatusAsync({
          id: item.id,
          data: { status: "REJECTED" },
        });
        if (!isMountedRef.current) return;
        Toast.show({
          type: "info",
          text1: "Booking Rejected",
          text2: `"${item.purpose}" was rejected.`,
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        Alert.alert(
          "Rejection Failed",
          extractFieldBookingErrorMessage(
            err,
            "Failed to reject booking request.",
          ),
        );
      } finally {
        statusMutatingRef.current = false;
        if (isMountedRef.current) {
          setUpdatingStatusId(null);
          setUpdatingAction(null);
        }
      }
    },
    [isOffline, updateStatusAsync],
  );

  const handleSaveGroundSettings = useCallback(
    async (payload: {
      isBookingOpen: boolean;
      closedNotice?: string | null;
    }) => {
      if (settingsMutatingRef.current) return;
      if (isOffline) {
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Reconnect before updating campus ground availability.",
        });
        return;
      }

      settingsMutatingRef.current = true;
      try {
        await updateSettingsAsync({
          isBookingOpen: payload.isBookingOpen,
          closedNotice: payload.closedNotice,
        });
        if (!isMountedRef.current) return;
        setIsManageGroundVisible(false);
        notifyAfterModalClose({
          type: "success",
          text1: "Ground Settings Updated",
          text2: payload.isBookingOpen
            ? "Campus ground is OPEN for new reservations."
            : "Campus ground is CLOSED for reservations.",
        });
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "Settings Update Failed",
          text2: extractFieldBookingErrorMessage(
            err,
            "Failed to update ground status.",
          ),
        });
      } finally {
        settingsMutatingRef.current = false;
      }
    },
    [isOffline, updateSettingsAsync, notifyAfterModalClose],
  );

  const handleRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setIsManualRefreshing(true);
    try {
      const nextKey = formatDhakaDateKey(new Date());
      setTodayDateKey((prev) => (prev === nextKey ? prev : nextKey));

      const tasks: Array<Promise<unknown>> = [
        refetchSettings(),
        refetchSchedule(),
      ];
      if (isAdmin) {
        tasks.push(
          queryClient.invalidateQueries({
            queryKey: fieldKeys.adminBookings(),
          }),
          refetchCounts(),
        );
      } else if (isMember && effectiveTab === "MY_BOOKINGS") {
        tasks.push(refetchBookings());
      }
      await Promise.allSettled(tasks);
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setIsManualRefreshing(false);
      }
    }
  }, [
    refetchSettings,
    refetchSchedule,
    isAdmin,
    isMember,
    effectiveTab,
    queryClient,
    refetchCounts,
    refetchBookings,
  ]);

  const openComposeIfAllowed = useCallback(
    (initialDate?: string) => {
      if (isOffline) {
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Reconnect to submit a new field booking request.",
        });
        return;
      }

      if (isLoadingSettings || isErrorSettings || !settings) {
        void refetchSettings();
        Toast.hide();
        Toast.show({
          type: isErrorSettings ? "error" : "info",
          text1: isErrorSettings
            ? "Ground Status Unavailable"
            : "Checking Ground Status",
          text2: isErrorSettings
            ? "Retrying ground booking status. Please try again in a moment."
            : "Please wait while ground booking status loads.",
        });
        return;
      }

      if (!settings.isBookingOpen && !isAdmin) {
        Alert.alert(
          "Reservations Unavailable",
          settings.closedNotice?.trim() ||
            "Campus ground reservations are currently closed by university administration.",
        );
        return;
      }
      setComposeInitialDate(
        typeof initialDate === "string" && isValidCalendarYmd(initialDate)
          ? initialDate
          : null,
      );
      setIsComposeVisible(true);
    },
    [
      isOffline,
      isLoadingSettings,
      isErrorSettings,
      settings,
      refetchSettings,
      isAdmin,
    ],
  );

  const handleCloseCompose = useCallback(() => {
    setIsComposeVisible(false);
    setComposeInitialDate(null);
  }, []);

  const handleComposeSuccess = useCallback(() => {
    setIsComposeVisible(false);
    setComposeInitialDate(null);
    notifyAfterModalClose({
      type: "success",
      text1: "Booking Request Submitted",
      text2: "Campus administration will review your slot.",
    });
  }, [notifyAfterModalClose]);

  const openManageGround = useCallback(() => {
    if (settingsMutatingRef.current) return;
    if (isLoadingSettings || isErrorSettings || !settings) {
      void refetchSettings();
      Toast.hide();
      Toast.show({
        type: isErrorSettings ? "error" : "info",
        text1: isErrorSettings
          ? "Ground Status Unavailable"
          : "Checking Ground Status",
        text2: isErrorSettings
          ? "Retrying ground status before opening settings."
          : "Please wait while ground settings load.",
      });
      return;
    }
    setIsManageGroundVisible(true);
  }, [isLoadingSettings, isErrorSettings, settings, refetchSettings]);

  const handleCloseManageGround = useCallback(() => {
    if (!isUpdatingSettings && !settingsMutatingRef.current) {
      setIsManageGroundVisible(false);
    }
  }, [isUpdatingSettings]);

  const handleEndReachedMyBookings = useCallback(() => {
    if (
      !isOffline &&
      !refreshingRef.current &&
      hasNextMyBookings &&
      !isFetchingNextMyBookings &&
      !isFetchNextPageErrorMyBookings
    ) {
      fetchNextMyBookings();
    }
  }, [
    isOffline,
    hasNextMyBookings,
    isFetchingNextMyBookings,
    isFetchNextPageErrorMyBookings,
    fetchNextMyBookings,
  ]);

  const isSettingsReady =
    !isLoadingSettings && !isErrorSettings && settings !== undefined;
  const canBook = isMember && isSettingsReady && settings.isBookingOpen;
  const isScheduleTruncated = Boolean(
    publicSchedule && publicSchedule.length >= FIELD_LIMITS.scheduleMaxLimit,
  );
  const isOfflineEmptyBookings =
    isOffline && !isLoadingBookings && !myBookingsData;
  const isOfflineEmptySchedule =
    isOffline && !isLoadingSchedule && publicSchedule === undefined;

  const hasCachedListError =
    effectiveTab === "MY_BOOKINGS"
      ? isErrorBookings && myBookingsList.length > 0
      : effectiveTab === "SCHEDULE"
        ? isErrorSchedule && Boolean(publicSchedule && publicSchedule.length > 0)
        : false;

  const activeErrorMessage =
    effectiveTab === "MY_BOOKINGS"
      ? extractFieldBookingErrorMessage(
          bookingsError,
          "Unable to refresh your bookings.",
        )
      : extractFieldBookingErrorMessage(
          scheduleError,
          "Unable to refresh public schedule.",
        );

  return {
    isAdmin,
    isMember,
    isOffline,
    activeTab: effectiveTab,
    setActiveTab,
    todayDateKey,
    scheduleBounds,
    settings,
    isLoadingSettings,
    isErrorSettings,
    refetchSettings,
    myBookingsList,
    myBookingsTotal: myBookingsData?.pages?.[0]?.meta?.total,
    isLoadingBookings,
    isErrorBookings,
    isOfflineEmptyBookings,
    bookingsErrorMessage: extractFieldBookingErrorMessage(
      bookingsError,
      "Please check your network connection and try again.",
    ),
    refetchBookings,
    hasNextMyBookings: Boolean(hasNextMyBookings),
    isFetchingNextMyBookings,
    isFetchNextPageErrorMyBookings,
    fetchNextMyBookings,
    isRefetchingMyBookings: isManualRefreshing,
    publicSchedule: publicSchedule ?? [],
    isLoadingSchedule,
    isErrorSchedule,
    isOfflineEmptySchedule,
    isScheduleTruncated,
    scheduleErrorMessage: extractFieldBookingErrorMessage(
      scheduleError,
      "Please check your network connection and try again.",
    ),
    refetchSchedule,
    isRefetchingSchedule: isManualRefreshing,
    countsData,
    pendingRequestsCount,
    canBook,
    hasCachedListError,
    activeErrorMessage,
    isComposeVisible,
    composeInitialDate,
    setIsComposeVisible,
    handleCloseCompose,
    handleComposeSuccess,
    isManageGroundVisible,
    setIsManageGroundVisible,
    openManageGround,
    handleCloseManageGround,
    selectedReserverBooking,
    setSelectedReserverBooking,
    deletingItem,
    isDeletingBooking,
    updatingStatusId,
    updatingAction,
    isUpdatingSettings,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleConfirmDelete,
    handleApprove,
    handleReject,
    handleSaveGroundSettings,
    handleRefresh,
    openComposeIfAllowed,
    handleEndReachedMyBookings,
  };
}
