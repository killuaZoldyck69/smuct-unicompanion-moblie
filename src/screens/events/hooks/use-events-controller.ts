import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { BackHandler } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import {
  useInfiniteCampusEvents,
  useCampusEventById,
  useDeleteCampusEvent,
} from "@/features/events/useEvents";
import {
  EVENT_PAGE_SIZE,
  EVENT_SEARCH_MAX_LENGTH,
  EventTabType,
  deduplicateEventsById,
  isValidEventUuid,
  normalizeEventCategoryParam,
  normalizeEventTabParam,
} from "@/features/events/event-logic";
import { CampusEventItem, getEventById } from "@/services/event-service";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";

export function useEventsController() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useLocalSearchParams<{
    tab?: string;
    category?: string;
    search?: string;
    eventId?: string;
  }>();

  const { role } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = role === "ADMIN";

  const [activeTab, setActiveTab] = useState<EventTabType>(() =>
    normalizeEventTabParam(searchParams.tab),
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    normalizeEventCategoryParam(searchParams.category),
  );
  const [searchQuery, setSearchQuery] = useState<string>(() =>
    (searchParams.search || "").slice(0, EVENT_SEARCH_MAX_LENGTH),
  );
  const [debouncedSearch, setDebouncedSearch] = useState<string>(() =>
    (searchParams.search || "").trim().slice(0, EVENT_SEARCH_MAX_LENGTH),
  );

  const [selectedEvent, setSelectedEvent] = useState<CampusEventItem | null>(
    null,
  );
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingEvent, setEditingEvent] = useState<CampusEventItem | null>(
    null,
  );
  const [eventToDelete, setEventToDelete] = useState<CampusEventItem | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isSavingEvent, setIsSavingEvent] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);

  const lastOpenedEventIdRef = useRef<string | null>(null);
  const offlineWarnedEventIdRef = useRef<string | null>(null);
  const deletingRef = useRef(false);
  const onEndReachedCalledDuringMomentum = useRef(true);

  const { mutateAsync: deleteEventMutateAsync } = useDeleteCampusEvent();

  // Sync URL params when navigated via deep links or home shortcuts
  useEffect(() => {
    if (searchParams.tab !== undefined) {
      setActiveTab(normalizeEventTabParam(searchParams.tab));
    }
    if (searchParams.category !== undefined) {
      setSelectedCategory(normalizeEventCategoryParam(searchParams.category));
    }
    if (searchParams.search !== undefined) {
      const clamped = searchParams.search.slice(0, EVENT_SEARCH_MAX_LENGTH);
      setSearchQuery(clamped);
      setDebouncedSearch(clamped.trim());
    }
  }, [searchParams.tab, searchParams.category, searchParams.search]);

  // Debounce search query (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(
        searchQuery.trim().slice(0, EVENT_SEARCH_MAX_LENGTH),
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const {
    data,
    isLoading,
    isPending,
    isFetching,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteCampusEvents({
    tab: activeTab,
    category: selectedCategory === "ALL" ? undefined : selectedCategory,
    search: debouncedSearch,
    limit: EVENT_PAGE_SIZE,
  });

  const events = useMemo(() => {
    const flattened = data?.pages.flatMap((page) => page.items) ?? [];
    return deduplicateEventsById(flattened);
  }, [data?.pages]);

  const eventsRef = useRef(events);
  eventsRef.current = events;

  const selectedListMatch = useMemo(() => {
    if (!selectedEvent) return null;
    return events.find((e) => e.id === selectedEvent.id) ?? null;
  }, [selectedEvent, events]);

  const { data: selectedDetailCache } = useCampusEventById(
    selectedEvent && !selectedListMatch ? selectedEvent.id : "",
    Boolean(selectedEvent && !selectedListMatch),
  );

  const activeSelectedEvent = useMemo(() => {
    if (!selectedEvent) return null;
    return selectedListMatch ?? selectedDetailCache ?? selectedEvent;
  }, [selectedEvent, selectedListMatch, selectedDetailCache]);

  const isDataLoading =
    isLoading ||
    isPending ||
    (isFetching &&
      !isFetchingNextPage &&
      !isRefreshing &&
      (!data || events.length === 0));

  const showCachedRefreshError = isError && events.length > 0;

  const counts = useMemo(
    () =>
      data?.pages?.[0]?.counts ?? {
        upcoming: 0,
        today: 0,
        past: 0,
        all: 0,
      },
    [data?.pages],
  );

  const handleCloseDetail = useCallback(() => {
    setSelectedEvent(null);
    lastOpenedEventIdRef.current = null;
    offlineWarnedEventIdRef.current = null;
    router.setParams({ eventId: "" });
  }, [router]);

  // Fast path: match deep-linked event from in-memory pages without remote abort churn
  useEffect(() => {
    const targetEventId = searchParams.eventId?.trim();
    if (!targetEventId || targetEventId === lastOpenedEventIdRef.current) {
      return;
    }
    if (!isValidEventUuid(targetEventId)) {
      return;
    }
    const match = events.find((e) => e.id === targetEventId);
    if (match) {
      setSelectedEvent(match);
      lastOpenedEventIdRef.current = targetEventId;
      offlineWarnedEventIdRef.current = null;
    }
  }, [searchParams.eventId, events]);

  // Remote fallback: UUID-validated fetch with offline reconnect recovery and AbortController cleanup
  useEffect(() => {
    const targetEventId = searchParams.eventId?.trim();
    if (!targetEventId) {
      lastOpenedEventIdRef.current = null;
      offlineWarnedEventIdRef.current = null;
      return;
    }
    if (targetEventId === lastOpenedEventIdRef.current) {
      return;
    }

    if (!isValidEventUuid(targetEventId)) {
      lastOpenedEventIdRef.current = targetEventId;
      Toast.show({
        type: "error",
        text1: "Invalid Event Link",
        text2: "The requested event link is invalid.",
      });
      router.setParams({ eventId: "" });
      return;
    }

    const cachedMatch = eventsRef.current.find((e) => e.id === targetEventId);
    if (cachedMatch) {
      setSelectedEvent(cachedMatch);
      lastOpenedEventIdRef.current = targetEventId;
      offlineWarnedEventIdRef.current = null;
      return;
    }

    if (isLoading) return;

    if (isOffline) {
      if (offlineWarnedEventIdRef.current !== targetEventId) {
        offlineWarnedEventIdRef.current = targetEventId;
        Toast.show({
          type: "info",
          text1: "You're Offline",
          text2: "Connect to the internet to open this linked event.",
        });
      }
      return;
    }

    offlineWarnedEventIdRef.current = null;
    const controller = new AbortController();
    getEventById(targetEventId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        queryClient.setQueryData(["campusEvent", res.id], res);
        setSelectedEvent(res);
        lastOpenedEventIdRef.current = targetEventId;
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        lastOpenedEventIdRef.current = targetEventId;
        Toast.show({
          type: "error",
          text1:
            status === 404 ? "Event Unavailable" : "Unable to Open Event",
          text2:
            status === 404
              ? "This event may have been cancelled or removed."
              : "Could not load the linked event. Please try again.",
        });
        router.setParams({ eventId: "" });
      });

    return () => {
      controller.abort();
    };
  }, [searchParams.eventId, isLoading, isOffline, router, queryClient]);

  const onRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Showing cached campus events until internet connection returns.",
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

  const handleRetryRefetch = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleRetryNextPage = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const handleMomentumScrollBegin = useCallback(() => {
    onEndReachedCalledDuringMomentum.current = false;
  }, []);

  const handleEndReached = useCallback(() => {
    if (
      !onEndReachedCalledDuringMomentum.current &&
      !isLoading &&
      !isOffline &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    ) {
      onEndReachedCalledDuringMomentum.current = true;
      void fetchNextPage();
    }
  }, [
    isLoading,
    isOffline,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  const handleChangeSearch = useCallback((text: string) => {
    setSearchQuery(text.slice(0, EVENT_SEARCH_MAX_LENGTH));
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  const handleClearCategory = useCallback(() => {
    setSelectedCategory("ALL");
  }, []);

  const handleResetFilters = useCallback(() => {
    setActiveTab("all");
    setSelectedCategory("ALL");
    setSearchQuery("");
    setDebouncedSearch("");
  }, []);

  const handleOpenFilterModal = useCallback(() => {
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilterModal = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleOpenCreate = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before creating an event.",
      });
      return;
    }
    setEditingEvent(null);
    setIsCreateOpen(true);
  }, [isOffline]);

  const handleCloseCreate = useCallback(() => {
    setIsCreateOpen(false);
    setEditingEvent(null);
  }, []);

  const handleEventSaved = useCallback(
    (mode: "create" | "edit", eventTitle: string) => {
      Toast.show({
        type: "success",
        text1: mode === "edit" ? "Event Updated" : "Event Published",
        text2:
          mode === "edit"
            ? `"${eventTitle}" changes have been saved successfully.`
            : `"${eventTitle}" has been published to campus events.`,
        visibilityTime: 4000,
      });
    },
    [],
  );

  const handleEditEvent = useCallback(
    (event: CampusEventItem) => {
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Please connect to the internet before editing an event.",
        });
        return;
      }
      handleCloseDetail();
      setEditingEvent(event);
      setIsCreateOpen(true);
    },
    [handleCloseDetail, isOffline],
  );

  const handleRequestDelete = useCallback(
    (item: CampusEventItem) => {
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Connect to the internet to delete this event.",
        });
        return;
      }
      if (selectedEvent) {
        handleCloseDetail();
      }
      setEventToDelete(item);
    },
    [isOffline, selectedEvent, handleCloseDetail],
  );

  const handleCancelDelete = useCallback(() => {
    setEventToDelete(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const target = eventToDelete;
    if (deletingRef.current || !target) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Connect to the internet to delete this event.",
      });
      return;
    }

    deletingRef.current = true;
    setIsDeleting(true);
    try {
      await deleteEventMutateAsync(target.id);
      Toast.show({
        type: "success",
        text1: "Event Deleted",
        text2: `"${target.title}" has been deleted.`,
      });
      setEventToDelete(null);
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 404) {
        queryClient.invalidateQueries({ queryKey: ["campusEvents"] });
        queryClient.removeQueries({ queryKey: ["campusEvent", target.id] });
        setEventToDelete(null);
        Toast.show({
          type: "info",
          text1: "Event Already Removed",
          text2: "This campus event was already deleted.",
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Delete Failed",
          text2: extractApiErrorMessage(
            error,
            "Unable to delete event. Please try again.",
          ),
        });
      }
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }, [eventToDelete, isOffline, deleteEventMutateAsync, queryClient]);

  useEffect(() => {
    const onBackPress = () => {
      if (isCreateOpen) {
        if (!isSavingEvent) {
          handleCloseCreate();
        }
        return true;
      }
      if (isFilterModalOpen) {
        setIsFilterModalOpen(false);
        return true;
      }
      if (eventToDelete) {
        if (!isDeleting) {
          setEventToDelete(null);
        }
        return true;
      }
      if (selectedEvent) {
        handleCloseDetail();
        return true;
      }
      if (searchQuery.length > 0) {
        handleClearSearch();
        return true;
      }
      if (selectedCategory !== "ALL") {
        setSelectedCategory("ALL");
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => sub.remove();
  }, [
    isCreateOpen,
    isSavingEvent,
    isFilterModalOpen,
    eventToDelete,
    isDeleting,
    selectedEvent,
    searchQuery,
    selectedCategory,
    handleCloseCreate,
    handleCloseDetail,
    handleClearSearch,
  ]);

  return {
    isAdmin,
    isOffline,
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    debouncedSearch,
    events,
    counts,
    isDataLoading,
    isError,
    showCachedRefreshError,
    isRefreshing,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    activeSelectedEvent,
    setSelectedEvent,
    isCreateOpen,
    editingEvent,
    eventToDelete,
    isDeleting,
    setIsSavingEvent,
    isFilterModalOpen,
    onRefresh,
    handleRetryRefetch,
    handleRetryNextPage,
    handleMomentumScrollBegin,
    handleEndReached,
    handleChangeSearch,
    handleClearSearch,
    handleClearCategory,
    handleResetFilters,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleOpenCreate,
    handleCloseCreate,
    handleEventSaved,
    handleCloseDetail,
    handleEditEvent,
    handleRequestDelete,
    handleCancelDelete,
    handleConfirmDelete,
  };
}
