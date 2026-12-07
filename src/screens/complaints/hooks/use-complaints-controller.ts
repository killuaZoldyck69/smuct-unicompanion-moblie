import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import {
  deduplicateComplaintsById,
  extractComplaintErrorMessage,
} from "@/features/complaints/complaint-logic";
import {
  useMyComplaintsInfinite,
  useMyComplaintStats,
} from "@/features/complaints/useComplaints";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { ComplaintItem, ComplaintStats } from "@/services/complaint-service";
import type { ComplaintFilter } from "../components/complaint-hero-stats";

export interface PostCloseToastPayload {
  type: "success" | "info" | "error";
  text1: string;
  text2: string;
}

export function useComplaintsController() {
  const { user, isPending: isUserPending, isAuthenticated } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const isStudentOrTeacher =
    !isUserPending &&
    isAuthenticated &&
    (user?.role === "STUDENT" || user?.role === "TEACHER");

  const [activeFilter, setActiveFilter] = useState<ComplaintFilter>("ALL");
  const [isComposeVisible, setIsComposeVisible] = useState(false);
  const [complaintToEdit, setComplaintToEdit] = useState<ComplaintItem | null>(
    null,
  );
  const [complaintToDelete, setComplaintToDelete] =
    useState<ComplaintItem | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const postCloseToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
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
          visibilityTime: 4000,
        });
      }, 220);
    },
    [],
  );

  const {
    data: infiniteData,
    isLoading: isListLoading,
    isError: isListError,
    error: listError,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch: refetchComplaints,
  } = useMyComplaintsInfinite(
    {
      status: activeFilter !== "ALL" ? activeFilter : undefined,
    },
    { enabled: isStudentOrTeacher },
  );

  const {
    data: statsData,
    isLoading: isStatsLoading,
    refetch: refetchStats,
  } = useMyComplaintStats({ enabled: isStudentOrTeacher });

  const complaints = useMemo(() => {
    const pages = infiniteData?.pages ?? [];
    const flattened = pages.flatMap((page) => page.data);
    return deduplicateComplaintsById(flattened);
  }, [infiniteData]);

  const stats: ComplaintStats = useMemo(() => {
    if (statsData) return statsData;
    if (activeFilter !== "ALL") {
      return {
        all: 0,
        pending: 0,
        accepted: 0,
        resolved: 0,
        rejected: 0,
      };
    }
    return {
      all: complaints.length,
      pending: complaints.filter((c) => c.status === "PENDING").length,
      accepted: complaints.filter((c) => c.status === "ACCEPTED").length,
      resolved: complaints.filter((c) => c.status === "RESOLVED").length,
      rejected: complaints.filter((c) => c.status === "REJECTED").length,
    };
  }, [statsData, complaints, activeFilter]);

  const handleRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.hide();
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Reconnect to the internet to refresh complaints.",
        visibilityTime: 3000,
      });
      return;
    }

    setIsManualRefreshing(true);
    try {
      await Promise.allSettled([refetchComplaints(), refetchStats()]);
    } finally {
      setIsManualRefreshing(false);
    }
  }, [isOffline, refetchComplaints, refetchStats]);

  const handleLoadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || isFetchNextPageError || isOffline) {
      return;
    }
    void fetchNextPage();
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    isOffline,
  ]);

  const handleRetryNextPage = useCallback(() => {
    if (isOffline || isFetchingNextPage) return;
    void fetchNextPage();
  }, [fetchNextPage, isFetchingNextPage, isOffline]);

  const handleOpenCompose = useCallback(() => {
    setComplaintToEdit(null);
    setIsComposeVisible(true);
  }, []);

  const handleOpenEdit = useCallback((item: ComplaintItem) => {
    setComplaintToEdit(item);
    setIsComposeVisible(true);
  }, []);

  const handleCloseCompose = useCallback(() => {
    setIsComposeVisible(false);
    setComplaintToEdit(null);
  }, []);

  const handleOpenDelete = useCallback((item: ComplaintItem) => {
    setComplaintToDelete(item);
  }, []);

  const handleCloseDelete = useCallback(() => {
    setComplaintToDelete(null);
  }, []);

  const errorMessage = isListError
    ? extractComplaintErrorMessage(
        listError,
        "Could not connect to the campus service. Please try again.",
      )
    : "";

  return {
    activeFilter,
    setActiveFilter,
    complaints,
    stats,
    isOffline,
    isListLoading: isUserPending || (isListLoading && complaints.length === 0),
    isStatsInitialLoading: isUserPending || (isStatsLoading && !statsData),
    isListError,
    errorMessage,
    isManualRefreshing,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isFetchNextPageError,
    isComposeVisible,
    complaintToEdit,
    complaintToDelete,
    handleRefresh,
    handleLoadMore,
    handleRetryNextPage,
    handleOpenCompose,
    handleOpenEdit,
    handleCloseCompose,
    handleOpenDelete,
    handleCloseDelete,
    notifyAfterModalClose,
  };
}
