import React, { useCallback, useMemo } from "react";
import {
  FlatList,
  ListRenderItem,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";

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

const BUS_HEADER_IMAGE = require("@/assets/header-bg-images/bus-schedule.png");
const COMPACT_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 } as const;

export function BusScheduleScreen() {
  const insets = useSafeAreaInsets();
  const {
    userRole,
    isFocused,
    isOffline,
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
        onTogglePin={togglePin}
        onCallDriver={handleCallDriver}
        onCopyPhone={handleCopyPhone}
      />
    ),
    [nextDeparture?.route.id, togglePin, handleCallDriver, handleCopyPhone],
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
          onManageFleet={
            userRole === "ADMIN" ? handleOpenAdminManage : undefined
          }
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
    userRole,
    handleOpenAdminManage,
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
        hasFilters={directionFilter !== "ALL"}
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
    handleResetFilters,
  ]);

  const showStatusBanner = isOffline || (isError && hasCachedSchedules);

  return (
    <SafeAreaView style={styles.safeContainer} edges={["top", "left", "right"]}>
      {isFocused ? <ExpoStatusBar style="dark" /> : null}

      <View style={styles.header}>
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

        <View
          style={styles.headerIllustrationWrap}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessible={false}
        >
          <Image
            source={BUS_HEADER_IMAGE}
            style={styles.headerIllustration}
            contentFit="contain"
            accessible={false}
          />
        </View>
      </View>

      {showStatusBanner ? (
        <View style={styles.bannerContainer}>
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
          ) : (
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
                <Text
                  style={styles.refreshRetryText}
                  maxFontSizeMultiplier={1.25}
                >
                  Retry
                </Text>
              </BusPressable>
            </View>
          )}
        </View>
      ) : null}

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
          {
            paddingBottom:
              72 + (insets.bottom > 0 ? insets.bottom + 16 : 24) + 24,
          },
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
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: colors.homeBackground,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
  headerTitlesContainer: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  headerIllustrationWrap: {
    width: 112,
    height: 68,
    overflow: "hidden",
    alignItems: "flex-end",
    justifyContent: "center",
    flexShrink: 0,
  },
  headerIllustration: {
    width: 112,
    height: 68,
    opacity: 0.92,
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
  bannerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    backgroundColor: colors.homeBackground,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
    paddingTop: 6,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
});
