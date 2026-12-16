import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  useBusSchedules,
  useCreateBusSchedule,
  useDeleteBusSchedule,
  useUpdateBusSchedule,
} from "@/features/bus/useBusSchedules";
import { extractBusErrorMessage } from "@/features/bus/bus-logic";
import {
  AdminBusStatusFilter,
  BUS_ADMIN_LIMITS,
  filterAdminBusSchedules,
} from "@/features/bus/bus-admin-logic";
import type {
  BusDirectionFilter,
  BusScheduleItem,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "@/features/bus/types";

export function useAdminBusController() {
  const router = useRouter();
  const { isOffline } = useNetworkStatus();

  const [isFocused, setIsFocused] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminBusStatusFilter>("ALL");
  const [directionFilter, setDirectionFilter] =
    useState<BusDirectionFilter>("ALL");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<BusScheduleItem | null>(
    null,
  );
  const [deletingRoute, setDeletingRoute] = useState<BusScheduleItem | null>(
    null,
  );
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const refreshingRef = useRef(false);
  const submittingFormRef = useRef(false);
  const togglingRef = useRef(false);
  const deletingRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  const schedulePostCloseToast = useCallback(
    (params: { type: "success" | "error" | "info"; text1: string; text2?: string }) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null;
        Toast.show(params);
      }, 220);
    },
    [],
  );

  const {
    data: schedules,
    isLoading,
    isError,
    error,
    refetch,
  } = useBusSchedules({ includeInactive: true });

  const { mutateAsync: createRouteAsync, isPending: isCreating } =
    useCreateBusSchedule();
  const { mutateAsync: updateRouteAsync, isPending: isUpdating } =
    useUpdateBusSchedule();
  const { mutateAsync: deleteRouteAsync, isPending: isDeleting } =
    useDeleteBusSchedule();

  const hasCachedSchedules = Array.isArray(schedules) && schedules.length > 0;
  const showFullScreenError = isError && !hasCachedSchedules && !isLoading;
  const showList = !isLoading && !showFullScreenError;

  const { items: filteredItems, stats } = useMemo(() => {
    return filterAdminBusSchedules(
      schedules,
      statusFilter,
      directionFilter,
      searchQuery,
    );
  }, [schedules, statusFilter, directionFilter, searchQuery]);

  const isFleetFull = stats.total >= BUS_ADMIN_LIMITS.maxRoutesList;

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    directionFilter !== "ALL" ||
    searchQuery.trim().length > 0;

  const errorMessage = useMemo(
    () =>
      extractBusErrorMessage(
        error,
        "Unable to load bus fleet schedules. Please try again.",
      ),
    [error],
  );

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/bus-schedule");
    }
  }, [router]);

  const onRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Showing cached fleet schedules.",
      });
      return;
    }
    if (refreshingRef.current) {
      return;
    }
    refreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const result = await refetch();
      if (result.isError) {
        Toast.show({
          type: "error",
          text1: "Couldn't refresh fleet list",
          text2: extractBusErrorMessage(result.error),
        });
      }
    } finally {
      refreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [isOffline, refetch]);

  const handleRetry = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Reconnect to refresh bus fleet schedules.",
      });
      return;
    }
    void refetch();
  }, [isOffline, refetch]);

  const handleOpenCreate = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Reconnect to create a new bus route.",
      });
      return;
    }
    if (isFleetFull) {
      Toast.show({
        type: "info",
        text1: `Fleet limit reached (${BUS_ADMIN_LIMITS.maxRoutesList}/${BUS_ADMIN_LIMITS.maxRoutesList})`,
        text2: "Delete an unused route before adding a new one.",
      });
      return;
    }
    setEditingRoute(null);
    setIsFormOpen(true);
  }, [isOffline, isFleetFull]);

  const handleOpenEdit = useCallback((item: BusScheduleItem) => {
    setEditingRoute(item);
    setIsFormOpen(true);
  }, []);

  const handleCloseForm = useCallback(() => {
    setIsFormOpen(false);
    setEditingRoute(null);
  }, []);

  const handleCreateRoute = useCallback(
    async (payload: CreateBusScheduleInput) => {
      if (submittingFormRef.current) {
        return;
      }
      submittingFormRef.current = true;
      try {
        await createRouteAsync(payload);
        handleCloseForm();
        schedulePostCloseToast({
          type: "success",
          text1: "Bus route created",
          text2: payload.route,
        });
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Could not create route",
          text2: extractBusErrorMessage(err),
        });
      } finally {
        submittingFormRef.current = false;
      }
    },
    [createRouteAsync, handleCloseForm, schedulePostCloseToast],
  );

  const handleUpdateRoute = useCallback(
    async (id: string, payload: UpdateBusScheduleInput) => {
      if (submittingFormRef.current) {
        return;
      }
      submittingFormRef.current = true;
      try {
        await updateRouteAsync({ id, data: payload });
        handleCloseForm();
        schedulePostCloseToast({
          type: "success",
          text1: "Bus route updated",
        });
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Could not update route",
          text2: extractBusErrorMessage(err),
        });
      } finally {
        submittingFormRef.current = false;
      }
    },
    [updateRouteAsync, handleCloseForm, schedulePostCloseToast],
  );

  const handleToggleActive = useCallback(
    async (item: BusScheduleItem) => {
      if (togglingRef.current || isOffline) {
        return;
      }
      togglingRef.current = true;
      setTogglingId(item.id);
      try {
        await updateRouteAsync({
          id: item.id,
          data: { isActive: !item.isActive },
        });
        Toast.show({
          type: "success",
          text1: item.isActive ? "Route paused" : "Route activated",
          text2: item.route,
        });
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Status update failed",
          text2: extractBusErrorMessage(err),
        });
      } finally {
        togglingRef.current = false;
        setTogglingId(null);
      }
    },
    [isOffline, updateRouteAsync],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingRoute || deletingRef.current) {
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Reconnect to delete this bus route.",
      });
      return;
    }
    deletingRef.current = true;
    const target = deletingRoute;
    try {
      await deleteRouteAsync(target.id);
      setDeletingRoute(null);
      schedulePostCloseToast({
        type: "success",
        text1: "Bus route deleted",
        text2: target.route,
      });
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Delete failed",
        text2: extractBusErrorMessage(err),
      });
    } finally {
      deletingRef.current = false;
    }
  }, [deletingRoute, isOffline, deleteRouteAsync, schedulePostCloseToast]);

  const handleResetFilters = useCallback(() => {
    setStatusFilter("ALL");
    setDirectionFilter("ALL");
    setSearchQuery("");
  }, []);

  return {
    isFocused,
    isOffline,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    directionFilter,
    setDirectionFilter,
    isRefreshing,
    isFormOpen,
    editingRoute,
    deletingRoute,
    setDeletingRoute,
    togglingId,
    isLoading,
    isError,
    errorMessage,
    hasCachedSchedules,
    showFullScreenError,
    showList,
    filteredItems,
    stats,
    isFleetFull,
    hasActiveFilters,
    isSubmittingForm: isCreating || isUpdating,
    isDeleting,
    handleBack,
    onRefresh,
    handleRetry,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    handleCreateRoute,
    handleUpdateRoute,
    handleToggleActive,
    handleConfirmDelete,
    handleResetFilters,
  };
}
