import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import {
  FIELD_LIMITS,
  deduplicateFieldBookingsById,
  extractFieldBookingErrorMessage,
} from "@/features/field-booking/field-logic";
import {
  fieldKeys,
  useInfiniteAllFieldBookingsAdmin,
} from "@/features/field-booking/useFieldBooking";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type {
  BookingCountsSummary,
  FieldBookingItem,
} from "@/services/field-service";
import { useDebounce } from "../../hooks/use-debounce";
import { FIELD_THEME } from "../../constants";
import { BookingSkeletonList } from "../booking-skeleton";
import { FieldListFooter, FieldStatusBanners } from "../field-status-banners";
import { AdminBookingCard } from "./admin-booking-card";
import { AdminFilterModal, type FilterStatus } from "./admin-filter-modal";

interface AdminRequestsViewProps {
  onApprove: (item: FieldBookingItem) => void;
  onReject: (item: FieldBookingItem) => void;
  onDelete: (item: FieldBookingItem) => void;
  onViewProfile: (item: FieldBookingItem) => void;
  updatingId: string | null;
  updatingAction?: "APPROVE" | "REJECT" | null;
  deletingId: string | null;
  countsData?: BookingCountsSummary;
  onRefresh?: () => Promise<void> | void;
  isOffline?: boolean;
  contentBottomPadding: number;
}

function formatFilterChipCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export const AdminRequestsView = memo(function AdminRequestsView({
  onApprove,
  onReject,
  onDelete,
  onViewProfile,
  updatingId,
  updatingAction = null,
  deletingId,
  countsData,
  onRefresh,
  isOffline: propIsOffline,
  contentBottomPadding,
}: AdminRequestsViewProps) {
  const queryClient = useQueryClient();
  const { isOffline: netOffline } = useNetworkStatus();
  const isOffline = propIsOffline ?? netOffline;

  const [activeFilter, setActiveFilter] = useState<FilterStatus>("PENDING");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const flatListRef = useRef<FlatList<FieldBookingItem>>(null);
  const refreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const debouncedSearch = useDebounce(searchQuery, 300);
  const cleanDebouncedSearch = searchQuery.trim() ? debouncedSearch.trim() : "";

  useEffect(() => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [activeFilter, cleanDebouncedSearch]);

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
  } = useInfiniteAllFieldBookingsAdmin({
    status: activeFilter === "ALL" ? undefined : activeFilter,
    search: cleanDebouncedSearch || undefined,
    limit: FIELD_LIMITS.pageSize,
  });

  const bookings = useMemo(() => {
    if (!data?.pages) return [];
    return deduplicateFieldBookingsById(
      data.pages.flatMap((page) => page.data),
    );
  }, [data?.pages]);

  const hasResolvedCounts = Boolean(
    data?.pages?.[0]?.meta?.counts || countsData || !isLoading,
  );

  const counts = useMemo(() => {
    const metaCounts = data?.pages?.[0]?.meta?.counts ?? countsData;
    if (metaCounts) {
      return metaCounts;
    }
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    bookings.forEach((b) => {
      const s = (b.status || "").trim().toUpperCase();
      if (s === "PENDING") pending++;
      else if (s === "APPROVED") approved++;
      else if (s === "REJECTED") rejected++;
    });
    return {
      all: bookings.length,
      pending,
      approved,
      rejected,
    };
  }, [data?.pages, countsData, bookings]);

  const handleManualRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setIsManualRefreshing(true);
    try {
      await Promise.allSettled([
        refetch(),
        onRefresh
          ? Promise.resolve(onRefresh())
          : queryClient.invalidateQueries({ queryKey: fieldKeys.counts() }),
      ]);
    } finally {
      refreshingRef.current = false;
      if (isMountedRef.current) {
        setIsManualRefreshing(false);
      }
    }
  }, [refetch, onRefresh, queryClient]);

  const handleEndReached = useCallback(() => {
    if (
      !isOffline &&
      !refreshingRef.current &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    ) {
      void fetchNextPage();
    }
  }, [
    isOffline,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  const handleRetryNextPage = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const handleRetryInitial = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  const handleOpenFilter = useCallback(() => {
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilter = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleResetFilter = useCallback(() => {
    setActiveFilter("ALL");
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FieldBookingItem }) => (
      <AdminBookingCard
        item={item}
        onApprove={onApprove}
        onReject={onReject}
        onDelete={onDelete}
        onViewProfile={onViewProfile}
        isUpdatingStatus={updatingId === item.id}
        updatingAction={updatingId === item.id ? updatingAction : null}
        isDeleting={deletingId === item.id}
      />
    ),
    [
      onApprove,
      onReject,
      onDelete,
      onViewProfile,
      updatingId,
      updatingAction,
      deletingId,
    ],
  );

  const keyExtractor = useCallback((item: FieldBookingItem) => item.id, []);

  const listFooterElement = useMemo(
    () => (
      <FieldListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={Boolean(hasNextPage)}
        itemCount={bookings.length}
        onRetryNextPage={handleRetryNextPage}
      />
    ),
    [
      isFetchingNextPage,
      isFetchNextPageError,
      hasNextPage,
      bookings.length,
      handleRetryNextPage,
    ],
  );

  const listEmptyElement = useMemo(
    () => (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <Feather
            name={
              cleanDebouncedSearch
                ? "search"
                : activeFilter === "PENDING"
                  ? "check-circle"
                  : "inbox"
            }
            size={28}
            color={
              cleanDebouncedSearch
                ? FIELD_THEME.slate
                : activeFilter === "PENDING"
                  ? FIELD_THEME.emerald
                  : FIELD_THEME.slate
            }
          />
        </View>
        <Text style={styles.emptyTitle}>
          {cleanDebouncedSearch
            ? "No Matching Requests"
            : activeFilter === "PENDING"
              ? "All Requests Reviewed"
              : "No Bookings Found"}
        </Text>
        <Text style={styles.emptySubtitle}>
          {cleanDebouncedSearch
            ? "No requests match your search query. Try different keywords or clear search."
            : activeFilter === "PENDING"
              ? "There are no pending ground reservation requests waiting for approval."
              : `There are currently no ${activeFilter.toLowerCase()} booking records.`}
        </Text>
        {cleanDebouncedSearch ? (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleClearSearch}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Clear search query"
          >
            <Text style={styles.retryButtonText}>Clear Search</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    ),
    [cleanDebouncedSearch, activeFilter, handleClearSearch],
  );

  const errorMessage = extractFieldBookingErrorMessage(
    error,
    "Please check your connection and privileges.",
  );
  const isOfflineEmpty = isOffline && !isLoading && !data;
  const readableFilterLabel =
    activeFilter === "PENDING"
      ? "Pending"
      : activeFilter === "APPROVED"
        ? "Approved"
        : activeFilter === "REJECTED"
          ? "Rejected"
          : "All";
  const activeFilterCountText = hasResolvedCounts
    ? ` (${formatFilterChipCount(
        activeFilter === "PENDING"
          ? counts.pending
          : activeFilter === "APPROVED"
            ? counts.approved
            : counts.rejected,
      )})`
    : "";

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Feather
            name="search"
            size={16}
            color={FIELD_THEME.slate}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search reserver, ID or event..."
            placeholderTextColor={FIELD_THEME.slateLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            maxLength={FIELD_LIMITS.searchMax}
            returnKeyType="search"
            autoCorrect={false}
            accessible={true}
            accessibilityLabel="Search field booking requests by reserver, ID, or event"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={handleClearSearch}
              hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search query"
            >
              <Feather
                name="x-circle"
                size={16}
                color={FIELD_THEME.slateLight}
              />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterIconButton,
            activeFilter !== "ALL" && styles.filterIconButtonActive,
          ]}
          onPress={handleOpenFilter}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Filter requests. Currently filtered by ${readableFilterLabel}`}
        >
          <Feather
            name="filter"
            size={17}
            color={activeFilter !== "ALL" ? FIELD_THEME.white : FIELD_THEME.navy}
          />
          {activeFilter !== "ALL" && (
            <View style={styles.filterBadgeDot} />
          )}
        </TouchableOpacity>
      </View>

      {activeFilter !== "ALL" && (
        <View style={styles.activeFilterRow}>
          <View style={styles.activeFilterChip}>
            <Text style={styles.activeFilterLabel}>
              Filter:{" "}
              <Text style={styles.activeFilterValue}>
                {`${readableFilterLabel}${activeFilterCountText}`}
              </Text>
            </Text>
            <TouchableOpacity
              onPress={handleResetFilter}
              hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              style={styles.clearFilterCross}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reset filter to all requests"
            >
              <Feather name="x" size={12.5} color={FIELD_THEME.slate} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FieldStatusBanners
        isOffline={false}
        hasCachedError={!isOffline && isError && bookings.length > 0}
        errorMessage={errorMessage}
        onRetry={handleManualRefresh}
      />

      {isLoading ? (
        <BookingSkeletonList />
      ) : isOfflineEmpty ? (
        <View style={styles.emptyContainer}>
          <Feather name="wifi-off" size={36} color={FIELD_THEME.slate} />
          <Text style={styles.emptyTitle}>You&apos;re offline</Text>
          <Text style={styles.emptySubtitle}>
            Reconnect to the internet to load booking requests.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetryInitial}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading booking requests"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isError && bookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="alert-circle" size={36} color={FIELD_THEME.rose} />
          <Text style={styles.emptyTitle}>Unable to load booking requests</Text>
          <Text style={styles.emptySubtitle}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleRetryInitial}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading booking requests"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={bookings}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: contentBottomPadding },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={listFooterElement}
          ListEmptyComponent={listEmptyElement}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing && !isFetchingNextPage}
              onRefresh={handleManualRefresh}
              colors={[FIELD_THEME.navy]}
              tintColor={FIELD_THEME.navy}
            />
          }
        />
      )}

      <AdminFilterModal
        visible={isFilterModalOpen}
        onClose={handleCloseFilter}
        activeFilter={activeFilter}
        onApplyFilter={setActiveFilter}
        counts={counts}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FIELD_THEME.canvas,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 8,
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    minHeight: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: FIELD_THEME.navy,
  },
  filterIconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: FIELD_THEME.card,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  filterIconButtonActive: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
  },
  filterBadgeDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: FIELD_THEME.amber,
    borderWidth: 1,
    borderColor: FIELD_THEME.navy,
  },
  activeFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  activeFilterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.card,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    gap: 6,
  },
  activeFilterLabel: {
    fontSize: 12,
    color: FIELD_THEME.slate,
    fontWeight: "600",
  },
  activeFilterValue: {
    color: FIELD_THEME.navy,
    fontWeight: "800",
  },
  clearFilterCross: {
    padding: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    marginBottom: 6,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: FIELD_THEME.slate,
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 290,
  },
  retryButton: {
    marginTop: 16,
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: FIELD_THEME.navy,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
