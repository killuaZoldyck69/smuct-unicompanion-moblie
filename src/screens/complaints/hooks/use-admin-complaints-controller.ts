import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import {
  buildAdminCategoryCounts,
  deduplicateComplaintsById,
  extractComplaintErrorMessage,
} from "@/features/complaints/complaint-logic";
import {
  useAdminComplaintStats,
  useAllComplaintsAdminInfinite,
} from "@/features/complaints/useComplaints";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { ComplaintItem, ComplaintStats } from "@/services/complaint-service";
import type { ComplaintFilter } from "../components/complaint-hero-stats";
import type { PostCloseToastPayload } from "./use-complaints-controller";

export type AdminComplaintActionType =
  | "ACCEPT"
  | "REJECT"
  | "RESOLVE"
  | "DELETE"
  | null;

const SEARCH_DEBOUNCE_MS = 300;

export function useAdminComplaintsController() {
  const { user, isPending: isUserPending, isAuthenticated } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const isAdmin = !isUserPending && isAuthenticated && user?.role === "ADMIN";

  const [activeFilter, setActiveFilter] = useState<ComplaintFilter>("ALL");
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const [actionItem, setActionItem] = useState<ComplaintItem | null>(null);
  const [actionType, setActionType] = useState<AdminComplaintActionType>(null);
  const [isConfirmModalVisible, setIsConfirmModalVisible] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const isMountedRef = useRef(true);
  const refreshingRef = useRef(false);
  const searchDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const postCloseToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (searchDebounceTimerRef.current) {
        clearTimeout(searchDebounceTimerRef.current);
      }
      if (postCloseToastTimerRef.current) {
        clearTimeout(postCloseToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
      searchDebounceTimerRef.current = null;
    }

    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedSearch("");
      return;
    }

    searchDebounceTimerRef.current = setTimeout(() => {
      searchDebounceTimerRef.current = null;
      setDebouncedSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (searchDebounceTimerRef.current) {
        clearTimeout(searchDebounceTimerRef.current);
        searchDebounceTimerRef.current = null;
      }
    };
  }, [searchQuery]);

  const notifyAfterModalClose = useCallback(
    (payload: PostCloseToastPayload) => {
      if (postCloseToastTimerRef.current) {
        clearTimeout(postCloseToastTimerRef.current);
      }
      postCloseToastTimerRef.current = setTimeout(() => {
        postCloseToastTimerRef.current = null;
        if (!isMountedRef.current) return;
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
    isLoading: isListQueryLoading,
    isError: isListError,
    error: listError,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch: refetchComplaints,
  } = useAllComplaintsAdminInfinite(
    {
      status: activeFilter !== "ALL" ? activeFilter : undefined,
      category: activeCategory !== "ALL" ? activeCategory : undefined,
      search: debouncedSearch || undefined,
    },
    { enabled: isAdmin },
  );

  const {
    data: statsData,
    isLoading: isStatsLoading,
    refetch: refetchStats,
  } = useAdminComplaintStats({ enabled: isAdmin });

  const complaints = useMemo(() => {
    const pages = infiniteData?.pages ?? [];
    const flattened = pages.flatMap((page) => page.data);
    return deduplicateComplaintsById(flattened);
  }, [infiniteData]);

  const hasActiveFilters =
    activeFilter !== "ALL" ||
    activeCategory !== "ALL" ||
    debouncedSearch.length > 0 ||
    searchQuery.trim().length > 0;
  const isSearchPending = searchQuery.trim() !== debouncedSearch;

  const stats: ComplaintStats = useMemo(() => {
    if (statsData) {
      return {
        all: statsData.all,
        pending: statsData.pending,
        accepted: statsData.accepted,
        resolved: statsData.resolved,
        rejected: statsData.rejected,
      };
    }

    if (
      activeFilter !== "ALL" ||
      activeCategory !== "ALL" ||
      debouncedSearch.length > 0
    ) {
      return {
        all: 0,
        pending: 0,
        accepted: 0,
        resolved: 0,
        rejected: 0,
      };
    }

    return {
      all: infiniteData?.pages?.[0]?.pagination?.total ?? complaints.length,
      pending: complaints.filter((c) => c.status === "PENDING").length,
      accepted: complaints.filter((c) => c.status === "ACCEPTED").length,
      resolved: complaints.filter((c) => c.status === "RESOLVED").length,
      rejected: complaints.filter((c) => c.status === "REJECTED").length,
    };
  }, [
    statsData,
    infiniteData,
    complaints,
    activeFilter,
    activeCategory,
    debouncedSearch,
  ]);

  const categoryCounts = useMemo(
    () => buildAdminCategoryCounts(statsData),
    [statsData],
  );

  const handleRefresh = useCallback(async () => {
    if (refreshingRef.current) return;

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

    refreshingRef.current = true;
    setIsManualRefreshing(true);
    try {
      await Promise.allSettled([refetchComplaints(), refetchStats()]);
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setIsManualRefreshing(false);
      }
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

  const handleOpenAccept = useCallback((item: ComplaintItem) => {
    setActionItem(item);
    setActionType("ACCEPT");
    setIsConfirmModalVisible(true);
  }, []);

  const handleOpenReject = useCallback((item: ComplaintItem) => {
    setActionItem(item);
    setActionType("REJECT");
    setIsConfirmModalVisible(true);
  }, []);

  const handleOpenResolve = useCallback((item: ComplaintItem) => {
    setActionItem(item);
    setActionType("RESOLVE");
    setIsConfirmModalVisible(true);
  }, []);

  const handleOpenDelete = useCallback((item: ComplaintItem) => {
    setActionItem(item);
    setActionType("DELETE");
    setIsConfirmModalVisible(true);
  }, []);

  const handleCloseActionModal = useCallback(() => {
    setIsConfirmModalVisible(false);
  }, []);

  const handleOpenFilterModal = useCallback(() => {
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilterModal = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleSubmitSearch = useCallback(() => {
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
      searchDebounceTimerRef.current = null;
    }
    setDebouncedSearch(searchQuery.trim());
  }, [searchQuery]);

  const handleClearSearch = useCallback(() => {
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current);
      searchDebounceTimerRef.current = null;
    }
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  const handleClearCategory = useCallback(() => {
    setActiveCategory("ALL");
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setActiveFilter("ALL");
    setActiveCategory("ALL");
    setSearchQuery("");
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
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    hasActiveFilters,
    isSearchPending,
    isFilterModalOpen,
    actionItem,
    actionType,
    isConfirmModalVisible,
    complaints,
    stats,
    categoryCounts,
    isOffline,
    isListLoading:
      isUserPending ||
      ((isListQueryLoading || isSearchPending) && complaints.length === 0),
    isStatsInitialLoading: isUserPending || (isStatsLoading && !statsData),
    isListError,
    errorMessage,
    isManualRefreshing,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isFetchNextPageError,
    handleRefresh,
    handleLoadMore,
    handleRetryNextPage,
    handleOpenAccept,
    handleOpenReject,
    handleOpenResolve,
    handleOpenDelete,
    handleCloseActionModal,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleSubmitSearch,
    handleClearSearch,
    handleClearCategory,
    handleResetAllFilters,
    notifyAfterModalClose,
  };
}
