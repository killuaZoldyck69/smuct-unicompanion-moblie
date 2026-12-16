import React, { useCallback, useMemo } from "react";
import {
  FlatList,
  ListRenderItem,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";

import { BUS_SEARCH_MAX_LENGTH } from "@/features/bus/bus-logic";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { EnrichedBusScheduleItem } from "@/features/bus/types";
import { colors } from "@/theme/colors";
import { useBusScheduleController } from "./hooks/use-bus-schedule-controller";
import { BusHeroCard } from "./components/bus-hero-card";
import { BusFilterPills } from "./components/bus-filter-pills";
import { BusRouteCard } from "./components/bus-route-card";
import { BusEmpty, BusError, BusSkeleton } from "./components/bus-states";

const ICON_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;
const COMPACT_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 } as const;

export function BusScheduleScreen() {
  const insets = useSafeAreaInsets();
  const {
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
  } = useBusScheduleController();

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
    if (!showList) return null;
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
    setDirectionFilter,
  ]);

  const listEmptyElement = useMemo(() => {
    if (isLoading) return <BusSkeleton />;
    if (showFullScreenError) {
      return (
        <BusError
          isOffline={isOffline}
          message={errorMessage}
          onRetry={handleRetry}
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
    errorMessage,
    handleRetry,
    directionFilter,
    searchQuery,
    handleResetFilters,
  ]);

  return (
    <SafeAreaView style={styles.safeContainer} edges={["top", "left", "right"]}>
      {isFocused ? <ExpoStatusBar style="dark" /> : null}

      <View style={styles.header}>
        <BusPressable
          containerStyle={styles.headerIconClip}
          style={styles.headerIconButton}
          onPress={handleBack}
          hitSlop={ICON_HIT_SLOP}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={22} color={colors.navyDeep} />
        </BusPressable>

        <View style={styles.headerTitlesContainer}>
          <Text
            style={styles.screenTitle}
            accessibilityRole="header"
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            Bus Schedule
          </Text>
          <Text
            style={styles.screenSubtitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            University Transport Network
          </Text>
        </View>

        {userRole === "ADMIN" ? (
          <BusPressable
            containerStyle={styles.headerIconClip}
            style={styles.headerIconButton}
            onPress={handleOpenAdminManage}
            hitSlop={ICON_HIT_SLOP}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Manage bus routes"
          >
            <Feather name="edit-2" size={18} color={colors.navyDeep} />
          </BusPressable>
        ) : (
          <View style={styles.headerPlaceholder} />
        )}
      </View>

      {/* Kept outside FlatList so keyboard focus persists while typing */}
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
            <BusPressable
              containerStyle={styles.clearSearchClip}
              style={styles.clearSearchBtn}
              onPress={() => setSearchQuery("")}
              hitSlop={COMPACT_HIT_SLOP}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Feather name="x-circle" size={16} color={colors.slate500} />
            </BusPressable>
          ) : null}
        </View>

        {isOffline ? (
          <View
            style={styles.offlineBanner}
            accessible={true}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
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
          <View
            style={styles.refreshErrorBanner}
            accessible={true}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <Feather
              name="alert-circle"
              size={14}
              color={colors.semantic.red.deep}
            />
            <Text style={styles.refreshErrorText} numberOfLines={1}>
              Couldn't refresh schedules
            </Text>
            <BusPressable
              containerStyle={styles.refreshRetryClip}
              style={styles.refreshRetryPill}
              onPress={handleRetry}
              hitSlop={COMPACT_HIT_SLOP}
              rippleColor={colors.semantic.red.border}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing bus schedules"
            >
              <Text style={styles.refreshRetryText} maxFontSizeMultiplier={1.25}>
                Retry
              </Text>
            </BusPressable>
          </View>
        ) : null}
      </View>

      <FlatList
        data={showList ? enrichedItems : []}
        keyExtractor={(entry) => entry.item.id}
        renderItem={renderRouteCard}
        ListHeaderComponent={listHeaderElement}
        ListEmptyComponent={listEmptyElement}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        keyboardDismissMode="on-drag"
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
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
  headerIconClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BUS_UI_THEME.cardShadow,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerPlaceholder: {
    width: 46,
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
    includeFontPadding: false,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    marginTop: 2,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  searchOuterContainer: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: colors.homeBackground,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
  searchBarWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: BUS_UI_THEME.pillRadius,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BUS_UI_THEME.cardShadow,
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
  clearSearchClip: {
    borderRadius: 18,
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
  refreshRetryClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  refreshRetryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 36,
    justifyContent: "center",
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.red.deep,
    includeFontPadding: false,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
});
