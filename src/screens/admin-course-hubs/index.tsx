import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
  TouchableOpacity,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Redirect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Feather, Ionicons } from "@expo/vector-icons";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  HUB_MAX_ADMIN_PAGE,
  shouldRetryHubQuery,
} from "@/features/hubs/hub-core-logic";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import {
  fetchAdminCourseHubs,
  type AdminCourseHubEntry,
} from "@/services/admin-course-hubs";
import { CourseCard } from "@/screens/hubs/components/course-card";
import { CourseHubsSkeleton } from "@/screens/hubs/components/course-hubs-skeleton";
import { AdminCourseHubsHeader } from "./components/AdminCourseHubsHeader";
import { AdminCourseHubsFilterModal } from "./components/AdminCourseHubsFilterModal";

import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

export function AdminCourseHubsScreen() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, role, isPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = role === "ADMIN";

  // Search & Filter State
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "ARCHIVED">("ALL");
  const [department, setDepartment] = useState("ALL");
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  // Debounce search query by 300ms to prevent request flood while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Infinite Query with React Query for Lazy Loading & Infinite Scrolling
  const {
    data,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: ["adminCourseHubs", debouncedSearch, department, status],
    queryFn: ({ pageParam = 1, signal }) =>
      fetchAdminCourseHubs(
        {
          search: debouncedSearch,
          department,
          status,
          page: pageParam as number,
          limit: 15,
        },
        signal,
      ),
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasMore &&
      lastPage.pagination.page < HUB_MAX_ADMIN_PAGE
        ? lastPage.pagination.page + 1
        : undefined,
    initialPageParam: 1,
    enabled: isAuthenticated && isAdmin,
    staleTime: 30000,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });

  // Flatten paginated pages and deduplicate across page shifts
  const courseHubs = useMemo<AdminCourseHubEntry[]>(() => {
    if (!data?.pages) return [];
    const seen = new Set<string>();
    const entries: AdminCourseHubEntry[] = [];
    for (const page of data.pages) {
      for (const entry of page?.hubs ?? []) {
        if (!entry?.id || seen.has(entry.id)) continue;
        seen.add(entry.id);
        entries.push(entry);
      }
    }
    return entries;
  }, [data]);

  const errorBannerMessage = useMemo(() => {
    if (!isError) return null;
    return extractApiErrorMessage(
      error,
      "Unable to load university course hubs right now.",
      isOffline,
    );
  }, [isError, error, isOffline]);

  // Aggregate metadata from the first page response
  const firstPageMeta = data?.pages?.[0]?.meta;
  const totalActive = firstPageMeta?.totalActive ?? 0;
  const totalArchived = firstPageMeta?.totalArchived ?? 0;
  const availableDepartments = useMemo(() => {
    return firstPageMeta?.availableDepartments || [];
  }, [firstPageMeta]);

  // Reset all filters and search input
  const handleResetFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatus("ALL");
    setDepartment("ALL");
  }, []);

  const handleEndReached = useCallback(() => {
    if (
      !isOffline &&
      !isFetchNextPageError &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [isOffline, isFetchNextPageError, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderFooter = useCallback(() => {
    if (isFetchNextPageError) {
      return (
        <View style={styles.footerLoader}>
          <Text style={styles.footerLoaderText}>
            Could not load more course hubs.
          </Text>
          <TouchableOpacity
            style={styles.footerRetryBtn}
            onPress={() => void fetchNextPage()}
            hitSlop={8}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading more course hubs"
          >
            <Text style={styles.footerRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.navyDeep} />
        <Text style={styles.footerLoaderText}>Loading more course hubs...</Text>
      </View>
    );
  }, [isFetchNextPageError, isFetchingNextPage, fetchNextPage]);

  const renderAdminHubItem = useCallback(
    ({ item, index }: { item: AdminCourseHubEntry; index: number }) => (
      <CourseCard item={item} index={index} />
    ),
    [],
  );

  const adminHubKeyExtractor = useCallback(
    (item: AdminCourseHubEntry) => item.id,
    [],
  );

  if (!isPending && !isAdmin) {
    return <Redirect href="/(tabs)/hubs" />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ExpoStatusBar style="dark" />

      {/* 1. Header with Search Input & Filter Trigger */}
      <AdminCourseHubsHeader
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onClearSearch={() => setSearchInput("")}
        onOpenFilter={() => setIsFilterModalVisible(true)}
        status={status}
        onStatusReset={() => setStatus("ALL")}
        department={department}
        onDepartmentReset={() => setDepartment("ALL")}
      />

      {isOffline && (
        <View
          style={styles.offlineBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="wifi-off"
            size={14}
            color={colors.semantic.amber.darkText}
            importantForAccessibility="no"
          />
          <Text style={styles.offlineBannerText}>
            You are offline. Showing cached course hubs if available.
          </Text>
        </View>
      )}

      {isError && courseHubs.length > 0 && errorBannerMessage && (
        <View
          style={styles.refreshErrorBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.refreshErrorText} numberOfLines={2}>
            {errorBannerMessage}
          </Text>
          <TouchableOpacity
            onPress={() => void refetch()}
            hitSlop={10}
            activeOpacity={0.7}
            style={styles.inlineRetryBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading course hubs"
          >
            <Text style={styles.inlineRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 2. Main Course Hubs Stream */}
      {isLoading ? (
        <CourseHubsSkeleton />
      ) : isError && courseHubs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.errorIconBox}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={36}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {isOffline ? "You are offline" : "Could Not Load Course Hubs"}
          </Text>
          <Text style={styles.emptySubtitle}>{errorBannerMessage}</Text>
          <TouchableOpacity
            style={styles.resetAllBtn}
            onPress={() => void refetch()}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Try again loading course hubs"
          >
            <Feather
              name="refresh-cw"
              size={14}
              color={colors.white}
              style={{ marginRight: 6 }}
              importantForAccessibility="no"
            />
            <Text style={styles.resetAllBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : courseHubs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Ionicons name="search-outline" size={44} color={colors.slate400} />
          </View>
          <Text style={styles.emptyTitle}>
            {debouncedSearch || department !== "ALL" || status !== "ALL"
              ? "No Matching Course Hubs"
              : "No Course Hubs Available"}
          </Text>
          <Text style={styles.emptySubtitle}>
            {debouncedSearch
              ? `No course hubs found matching "${debouncedSearch}".`
              : department !== "ALL" || status !== "ALL"
              ? "No course hubs match your selected filters."
              : "There are currently no course hubs created in the university system."}
          </Text>

          {(debouncedSearch ||
            department !== "ALL" ||
            status !== "ALL") && (
            <TouchableOpacity
              style={styles.resetAllBtn}
              onPress={handleResetFilters}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reset all search filters"
            >
              <Feather
                name="rotate-ccw"
                size={14}
                color={colors.white}
                style={{ marginRight: 6 }}
                importantForAccessibility="no"
              />
              <Text style={styles.resetAllBtnText}>Reset All Filters</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={courseHubs}
          keyExtractor={adminHubKeyExtractor}
          renderItem={renderAdminHubItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 120, 140) },
          ]}
          showsVerticalScrollIndicator={false}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={renderFooter}
          removeClippedSubviews={Platform.OS === "android"}
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={10}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
        />
      )}

      {/* 3. Filter Modal (Department and Active/Archived Status) */}
      <AdminCourseHubsFilterModal
        isVisible={isFilterModalVisible}
        onClose={() => setIsFilterModalVisible(false)}
        status={status}
        onStatusChange={setStatus}
        department={department}
        onDepartmentChange={setDepartment}
        availableDepartments={availableDepartments}
        totalActive={totalActive}
        totalArchived={totalArchived}
        onReset={() => {
          setStatus("ALL");
          setDepartment("ALL");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.homeBackground,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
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
    justifyContent: "space-between",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 8,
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
    color: colors.semantic.red.darkText,
  },
  inlineRetryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.semantic.red.accent,
  },
  inlineRetryText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.white,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerLoaderText: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
  },
  footerRetryBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 9999,
    backgroundColor: colors.navyDeep,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.white,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 40,
    paddingBottom: 120,
  },
  emptyIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  errorIconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  resetAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.navyDeep,
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: 9999,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  resetAllBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});

