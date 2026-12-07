import React, { useCallback } from "react";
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
import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { COMPLAINT_LIMITS } from "@/features/complaints/complaint-logic";
import {
  fontFamily,
  titleFontFamily,
} from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { AdminComplaintActionModal } from "./components/admin-complaint-action-modal";
import { ComplaintCard } from "./components/complaint-card";
import { ComplaintFilterModal } from "./components/complaint-filter-modal";
import { ComplaintHeroStats } from "./components/complaint-hero-stats";
import {
  ComplaintLoadingSkeleton,
  ComplaintStatsLoadingSkeleton,
} from "./components/complaint-loading-skeleton";
import {
  ComplaintListFooter,
  ComplaintStatusBanners,
} from "./components/complaint-status-banners";
import { COMPLAINT_THEME } from "./constants";
import { useAdminComplaintsController } from "./hooks/use-admin-complaints-controller";

export function AdminComplaintsScreen() {
  const insets = useSafeAreaInsets();
  const listBottomPadding =
    72 + (insets.bottom > 0 ? insets.bottom + 16 : 24) + 16;

  const {
    activeFilter,
    setActiveFilter,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    hasActiveFilters,
    isFilterModalOpen,
    actionItem,
    actionType,
    isConfirmModalVisible,
    complaints,
    stats,
    categoryCounts,
    isOffline,
    isListLoading,
    isStatsInitialLoading,
    isListError,
    errorMessage,
    isManualRefreshing,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    handleRefresh,
    handleLoadMore,
    handleRetryNextPage,
    handleOpenAccept,
    handleOpenReject,
    handleOpenResolve,
    handleOpenDelete,
    handleCloseActionModal,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleSubmitSearch,
    handleClearSearch,
    handleClearCategory,
    handleResetAllFilters,
    notifyAfterModalClose,
  } = useAdminComplaintsController();

  const renderItem = useCallback(
    ({ item }: { item: ComplaintItem }) => (
      <ComplaintCard
        item={item}
        isAdmin={true}
        onAccept={handleOpenAccept}
        onReject={handleOpenReject}
        onResolve={handleOpenResolve}
        onDelete={handleOpenDelete}
      />
    ),
    [handleOpenAccept, handleOpenReject, handleOpenResolve, handleOpenDelete],
  );

  const keyExtractor = useCallback((item: ComplaintItem) => item.id, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Manage Complaints</Text>
          <Text style={styles.headerSubtitle}>
            Grievance Resolution & Tracking
          </Text>
        </View>
      </View>

      {/* Hero Stats & Status Filter Tabs */}
      {isStatsInitialLoading ? (
        <ComplaintStatsLoadingSkeleton />
      ) : (
        <ComplaintHeroStats
          stats={stats}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
        />
      )}

      {/* Offline & Cached Refresh Banners */}
      <ComplaintStatusBanners
        isOffline={isOffline}
        hasCachedError={isListError && complaints.length > 0}
        errorMessage={errorMessage}
        onRetry={handleRefresh}
      />

      {/* Search & Category Filter Row */}
      <View style={styles.filterSection}>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Feather
              name="search"
              size={16}
              color={COMPLAINT_THEME.textMuted}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by title, ticket ID, complainant..."
              placeholderTextColor={COMPLAINT_THEME.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSubmitSearch}
              maxLength={COMPLAINT_LIMITS.searchMax}
              returnKeyType="search"
              autoCorrect={false}
              accessible={true}
              accessibilityLabel="Search complaints"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={handleClearSearch}
                style={styles.clearSearchBtn}
                hitSlop={{ top: 11, bottom: 11, left: 11, right: 11 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear search text"
              >
                <Feather
                  name="x"
                  size={14}
                  color={COMPLAINT_THEME.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterBtn,
              activeCategory !== "ALL" && styles.filterBtnActive,
            ]}
            onPress={handleOpenFilterModal}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Filter grievances by category. Currently ${activeCategory}`}
          >
            <Feather
              name="filter"
              size={18}
              color={
                activeCategory !== "ALL"
                  ? COMPLAINT_THEME.white
                  : COMPLAINT_THEME.navyDeep
              }
            />
            {activeCategory !== "ALL" && <View style={styles.activeDot} />}
          </TouchableOpacity>
        </View>

        {activeCategory !== "ALL" && (
          <View style={styles.activeFiltersRow}>
            <View style={styles.activeCategoryChip}>
              <Text style={styles.activeCategoryChipText} numberOfLines={1}>
                Category: {activeCategory}
              </Text>
              <TouchableOpacity
                onPress={handleClearCategory}
                style={styles.clearCategoryBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear category filter"
                hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              >
                <Feather name="x" size={11} color={COMPLAINT_THEME.white} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Main Complaints List */}
      {isListLoading ? (
        <ComplaintLoadingSkeleton isAdmin />
      ) : isListError && complaints.length === 0 ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name="alert-triangle"
              size={32}
              color={COMPLAINT_THEME.statusRejected.accent}
            />
          </View>
          <Text style={styles.errorTitle}>Failed to Load Complaints</Text>
          <Text style={styles.errorSubtitle}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={handleRefresh}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading complaints"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={COMPLAINT_THEME.white}
            />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: listBottomPadding },
            complaints.length === 0 && styles.listEmpty,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing}
              onRefresh={handleRefresh}
              colors={[COMPLAINT_THEME.accent]}
            />
          }
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            <ComplaintListFooter
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              hasNextPage={hasNextPage}
              itemCount={complaints.length}
              onRetryNextPage={handleRetryNextPage}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Feather
                  name={
                    activeFilter === "ALL"
                      ? "inbox"
                      : activeFilter === "PENDING"
                        ? "clock"
                        : activeFilter === "ACCEPTED"
                          ? "check"
                          : activeFilter === "RESOLVED"
                            ? "check-circle"
                            : "filter"
                  }
                  size={36}
                  color={COMPLAINT_THEME.textMuted}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {searchQuery.trim() || activeCategory !== "ALL"
                  ? "No Matching Complaints"
                  : activeFilter === "ALL"
                    ? "No Complaints Submitted"
                    : `No ${activeFilter.toLowerCase()} Complaints`}
              </Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery.trim() || activeCategory !== "ALL"
                  ? "Try adjusting your search terms or category filter to find reports."
                  : activeFilter === "ALL"
                    ? "There are currently no grievances filed by campus members."
                    : `No tickets are currently in ${activeFilter.toLowerCase()} status.`}
              </Text>
              {hasActiveFilters && (
                <TouchableOpacity
                  style={styles.clearFiltersBtn}
                  onPress={handleResetAllFilters}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear all complaint filters"
                >
                  <Text style={styles.clearFiltersBtnText}>Clear Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Category Filter Bottom Sheet Modal */}
      <ComplaintFilterModal
        visible={isFilterModalOpen}
        onClose={handleCloseFilterModal}
        selectedCategory={activeCategory}
        onApplyCategory={setActiveCategory}
        categoryCounts={categoryCounts}
      />

      {/* Administrative Action & Confirmation Modal */}
      <AdminComplaintActionModal
        visible={isConfirmModalVisible}
        actionItem={actionItem}
        actionType={actionType}
        onClose={handleCloseActionModal}
        onSuccessToast={notifyAfterModalClose}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: COMPLAINT_THEME.background,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textMuted,
    fontWeight: "500",
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  filterSection: {
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 8,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COMPLAINT_THEME.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
    ...COMPLAINT_THEME.shadow,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textPrimary,
    height: "100%",
  },
  clearSearchBtn: {
    padding: 4,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COMPLAINT_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
    ...COMPLAINT_THEME.shadow,
  },
  filterBtnActive: {
    backgroundColor: COMPLAINT_THEME.navyDeep,
    borderColor: COMPLAINT_THEME.navyDeep,
  },
  activeDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COMPLAINT_THEME.accent,
    borderWidth: 1.5,
    borderColor: COMPLAINT_THEME.white,
  },
  activeFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  activeCategoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COMPLAINT_THEME.navyDeep,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 5,
    borderRadius: 8,
  },
  activeCategoryChipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
  clearCategoryBtn: {
    backgroundColor: COMPLAINT_THEME.whiteAlpha20,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  listEmpty: {
    flexGrow: 1,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  errorIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COMPLAINT_THEME.statusRejected.bg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  errorTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textMuted,
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 280,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COMPLAINT_THEME.navyDeep,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: COMPLAINT_THEME.pillRadius,
    marginTop: 4,
    ...COMPLAINT_THEME.shadow,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COMPLAINT_THEME.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderSubtle,
    ...COMPLAINT_THEME.shadow,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 12.5,
    color: COMPLAINT_THEME.textMuted,
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 280,
  },
  clearFiltersBtn: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.navyDeep,
    ...COMPLAINT_THEME.shadow,
  },
  clearFiltersBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
});
