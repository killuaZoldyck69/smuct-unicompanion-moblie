import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
  Platform,
  ListRenderItem,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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
  BUS_SEARCH_MAX_LENGTH,
  filterAndEnrichBusSchedules,
  findNextBusDeparture,
  summarizeFleetOperatingDays,
} from "@/features/bus/bus-logic";
import type { EnrichedBusScheduleItem } from "@/features/bus/types";
import { colors } from "@/theme/colors";
import {
  BENTO_COLORS,
  DirectionFilter,
  fontFamily,
  titleFontFamily,
} from "./constants";
import { BusHeroCard } from "./components/bus-hero-card";
import { BusFilterPills } from "./components/bus-filter-pills";
import { BusRouteCard } from "./components/bus-route-card";
import { BusSkeleton, BusError, BusEmpty } from "./components/bus-states";

export { BENTO_COLORS } from "./constants";
export { filterAndCountBusSchedules } from "./utils";
export { BusRouteCard } from "./components/bus-route-card";

export function BusScheduleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { role: userRole } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const [searchQuery, setSearchQuery] = useState("");
  const [directionFilter, setDirectionFilter] =
    useState<DirectionFilter>("ALL");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const { pinnedIds, togglePin } = usePinnedBusRoutes();

  const {
    data: schedules,
    isLoading,
    isError,
    error,
    refetch,
  } = useBusSchedules();

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowTick(new Date());
    }, 60_000);
    return () => clearInterval(intervalId);
  }, []);

  const hasCachedSchedules = Array.isArray(schedules) && schedules.length > 0;
  const showFullScreenError = isError && !hasCachedSchedules && !isLoading;
  const showList = !isLoading && !showFullScreenError;

  const { items: enrichedItems, counts } = useMemo(() => {
    return filterAndEnrichBusSchedules(
      schedules,
      directionFilter,
      searchQuery,
      pinnedIds,
      nowTick,
    );
  }, [schedules, directionFilter, searchQuery, pinnedIds, nowTick]);

  const nextDeparture = useMemo(() => {
    return findNextBusDeparture(schedules, nowTick);
  }, [schedules, nowTick]);

  const operatingDaysLabel = useMemo(() => {
    return summarizeFleetOperatingDays(schedules);
  }, [schedules]);

  const onRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're offline",
        text2: "Showing cached bus schedules.",
      });
      return;
    }
    setIsRefreshing(true);
    try {
      await refetch();
      setNowTick(new Date());
    } finally {
      setIsRefreshing(false);
    }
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

  const renderRouteCard: ListRenderItem<EnrichedBusScheduleItem> = useCallback(
    ({ item: entry }) => (
      <BusRouteCard
        enriched={entry}
        isNextDeparture={nextDeparture?.route.id === entry.item.id}
        searchQuery={searchQuery}
        onTogglePin={togglePin}
        onCallDriver={handleCallDriver}
        onCopyPhone={handleCopyPhone}
      />
    ),
    [
      nextDeparture?.route.id,
      searchQuery,
      togglePin,
      handleCallDriver,
      handleCopyPhone,
    ],
  );

  const listHeaderElement = useMemo(() => {
    if (!showList) {
      return null;
    }
    return (
      <View>
        <BusHeroCard
          counts={counts}
          nextDeparture={nextDeparture}
          operatingDaysLabel={operatingDaysLabel}
          onOpenTransportNotices={handleOpenTransportNotices}
        />
        <BusFilterPills
          directionFilter={directionFilter}
          onSelectDirection={setDirectionFilter}
          counts={counts}
        />
      </View>
    );
  }, [
    showList,
    counts,
    nextDeparture,
    operatingDaysLabel,
    handleOpenTransportNotices,
    directionFilter,
  ]);

  const listEmptyElement = useMemo(() => {
    if (isLoading) {
      return <BusSkeleton />;
    }
    if (showFullScreenError) {
      return (
        <BusError
          isOffline={isOffline}
          message={error?.message}
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    return (
      <BusEmpty
        hasFilters={
          directionFilter !== "ALL" || searchQuery.trim().length > 0
        }
        searchQuery={searchQuery}
        onReset={handleResetFilters}
      />
    );
  }, [
    isLoading,
    showFullScreenError,
    isOffline,
    error?.message,
    refetch,
    directionFilter,
    searchQuery,
    handleResetFilters,
  ]);

  return (
    <SafeAreaView style={styles.safeContainer} edges={["top"]}>
      <ExpoStatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.headerIconButton}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={colors.navyDeep} />
        </TouchableOpacity>

        <View style={styles.headerTitlesContainer}>
          <Text style={styles.screenTitle}>Bus Schedule</Text>
          <Text style={styles.screenSubtitle}>
            University Transport Network
          </Text>
        </View>

        {userRole === "ADMIN" ? (
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => router.push("/admin-bus-manage")}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Manage bus routes"
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={18} color={colors.navyDeep} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerPlaceholder} />
        )}
      </View>

      {/* Search Bar kept outside FlatList so keyboard stays focused while typing */}
      <View style={styles.searchOuterContainer}>
        <View style={styles.searchBarWrapper}>
          <Feather
            name="search"
            size={16}
            color={colors.slate500}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by stop, route, or bus number..."
            placeholderTextColor={colors.slate500}
            value={searchQuery}
            onChangeText={setSearchQuery}
            maxLength={BUS_SEARCH_MAX_LENGTH}
            returnKeyType="search"
            autoCorrect={false}
            accessible={true}
            accessibilityLabel="Search bus routes and stops"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              style={styles.clearSearchBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Feather name="x-circle" size={16} color={colors.slate500} />
            </TouchableOpacity>
          ) : null}
        </View>

        {isOffline ? (
          <View style={styles.offlineBanner}>
            <Feather
              name="wifi-off"
              size={14}
              color={colors.semantic.amber.darkText}
            />
            <Text style={styles.offlineBannerText}>
              You're offline. Showing cached bus schedules.
            </Text>
          </View>
        ) : isError && hasCachedSchedules ? (
          <View style={styles.refreshErrorBanner}>
            <Feather
              name="alert-circle"
              size={14}
              color={colors.semantic.red.deep}
            />
            <Text style={styles.refreshErrorText} numberOfLines={1}>
              Couldn't refresh schedules
            </Text>
            <TouchableOpacity
              onPress={() => {
                void refetch();
              }}
              style={styles.refreshRetryPill}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing bus schedules"
            >
              <Text style={styles.refreshRetryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <FlatList
        data={showList ? enrichedItems : []}
        keyExtractor={(entry) => entry.item.id}
        renderItem={renderRouteCard}
        ListHeaderComponent={listHeaderElement}
        ListEmptyComponent={listEmptyElement}
        removeClippedSubviews={Platform.OS === "android"}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom > 0 ? insets.bottom + 40 : 56 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.navyDeep]}
            tintColor={colors.navyDeep}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: colors.homeBackground,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: colors.homeBackground,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: BENTO_COLORS.pillRadius,
    backgroundColor: colors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BENTO_COLORS.shadow,
  },
  headerPlaceholder: {
    width: 44,
  },
  headerTitlesContainer: {
    flex: 1,
    marginLeft: 14,
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: colors.navyDeep,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    marginTop: 2,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  searchOuterContainer: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: colors.homeBackground,
  },
  searchBarWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.pillRadius,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BENTO_COLORS.shadow,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    color: colors.onSurface,
    padding: 0,
  },
  clearSearchBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.red.deep,
  },
  refreshRetryPill: {
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BENTO_COLORS.pillRadius,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.red.deep,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
});
