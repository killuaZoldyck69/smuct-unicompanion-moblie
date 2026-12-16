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
import type { AdminBusStatusFilter } from "@/features/bus/bus-admin-logic";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { BusDirectionFilter, BusScheduleItem } from "@/features/bus/types";
import { colors } from "@/theme/colors";
import { useAdminBusController } from "./hooks/use-admin-bus-controller";
import { AdminBusSummary } from "./components/admin-bus-summary";
import { AdminBusCard } from "./components/admin-bus-card";
import { BusFormModal } from "./components/bus-form-modal";
import { BusDeleteModal } from "./components/bus-delete-modal";

const STATUS_OPTIONS: readonly { key: AdminBusStatusFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "PAUSED", label: "Paused" },
];

const DIRECTION_OPTIONS: readonly { key: BusDirectionFilter; label: string }[] = [
  { key: "ALL", label: "All Directions" },
  { key: "TO_CAMPUS", label: "To Campus" },
  { key: "FROM_CAMPUS", label: "From Campus" },
];

const COMPACT_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 } as const;
const ICON_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;
const PILL_HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 } as const;

const AdminBusSkeleton = React.memo(function AdminBusSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <View style={styles.skeletonHero} />
      <View style={styles.skeletonFilterRow}>
        <View style={styles.skeletonFilterPill} />
        <View style={styles.skeletonFilterPill} />
        <View style={styles.skeletonFilterPill} />
      </View>
      <View style={styles.skeletonFilterRow}>
        <View style={styles.skeletonFilterPillWide} />
        <View style={styles.skeletonFilterPill} />
        <View style={styles.skeletonFilterPillWide} />
      </View>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[styles.skeletonCard, index > 0 && styles.skeletonCardSpaced]}
        >
          <View style={styles.skeletonPillRow}>
            <View style={styles.skeletonBadge} />
            <View style={styles.skeletonBadge} />
            <View style={styles.skeletonBadgeSmall} />
          </View>
          <View style={styles.skeletonHeaderRow}>
            <View style={styles.skeletonTitleCol}>
              <View style={styles.skeletonTitleBar} />
              <View style={styles.skeletonSubBar} />
            </View>
            <View style={styles.skeletonTimeBox} />
          </View>
          <View style={styles.skeletonActionBar} />
        </View>
      ))}
    </View>
  );
});

export function AdminBusManageScreen() {
  const insets = useSafeAreaInsets();
  const {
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
    isSubmittingForm,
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
  } = useAdminBusController();

  const renderBusCard: ListRenderItem<BusScheduleItem> = useCallback(
    ({ item }) => (
      <AdminBusCard
        item={item}
        isToggling={togglingId === item.id}
        isOffline={isOffline}
        onEdit={handleOpenEdit}
        onToggleActive={(target) => {
          void handleToggleActive(target);
        }}
        onDelete={setDeletingRoute}
      />
    ),
    [togglingId, isOffline, handleOpenEdit, handleToggleActive, setDeletingRoute],
  );

  const listHeaderElement = useMemo(() => {
    if (!showList) return null;
    return (
      <View>
        <AdminBusSummary
          stats={stats}
          isOffline={isOffline}
          isFleetFull={isFleetFull}
          onAddRoute={handleOpenCreate}
        />

        <View style={styles.filterGroup}>
          <View style={styles.filterRow} accessibilityRole="tablist">
            {STATUS_OPTIONS.map((opt) => {
              const selected = statusFilter === opt.key;
              const count =
                opt.key === "ALL"
                  ? stats.total
                  : opt.key === "ACTIVE"
                    ? stats.active
                    : stats.paused;
              return (
                <BusPressable
                  key={opt.key}
                  containerStyle={[
                    styles.filterPillClip,
                    selected && styles.filterPillClipActive,
                  ]}
                  style={styles.filterPill}
                  onPress={() => setStatusFilter(opt.key)}
                  hitSlop={PILL_HIT_SLOP}
                  rippleColor={
                    selected ? colors.whiteAlpha20 : colors.navyAlpha08
                  }
                  accessible={true}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${opt.label} routes (${count})`}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      selected && styles.filterPillTextActive,
                    ]}
                    maxFontSizeMultiplier={1.25}
                  >
                    {opt.label} ({count})
                  </Text>
                </BusPressable>
              );
            })}
          </View>

          <View style={styles.filterRow} accessibilityRole="tablist">
            {DIRECTION_OPTIONS.map((opt) => {
              const selected = directionFilter === opt.key;
              return (
                <BusPressable
                  key={opt.key}
                  containerStyle={[
                    styles.filterPillClip,
                    selected && styles.filterPillClipActive,
                  ]}
                  style={styles.filterPill}
                  onPress={() => setDirectionFilter(opt.key)}
                  hitSlop={PILL_HIT_SLOP}
                  rippleColor={
                    selected ? colors.whiteAlpha20 : colors.navyAlpha08
                  }
                  accessible={true}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={opt.label}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      selected && styles.filterPillTextActive,
                    ]}
                    maxFontSizeMultiplier={1.25}
                  >
                    {opt.label}
                  </Text>
                </BusPressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  }, [
    showList,
    stats,
    isOffline,
    isFleetFull,
    handleOpenCreate,
    statusFilter,
    setStatusFilter,
    directionFilter,
    setDirectionFilter,
  ]);

  const listEmptyElement = useMemo(() => {
    if (isLoading) return <AdminBusSkeleton />;

    if (showFullScreenError) {
      return (
        <View style={styles.centerStateCard}>
          <Feather
            name={isOffline ? "wifi-off" : "alert-circle"}
            size={32}
            color={
              isOffline
                ? colors.semantic.amber.accent
                : colors.semantic.red.accent
            }
          />
          <Text style={styles.centerStateTitle} accessibilityRole="header">
            {isOffline ? "You're Offline" : "Failed to Load Fleet"}
          </Text>
          <Text style={styles.centerStateDesc}>
            {isOffline
              ? "Reconnect to manage or create bus routes."
              : errorMessage}
          </Text>
          <BusPressable
            containerStyle={styles.primaryStateBtnClip}
            style={styles.primaryStateBtn}
            onPress={handleRetry}
            rippleColor={colors.whiteAlpha20}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading bus fleet"
          >
            <Text
              style={styles.primaryStateBtnText}
              maxFontSizeMultiplier={1.25}
            >
              Try Again
            </Text>
          </BusPressable>
        </View>
      );
    }

    return (
      <View style={styles.centerStateCard}>
        <Feather name="truck" size={34} color={colors.slate500} />
        <Text style={styles.centerStateTitle} accessibilityRole="header">
          {hasActiveFilters
            ? "No Matching Bus Routes"
            : "No Bus Routes Created Yet"}
        </Text>
        <Text style={styles.centerStateDesc}>
          {hasActiveFilters
            ? "Try clearing your search or status filters."
            : "Add your first campus bus route so students and teachers can view live timings."}
        </Text>
        {hasActiveFilters ? (
          <BusPressable
            containerStyle={styles.primaryStateBtnClip}
            style={styles.primaryStateBtn}
            onPress={handleResetFilters}
            rippleColor={colors.whiteAlpha20}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
          >
            <Text
              style={styles.primaryStateBtnText}
              maxFontSizeMultiplier={1.25}
            >
              Reset Filters
            </Text>
          </BusPressable>
        ) : (
          <BusPressable
            containerStyle={[
              styles.primaryStateBtnClip,
              (isOffline || isFleetFull) && styles.disabledStateBtn,
            ]}
            style={styles.primaryStateBtn}
            onPress={handleOpenCreate}
            disabled={isOffline || isFleetFull}
            rippleColor={colors.whiteAlpha20}
            accessible={true}
            accessibilityRole="button"
            accessibilityState={{ disabled: isOffline || isFleetFull }}
            accessibilityLabel="Add first bus route"
          >
            <Text
              style={styles.primaryStateBtnText}
              maxFontSizeMultiplier={1.25}
            >
              Add First Route
            </Text>
          </BusPressable>
        )}
      </View>
    );
  }, [
    isLoading,
    showFullScreenError,
    isOffline,
    isFleetFull,
    errorMessage,
    handleRetry,
    hasActiveFilters,
    handleResetFilters,
    handleOpenCreate,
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

        <View style={styles.headerTitles}>
          <Text
            style={styles.screenTitle}
            accessibilityRole="header"
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            Manage Bus Fleet
          </Text>
          <Text
            style={styles.screenSubtitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            Create, edit, pause & reorder stops
          </Text>
        </View>

        <BusPressable
          containerStyle={[
            styles.headerIconClip,
            (isOffline || isFleetFull) && styles.headerIconDisabled,
          ]}
          style={styles.headerIconButton}
          onPress={handleOpenCreate}
          disabled={isOffline || isFleetFull}
          hitSlop={ICON_HIT_SLOP}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isOffline || isFleetFull }}
          accessibilityLabel="Add new bus route"
        >
          <Feather name="plus" size={20} color={colors.navyDeep} />
        </BusPressable>
      </View>

      <View style={styles.searchOuter}>
        <View style={styles.searchWrapper}>
          <Feather
            name="search"
            size={16}
            color={colors.slate500}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search route, stop, bus #, or driver..."
            placeholderTextColor={colors.slate500}
            value={searchQuery}
            onChangeText={setSearchQuery}
            maxLength={BUS_SEARCH_MAX_LENGTH}
            returnKeyType="search"
            autoCorrect={false}
            accessible={true}
            accessibilityLabel="Search admin bus routes"
          />
          {searchQuery.length > 0 ? (
            <BusPressable
              containerStyle={styles.clearBtnClip}
              style={styles.clearBtn}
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
              You're offline. Editing routes requires an internet connection.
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
              Couldn't refresh fleet list
            </Text>
            <BusPressable
              containerStyle={styles.refreshRetryClip}
              style={styles.refreshRetryPill}
              onPress={handleRetry}
              hitSlop={COMPACT_HIT_SLOP}
              rippleColor={colors.semantic.red.border}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing bus fleet"
            >
              <Text style={styles.refreshRetryText} maxFontSizeMultiplier={1.25}>
                Retry
              </Text>
            </BusPressable>
          </View>
        ) : null}
      </View>

      <FlatList
        data={showList ? filteredItems : []}
        keyExtractor={(item) => item.id}
        renderItem={renderBusCard}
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

      <BusFormModal
        visible={isFormOpen}
        editingRoute={editingRoute}
        isSubmitting={isSubmittingForm}
        isOffline={isOffline}
        onClose={handleCloseForm}
        onSubmitCreate={handleCreateRoute}
        onSubmitUpdate={handleUpdateRoute}
      />

      <BusDeleteModal
        route={deletingRoute}
        isDeleting={isDeleting}
        isOffline={isOffline}
        onCancel={() => setDeletingRoute(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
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
  headerIconDisabled: {
    opacity: 0.5,
  },
  headerTitles: {
    flex: 1,
    marginHorizontal: 14,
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
    lineHeight: 18,
    letterSpacing: -0.1,
    color: colors.slate500,
    marginTop: 2,
    fontWeight: "500",
    includeFontPadding: false,
  },
  searchOuter: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
    width: "100%",
    maxWidth: BUS_UI_THEME.tabletMaxWidth,
    alignSelf: "center",
  },
  searchWrapper: {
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
  clearBtnClip: {
    borderRadius: 18,
  },
  clearBtn: {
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
  filterGroup: {
    gap: 8,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterPillClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  filterPillClipActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  filterPill: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
  },
  filterPillText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  centerStateCard: {
    backgroundColor: colors.white,
    borderRadius: BUS_UI_THEME.cardRadius,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BUS_UI_THEME.cardShadow,
  },
  centerStateTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.onSurface,
    marginTop: 12,
    marginBottom: 6,
    textAlign: "center",
  },
  centerStateDesc: {
    fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
  },
  primaryStateBtnClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.navyDeep,
  },
  primaryStateBtn: {
    paddingHorizontal: 24,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  disabledStateBtn: {
    opacity: 0.5,
  },
  primaryStateBtnText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  skeletonWrap: {
    paddingVertical: 4,
  },
  skeletonHero: {
    height: 224,
    borderRadius: 28,
    backgroundColor: colors.slate200,
    marginBottom: 16,
  },
  skeletonFilterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  skeletonFilterPill: {
    width: 86,
    height: 44,
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.slate100,
  },
  skeletonFilterPillWide: {
    width: 118,
    height: 44,
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.slate100,
  },
  skeletonCard: {
    backgroundColor: colors.white,
    borderRadius: BUS_UI_THEME.cardRadius,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginTop: 8,
  },
  skeletonCardSpaced: {
    marginTop: 14,
  },
  skeletonPillRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 12,
  },
  skeletonBadge: {
    width: 72,
    height: 22,
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.slate100,
  },
  skeletonBadgeSmall: {
    width: 56,
    height: 22,
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.slate100,
  },
  skeletonHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  skeletonTitleCol: {
    flex: 1,
    marginRight: 16,
  },
  skeletonTitleBar: {
    width: "72%",
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.slate200,
    marginBottom: 8,
  },
  skeletonSubBar: {
    width: "46%",
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.slate100,
  },
  skeletonTimeBox: {
    width: 76,
    height: 30,
    borderRadius: 12,
    backgroundColor: colors.slate100,
  },
  skeletonActionBar: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.slate100,
  },
});
