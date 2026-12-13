import React, { useCallback, useMemo, useState } from "react";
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
  ActivityIndicator,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  useBusSchedules,
  useCreateBusSchedule,
  useDeleteBusSchedule,
  useUpdateBusSchedule,
} from "@/features/bus/useBusSchedules";
import { BUS_SEARCH_MAX_LENGTH } from "@/features/bus/bus-logic";
import {
  AdminBusStatusFilter,
  extractBusApiErrorMessage,
  filterAdminBusSchedules,
} from "@/features/bus/bus-admin-logic";
import type {
  BusDirectionFilter,
  BusScheduleItem,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "@/features/bus/types";
import { colors } from "@/theme/colors";
import { ADMIN_BUS_THEME, fontFamily, titleFontFamily } from "./constants";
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

export function AdminBusManageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();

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

  const {
    data: schedules,
    isLoading,
    isError,
    error,
    refetch,
  } = useBusSchedules({ includeInactive: true });

  const createMutation = useCreateBusSchedule();
  const updateMutation = useUpdateBusSchedule();
  const deleteMutation = useDeleteBusSchedule();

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

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    directionFilter !== "ALL" ||
    searchQuery.trim().length > 0;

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
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [isOffline, refetch]);

  const handleOpenCreate = useCallback(() => {
    setEditingRoute(null);
    setIsFormOpen(true);
  }, []);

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
      try {
        await createMutation.mutateAsync(payload);
        handleCloseForm();
        Toast.show({
          type: "success",
          text1: "Bus route created",
          text2: payload.route,
        });
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Could not create route",
          text2: extractBusApiErrorMessage(err),
        });
      }
    },
    [createMutation, handleCloseForm],
  );

  const handleUpdateRoute = useCallback(
    async (id: string, payload: UpdateBusScheduleInput) => {
      try {
        await updateMutation.mutateAsync({ id, data: payload });
        handleCloseForm();
        Toast.show({
          type: "success",
          text1: "Bus route updated",
        });
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Could not update route",
          text2: extractBusApiErrorMessage(err),
        });
      }
    },
    [updateMutation, handleCloseForm],
  );

  const handleToggleActive = useCallback(
    async (item: BusScheduleItem) => {
      if (togglingId || isOffline) {
        return;
      }
      setTogglingId(item.id);
      try {
        await updateMutation.mutateAsync({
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
          text2: extractBusApiErrorMessage(err),
        });
      } finally {
        setTogglingId(null);
      }
    },
    [togglingId, isOffline, updateMutation],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingRoute || deleteMutation.isPending || isOffline) {
      return;
    }
    const target = deletingRoute;
    try {
      await deleteMutation.mutateAsync(target.id);
      setDeletingRoute(null);
      Toast.show({
        type: "success",
        text1: "Bus route deleted",
        text2: target.route,
      });
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Delete failed",
        text2: extractBusApiErrorMessage(err),
      });
    }
  }, [deletingRoute, deleteMutation, isOffline]);

  const handleResetFilters = useCallback(() => {
    setStatusFilter("ALL");
    setDirectionFilter("ALL");
    setSearchQuery("");
  }, []);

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
    [togglingId, isOffline, handleOpenEdit, handleToggleActive],
  );

  const listHeaderElement = useMemo(() => {
    if (!showList) {
      return null;
    }
    return (
      <View>
        <AdminBusSummary
          stats={stats}
          isOffline={isOffline}
          onAddRoute={handleOpenCreate}
        />

        {/* Status Pills */}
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
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.filterPill, selected && styles.filterPillActive]}
                  onPress={() => setStatusFilter(opt.key)}
                  activeOpacity={0.8}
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
                    maxFontSizeMultiplier={1.35}
                  >
                    {opt.label} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.filterRow} accessibilityRole="tablist">
            {DIRECTION_OPTIONS.map((opt) => {
              const selected = directionFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.filterPill, selected && styles.filterPillActive]}
                  onPress={() => setDirectionFilter(opt.key)}
                  activeOpacity={0.8}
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
                    maxFontSizeMultiplier={1.35}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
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
    handleOpenCreate,
    statusFilter,
    directionFilter,
  ]);

  const listEmptyElement = useMemo(() => {
    if (isLoading) {
      return (
        <View style={styles.centerStateCard}>
          <ActivityIndicator size="large" color={colors.navyDeep} />
          <Text style={styles.centerStateDesc}>Loading fleet schedules...</Text>
        </View>
      );
    }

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
          <Text style={styles.centerStateTitle}>
            {isOffline ? "You're Offline" : "Failed to Load Fleet"}
          </Text>
          <Text style={styles.centerStateDesc}>
            {isOffline
              ? "Reconnect to manage or create bus routes."
              : error?.message || "Unable to load bus fleet schedules."}
          </Text>
          <TouchableOpacity
            style={styles.primaryStateBtn}
            onPress={() => {
              void refetch();
            }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading bus fleet"
          >
            <Text style={styles.primaryStateBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.centerStateCard}>
        <Feather name="truck" size={34} color={colors.slate400} />
        <Text style={styles.centerStateTitle}>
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
          <TouchableOpacity
            style={styles.primaryStateBtn}
            onPress={handleResetFilters}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
          >
            <Text style={styles.primaryStateBtnText}>Reset Filters</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.primaryStateBtn,
              isOffline && styles.disabledStateBtn,
            ]}
            onPress={handleOpenCreate}
            disabled={isOffline}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Add first bus route"
          >
            <Text style={styles.primaryStateBtnText}>Add First Route</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }, [
    isLoading,
    showFullScreenError,
    isOffline,
    error?.message,
    refetch,
    hasActiveFilters,
    handleResetFilters,
    handleOpenCreate,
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

        <View style={styles.headerTitles}>
          <Text style={styles.screenTitle}>Manage Bus Fleet</Text>
          <Text style={styles.screenSubtitle}>
            Create, edit, pause & reorder stops
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleOpenCreate}
          disabled={isOffline}
          style={[
            styles.headerIconButton,
            isOffline && styles.headerIconDisabled,
          ]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Add new bus route"
          activeOpacity={0.7}
        >
          <Feather name="plus" size={20} color={colors.navyDeep} />
        </TouchableOpacity>
      </View>

      {/* Search Bar & Banners above FlatList */}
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
            autoCorrect={false}
            accessible={true}
            accessibilityLabel="Search admin bus routes"
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              style={styles.clearBtn}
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
              You're offline. Editing routes requires an internet connection.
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
              Couldn't refresh fleet list
            </Text>
            <TouchableOpacity
              onPress={() => {
                void refetch();
              }}
              style={styles.refreshRetryPill}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing bus fleet"
            >
              <Text style={styles.refreshRetryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <FlatList
        data={showList ? filteredItems : []}
        keyExtractor={(item) => item.id}
        renderItem={renderBusCard}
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

      <BusFormModal
        visible={isFormOpen}
        editingRoute={editingRoute}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        isOffline={isOffline}
        onClose={handleCloseForm}
        onSubmitCreate={handleCreateRoute}
        onSubmitUpdate={handleUpdateRoute}
      />

      <BusDeleteModal
        route={deletingRoute}
        isDeleting={deleteMutation.isPending}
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
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    backgroundColor: colors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...ADMIN_BUS_THEME.cardShadow,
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
    fontSize: 22,
    fontWeight: "800",
    color: colors.navyDeep,
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
    fontWeight: "500",
  },
  searchOuter: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...ADMIN_BUS_THEME.cardShadow,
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
  refreshRetryPill: {
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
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
  filterGroup: {
    gap: 8,
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterPill: {
    backgroundColor: colors.white,
    paddingHorizontal: 13,
    minHeight: 38,
    justifyContent: "center",
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  filterPillActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  filterPillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate600,
  },
  filterPillTextActive: {
    color: colors.white,
  },
  centerStateCard: {
    backgroundColor: colors.white,
    borderRadius: ADMIN_BUS_THEME.cardRadius,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...ADMIN_BUS_THEME.cardShadow,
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
  primaryStateBtn: {
    backgroundColor: colors.navyDeep,
    paddingHorizontal: 22,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: ADMIN_BUS_THEME.pillRadius,
  },
  disabledStateBtn: {
    opacity: 0.5,
  },
  primaryStateBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
