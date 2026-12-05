import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { BackHandler } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import {
  useInfiniteNotices,
  useDeleteNotice,
} from "@/features/notices/useNotices";
import {
  NOTICE_PAGE_SIZE,
  buildNoticesQueryParams,
  isValidNoticeUuid,
  normalizeNoticeCategoryParam,
} from "@/features/notices/notice-logic";
import { getNoticeById } from "@/services/notice-service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { NOTICE_FILTER_OPTIONS } from "../constants";
import { NoticeCategoryKey, NormalizedNotice } from "../types";
import { normalizeNotice } from "../utils";

export function useNoticeboardController() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useLocalSearchParams<{
    category?: string;
    search?: string;
    noticeId?: string;
  }>();
  const { role } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = role === "ADMIN";

  const [selectedCategory, setSelectedCategory] = useState<NoticeCategoryKey>(
    () => normalizeNoticeCategoryParam(searchParams.category),
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.search || "");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(
    searchParams.search || "",
  );
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectedNotice, setSelectedNotice] =
    useState<NormalizedNotice | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<NormalizedNotice | null>(
    null,
  );
  const [noticeToDelete, setNoticeToDelete] =
    useState<NormalizedNotice | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const lastOpenedNoticeIdRef = useRef<string | null>(null);
  const offlineWarnedNoticeIdRef = useRef<string | null>(null);
  const deletingRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sync URL params when navigated via deep links or home search shortcuts
  useEffect(() => {
    if (searchParams.category !== undefined) {
      setSelectedCategory(normalizeNoticeCategoryParam(searchParams.category));
    }
    if (searchParams.search !== undefined) {
      setSearchQuery(searchParams.search);
      setDebouncedSearchQuery(searchParams.search);
    }
  }, [searchParams.category, searchParams.search]);

  const queryParams = useMemo(() => {
    const built = buildNoticesQueryParams({
      limit: NOTICE_PAGE_SIZE,
      category: selectedCategory,
      search: debouncedSearchQuery,
    });
    return {
      limit: built.limit,
      ...(built.category ? { category: built.category } : {}),
      ...(built.search ? { search: built.search } : {}),
    };
  }, [selectedCategory, debouncedSearchQuery]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useInfiniteNotices(queryParams);
  const { mutateAsync: deleteNoticeMutateAsync } = useDeleteNotice();

  const normalizedNotices = useMemo(() => {
    const pages = data?.pages ?? [];
    const uniqueById = new Map<string, NormalizedNotice>();
    for (const page of pages) {
      for (const item of page.items) {
        if (!uniqueById.has(item.id)) {
          uniqueById.set(item.id, normalizeNotice(item));
        }
      }
    }
    return Array.from(uniqueById.values());
  }, [data?.pages]);

  const normalizedNoticesRef = useRef(normalizedNotices);
  normalizedNoticesRef.current = normalizedNotices;

  const totalNoticeCount =
    data?.pages?.[0]?.pagination?.totalCount ?? normalizedNotices.length;

  const activeSelectedNotice = useMemo(() => {
    if (!selectedNotice) return null;
    return (
      normalizedNotices.find((n) => n.id === selectedNotice.id) ??
      selectedNotice
    );
  }, [selectedNotice, normalizedNotices]);

  const onRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Showing cached notices until internet connection returns.",
      });
      return;
    }
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [isOffline, refetch]);

  const handleCloseDetail = useCallback(() => {
    setSelectedNotice(null);
    lastOpenedNoticeIdRef.current = null;
    offlineWarnedNoticeIdRef.current = null;
    router.setParams({ noticeId: "" });
  }, [router]);

  const handleOpenFilterModal = useCallback(() => {
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilterModal = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleClearCategoryFilter = useCallback(() => {
    setSelectedCategory("ALL");
  }, []);

  const handleCloseCreateModal = useCallback(() => {
    setIsCreateOpen(false);
    setEditingNotice(null);
  }, []);

  const handleNoticeSaved = useCallback((mode: "create" | "edit") => {
    Toast.show({
      type: "success",
      text1: mode === "edit" ? "Notice Updated" : "Notice Published",
      text2:
        mode === "edit"
          ? "Official notice changes have been saved successfully."
          : "Official announcement published to the campus noticeboard.",
      visibilityTime: 4000,
    });
  }, []);

  const handleCancelDelete = useCallback(() => {
    setNoticeToDelete(null);
  }, []);

  const handleRetryRefetch = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleRetryNextPage = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const handleOpenCreate = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before creating a notice.",
      });
      return;
    }
    setEditingNotice(null);
    setIsCreateOpen(true);
  }, [isOffline]);

  const handleEditNotice = useCallback(
    (item: NormalizedNotice) => {
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Please connect to the internet before editing a notice.",
        });
        return;
      }
      handleCloseDetail();
      setEditingNotice(item);
      setIsCreateOpen(true);
    },
    [handleCloseDetail, isOffline],
  );

  const handleDeleteNotice = useCallback(
    (item: NormalizedNotice) => {
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You're offline",
          text2: "Connect to the internet to delete this notice.",
        });
        return;
      }
      if (selectedNotice) {
        handleCloseDetail();
      }
      setNoticeToDelete(item);
    },
    [isOffline, selectedNotice, handleCloseDetail],
  );

  const handleConfirmDelete = useCallback(async () => {
    const target = noticeToDelete;
    if (deletingRef.current || !target) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You're offline",
        text2: "Connect to the internet to delete this notice.",
      });
      return;
    }
    deletingRef.current = true;
    setIsDeleting(true);
    try {
      await deleteNoticeMutateAsync(target.id);
      Toast.show({
        type: "success",
        text1: "Notice Deleted",
        text2: `"${target.title}" has been removed from noticeboard.`,
      });
      setNoticeToDelete(null);
      if (selectedNotice?.id === target.id) {
        handleCloseDetail();
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        queryClient.invalidateQueries({ queryKey: ["notices"] });
        queryClient.invalidateQueries({ queryKey: ["notice", target.id] });
        queryClient.invalidateQueries({
          queryKey: ["admin-dashboard-stats"],
        });
        setNoticeToDelete(null);
        if (selectedNotice?.id === target.id) {
          handleCloseDetail();
        }
        Toast.show({
          type: "info",
          text1: "Notice Already Removed",
          text2: "This notice was already deleted.",
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Delete Failed",
          text2: "Unable to delete notice. Please try again.",
        });
      }
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }, [
    noticeToDelete,
    isOffline,
    deleteNoticeMutateAsync,
    selectedNotice?.id,
    handleCloseDetail,
    queryClient,
  ]);

  const handleBack = useCallback(() => {
    if (isCreateOpen) {
      setIsCreateOpen(false);
      setEditingNotice(null);
      return;
    }
    if (noticeToDelete) {
      setNoticeToDelete(null);
      return;
    }
    if (selectedNotice) {
      handleCloseDetail();
      return;
    }
    if (isFilterModalOpen) {
      setIsFilterModalOpen(false);
      return;
    }
    if (searchQuery.length > 0) {
      setSearchQuery("");
      setDebouncedSearchQuery("");
      return;
    }
    if (selectedCategory !== "ALL") {
      setSelectedCategory("ALL");
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/menu");
    }
  }, [
    isCreateOpen,
    noticeToDelete,
    selectedNotice,
    handleCloseDetail,
    isFilterModalOpen,
    searchQuery,
    selectedCategory,
    router,
  ]);

  useEffect(() => {
    const onHardwareBack = () => {
      if (
        isCreateOpen ||
        noticeToDelete ||
        selectedNotice ||
        isFilterModalOpen ||
        searchQuery.length > 0 ||
        selectedCategory !== "ALL"
      ) {
        handleBack();
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      onHardwareBack,
    );
    return () => sub.remove();
  }, [
    isCreateOpen,
    noticeToDelete,
    selectedNotice,
    isFilterModalOpen,
    searchQuery,
    selectedCategory,
    handleBack,
  ]);

  // Fast path: match deep-linked notice from in-memory pages without triggering remote abort churn
  useEffect(() => {
    const targetNoticeId = searchParams.noticeId?.trim();
    if (!targetNoticeId || targetNoticeId === lastOpenedNoticeIdRef.current) {
      return;
    }
    if (!isValidNoticeUuid(targetNoticeId)) {
      return;
    }
    const match = normalizedNotices.find((n) => n.id === targetNoticeId);
    if (match) {
      setSelectedNotice(match);
      lastOpenedNoticeIdRef.current = targetNoticeId;
      offlineWarnedNoticeIdRef.current = null;
    }
  }, [searchParams.noticeId, normalizedNotices]);

  // Remote fallback: UUID-validated fetch with offline reconnect recovery and AbortController cleanup
  useEffect(() => {
    const targetNoticeId = searchParams.noticeId?.trim();
    if (!targetNoticeId) {
      lastOpenedNoticeIdRef.current = null;
      offlineWarnedNoticeIdRef.current = null;
      return;
    }
    if (targetNoticeId === lastOpenedNoticeIdRef.current) {
      return;
    }

    if (!isValidNoticeUuid(targetNoticeId)) {
      lastOpenedNoticeIdRef.current = targetNoticeId;
      Toast.show({
        type: "error",
        text1: "Invalid Notice Link",
        text2: "The requested notice link is invalid.",
      });
      router.setParams({ noticeId: "" });
      return;
    }

    const cachedMatch = normalizedNoticesRef.current.find(
      (n) => n.id === targetNoticeId,
    );
    if (cachedMatch) {
      setSelectedNotice(cachedMatch);
      lastOpenedNoticeIdRef.current = targetNoticeId;
      offlineWarnedNoticeIdRef.current = null;
      return;
    }

    if (isLoading) return;

    if (isOffline) {
      if (offlineWarnedNoticeIdRef.current !== targetNoticeId) {
        offlineWarnedNoticeIdRef.current = targetNoticeId;
        Toast.show({
          type: "info",
          text1: "You're offline",
          text2: "Connect to the internet to open this linked notice.",
        });
      }
      return;
    }

    offlineWarnedNoticeIdRef.current = null;
    const controller = new AbortController();
    getNoticeById(targetNoticeId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setSelectedNotice(normalizeNotice(res));
        lastOpenedNoticeIdRef.current = targetNoticeId;
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        lastOpenedNoticeIdRef.current = targetNoticeId;
        Toast.show({
          type: "error",
          text1:
            status === 404 ? "Notice Unavailable" : "Unable to Open Notice",
          text2:
            status === 404
              ? "This notice may have been removed."
              : "Could not load the linked notice. Please try again.",
        });
        router.setParams({ noticeId: "" });
      });

    return () => {
      controller.abort();
    };
  }, [searchParams.noticeId, isLoading, isOffline, router]);

  const activeCategoryLabel = useMemo(() => {
    const found = NOTICE_FILTER_OPTIONS.find((c) => c.key === selectedCategory);
    return found ? found.label : selectedCategory;
  }, [selectedCategory]);

  const handleResetFilters = useCallback(() => {
    setSelectedCategory("ALL");
    setSearchQuery("");
    setDebouncedSearchQuery("");
  }, []);

  const handleOpenNotice = useCallback((notice: NormalizedNotice) => {
    setSelectedNotice(notice);
    lastOpenedNoticeIdRef.current = notice.id;
  }, []);

  const handleEndReached = useCallback(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      !isOffline
    ) {
      fetchNextPage();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isOffline,
    fetchNextPage,
  ]);

  const showFullLoading = isLoading && normalizedNotices.length === 0;
  const showFullError = isError && normalizedNotices.length === 0;
  const showCachedRefreshError = isError && normalizedNotices.length > 0;

  return {
    isAdmin,
    isOffline,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    debouncedSearchQuery,
    isFilterModalOpen,
    activeSelectedNotice,
    isCreateOpen,
    editingNotice,
    noticeToDelete,
    isDeleting,
    isRefreshing,
    normalizedNotices,
    totalNoticeCount,
    activeCategoryLabel,
    hasNextPage: Boolean(hasNextPage),
    isFetchingNextPage,
    isFetchNextPageError,
    showFullLoading,
    showFullError,
    showCachedRefreshError,
    onRefresh,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleClearCategoryFilter,
    handleCloseCreateModal,
    handleNoticeSaved,
    handleCancelDelete,
    handleRetryRefetch,
    handleRetryNextPage,
    handleOpenCreate,
    handleEditNotice,
    handleDeleteNotice,
    handleConfirmDelete,
    handleResetFilters,
    handleOpenNotice,
    handleCloseDetail,
    handleEndReached,
    handleBack,
  };
}
