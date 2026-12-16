import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  useBusSchedules,
  usePinnedBusRoutes,
} from "@/features/bus/useBusSchedules";
import {
  extractBusErrorMessage,
  filterAndEnrichBusSchedules,
  findNextBusDeparture,
  summarizeFleetOperatingDays,
} from "@/features/bus/bus-logic";
import type { BusDirectionFilter } from "@/features/bus/types";

export function useBusScheduleController() {
  const router = useRouter();
  const { role: userRole } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const [isFocused, setIsFocused] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [directionFilter, setDirectionFilter] =
    useState<BusDirectionFilter>("ALL");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const refreshingRef = useRef(false);

  const { pinnedIds, togglePin } = usePinnedBusRoutes();
  const { data: schedules, isLoading, isError, error, refetch } = useBusSchedules();

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );

  useEffect(() => {
    if (!isFocused) return;
    setNowTick(new Date());
    const intervalId = setInterval(() => setNowTick(new Date()), 60_000);
    return () => clearInterval(intervalId);
  }, [isFocused]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        setNowTick(new Date());
      }
    });
    return () => subscription.remove();
  }, []);

  const hasCachedSchedules = Array.isArray(schedules) && schedules.length > 0;
  const showFullScreenError = isError && !hasCachedSchedules && !isLoading;
  const showList = !isLoading && !showFullScreenError;

  const { items: enrichedItems, counts } = useMemo(
    () =>
      filterAndEnrichBusSchedules(
        schedules,
        directionFilter,
        searchQuery,
        pinnedIds,
        nowTick,
      ),
    [schedules, directionFilter, searchQuery, pinnedIds, nowTick],
  );

  const nextDeparture = useMemo(
    () => findNextBusDeparture(schedules, nowTick),
    [schedules, nowTick],
  );

  const operatingDaysLabel = useMemo(
    () => summarizeFleetOperatingDays(schedules),
    [schedules],
  );

  const errorMessage = useMemo(
    () => extractBusErrorMessage(error),
    [error],
  );

  const onRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Showing cached bus schedules.",
      });
      return;
    }
    if (refreshingRef.current) return;

    refreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const result = await refetch();
      if (result.isError) {
        Toast.show({
          type: "error",
          text1: "Couldn't refresh schedules",
          text2: extractBusErrorMessage(result.error),
        });
      } else {
        setNowTick(new Date());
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
        text2: "Reconnect to refresh bus schedules.",
      });
      return;
    }
    void refetch();
  }, [isOffline, refetch]);

  const handleResetFilters = useCallback(() => {
    setDirectionFilter("ALL");
    setSearchQuery("");
  }, []);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/menu");
    }
  }, [router]);

  const handleOpenAdminManage = useCallback(() => {
    router.push("/admin-bus-manage");
  }, [router]);

  const handleOpenTransportNotices = useCallback(() => {
    router.push({
      pathname: "/(tabs)/notices",
      params: { category: "TRANSPORT" },
    });
  }, [router]);

  const handleCopyPhone = useCallback(async (phone: string) => {
    try {
      await Clipboard.setStringAsync(phone);
      Toast.show({
        type: "success",
        text1: "Phone number copied",
        text2: phone,
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Unable to copy phone number",
      });
    }
  }, []);

  const handleCallDriver = useCallback(
    async (phone: string) => {
      try {
        await Linking.openURL(`tel:${phone}`);
      } catch {
        await handleCopyPhone(phone);
      }
    },
    [handleCopyPhone],
  );

  return {
    userRole,
    isFocused,
    isOffline,
    searchQuery,
    setSearchQuery,
    directionFilter,
    setDirectionFilter,
    isRefreshing,
    isLoading,
    isError,
    errorMessage,
    hasCachedSchedules,
    showFullScreenError,
    showList,
    enrichedItems,
    counts,
    nextDeparture,
    operatingDaysLabel,
    togglePin,
    onRefresh,
    handleRetry,
    handleResetFilters,
    handleBack,
    handleOpenAdminManage,
    handleOpenTransportNotices,
    handleCopyPhone,
    handleCallDriver,
  };
}
