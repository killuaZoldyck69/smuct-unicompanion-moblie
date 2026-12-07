import React, { useCallback } from "react";
import {
  FlatList,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";

import { BLOOD_LIMITS } from "@/features/blood/blood-logic";
import type { BloodPostItem } from "@/features/blood/types";
import { UgcGuidelinesModal } from "@/screens/forum/components/ugc/ugc-guidelines-modal";
import { UgcReportModal } from "@/screens/forum/components/ugc/ugc-report-modal";
import { BLOOD_THEME, fontFamily, titleFontFamily } from "./constants";
import { formatBloodGroupSymbol } from "./utils";
import { useBloodController } from "./hooks/use-blood-controller";
import { BloodPostCard } from "./components/blood-post-card";
import { BloodHeroCard } from "./components/blood-hero-card";
import { BloodFilterModal } from "./components/blood-filter-modal";
import { ComposeBloodModal } from "./components/compose-blood-modal";
import { BloodConfirmModal } from "./components/blood-confirm-modal";
import { ProfileRequirementModal } from "./components/profile-requirement-modal";
import {
  BloodEmpty,
  BloodError,
  BloodSkeleton,
} from "./components/blood-states";
import {
  BloodListFooter,
  BloodStatusBanners,
} from "./components/blood-status-banners";

export { formatBloodGroup, formatBloodGroupSymbol } from "./utils";

export interface BloodScreenProps {
  isStackScreen?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
}

export function Blood(props: BloodScreenProps = {}) {
  const {
    isStackScreen = false,
    headerTitle = "Blood Bank",
    headerSubtitle,
  } = props;

  const insets = useSafeAreaInsets();
  const {
    currentUser,
    isAdmin,
    isOffline,
    searchInput,
    setSearchInput,
    debouncedSearch,
    isSearchPending,
    handleSubmitSearch,
    handleClearSearch,
    filters,
    setFilters,
    isFilterModalVisible,
    handleOpenFilterModal,
    handleCloseFilterModal,
    isComposeVisible,
    setIsComposeVisible,
    isRefreshing,
    newPost,
    setNewPost,
    isProfileModalVisible,
    setIsProfileModalVisible,
    profileMissing,
    confirmModal,
    setConfirmModal,
    isGuidelinesVisible,
    reportTarget,
    setReportTarget,
    posts,
    firstUrgentPost,
    counts,
    activeFilterCount,
    hasActiveFilters,
    isLoading,
    isError,
    isPlaceholderData,
    hasCachedError,
    errorMessage,
    handleRetryFeed,
    handleRetryNextPage,
    handleEndReached,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isCreatingPost,
    isAcceptingGuidelines,
    isSubmittingReport,
    onRefresh,
    verifyProfileAndCompose,
    handleCompleteProfile,
    handleResolveRequest,
    handleDeleteRequest,
    handlePost,
    handleAcceptGuidelines,
    handleCloseGuidelines,
    handleSubmitReport,
    handleApplyFilters,
    handleResetFilters,
    handleHeroStatPress,
  } = useBloodController();

  const renderFooter = useCallback(
    () => (
      <BloodListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={hasNextPage}
        itemCount={posts.length}
        onRetryNextPage={handleRetryNextPage}
      />
    ),
    [
      handleRetryNextPage,
      hasNextPage,
      isFetchNextPageError,
      isFetchingNextPage,
      posts.length,
    ],
  );

  const renderItem = useCallback(
    ({ item }: { item: BloodPostItem }) => (
      <BloodPostCard
        item={item}
        isAdmin={isAdmin}
        isAuthor={item.authorId === currentUser?.id}
        onResolve={handleResolveRequest}
        onDelete={handleDeleteRequest}
        onReport={setReportTarget}
      />
    ),
    [
      currentUser?.id,
      handleDeleteRequest,
      handleResolveRequest,
      isAdmin,
      setReportTarget,
    ],
  );

  return (
    <SafeAreaView
      style={styles.safeContainer}
      edges={["top", "left", "right"]}
    >
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeftGroup}>
          <View style={styles.headerTitlesContainer}>
            <Text style={styles.screenTitle}>{headerTitle}</Text>
            <Text style={styles.screenSubtitle}>
              {headerSubtitle ||
                (isAdmin
                  ? "Admin Management & Emergency Requests"
                  : "Campus Donor Network & Emergency Aid")}
            </Text>
          </View>
        </View>

        <View style={styles.headerIllustrationWrap} pointerEvents="none">
          <Image
            source={require("@/assets/icons/blood-bag.png")}
            style={styles.headerIllustration}
            resizeMode="contain"
            accessible={false}
          />
        </View>
      </View>

      {/* Permanently Hoisted Search Bar & Filter Button */}
      <View style={styles.topControlsContainer}>
        <View style={styles.searchBarWrapper}>
          <Feather
            name="search"
            size={16}
            color={BLOOD_THEME.subtleText}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search location, hospital, patient..."
            placeholderTextColor={BLOOD_THEME.subtleText}
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={handleSubmitSearch}
            maxLength={BLOOD_LIMITS.searchMax}
            accessible={true}
            accessibilityLabel="Search blood requests"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchInput.length > 0 && (
            <TouchableOpacity
              onPress={handleClearSearch}
              style={styles.clearSearchBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Feather
                name="x-circle"
                size={16}
                color={BLOOD_THEME.subtleText}
              />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.filterIconButton,
            activeFilterCount > 0 && styles.filterIconButtonActive,
          ]}
          onPress={handleOpenFilterModal}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Open filters modal, ${activeFilterCount} active filters`}
          activeOpacity={0.8}
        >
          <Feather
            name="sliders"
            size={18}
            color={
              activeFilterCount > 0
                ? BLOOD_THEME.white
                : BLOOD_THEME.neutralText
            }
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Active Filter Chips Strip */}
      {hasActiveFilters && (
        <View style={styles.activeFiltersStripWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeFiltersScroll}
          >
            {debouncedSearch.length > 0 && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={handleClearSearch}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove search filter ${debouncedSearch}`}
              >
                <Text style={styles.filterChipText}>
                  &ldquo;{debouncedSearch}&rdquo;
                </Text>
                <Feather name="x" size={12} color={BLOOD_THEME.subtleText} />
              </TouchableOpacity>
            )}

            {filters.status !== "ACTIVE" && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() =>
                  setFilters((prev) => ({ ...prev, status: "ACTIVE" }))
                }
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Reset status filter to active"
              >
                <Text style={styles.filterChipText}>
                  {filters.status === "ALL" ? "All Statuses" : "Fulfilled Only"}
                </Text>
                <Feather name="x" size={12} color={BLOOD_THEME.subtleText} />
              </TouchableOpacity>
            )}

            {filters.urgency !== "ALL" && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() =>
                  setFilters((prev) => ({ ...prev, urgency: "ALL" }))
                }
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${filters.urgency} urgency filter`}
              >
                <Text style={styles.filterChipText}>
                  {filters.urgency} Urgency
                </Text>
                <Feather name="x" size={12} color={BLOOD_THEME.subtleText} />
              </TouchableOpacity>
            )}

            {filters.bloodGroup !== "ALL" && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() =>
                  setFilters((prev) => ({ ...prev, bloodGroup: "ALL" }))
                }
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${formatBloodGroupSymbol(filters.bloodGroup)} filter`}
              >
                <Text style={styles.filterChipText}>
                  {formatBloodGroupSymbol(filters.bloodGroup)}
                </Text>
                <Feather name="x" size={12} color={BLOOD_THEME.subtleText} />
              </TouchableOpacity>
            )}

            {filters.myPostsOnly && (
              <TouchableOpacity
                style={styles.filterChip}
                onPress={() =>
                  setFilters((prev) => ({ ...prev, myPostsOnly: false }))
                }
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Remove my requests filter"
              >
                <Text style={styles.filterChipText}>My Requests</Text>
                <Feather name="x" size={12} color={BLOOD_THEME.subtleText} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.clearAllChip}
              onPress={handleResetFilters}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reset all filters"
            >
              <Text style={styles.clearAllChipText}>Reset All</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Offline & Cached Error Banners */}
      <BloodStatusBanners
        isOffline={isOffline}
        hasCachedError={hasCachedError}
        errorMessage={errorMessage}
        onRetry={handleRetryFeed}
      />

      {/* Virtualized Infinite Feed */}
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        style={isPlaceholderData ? styles.placeholderList : undefined}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom: isStackScreen
              ? insets.bottom > 0
                ? insets.bottom + 80
                : 90
              : insets.bottom > 0
                ? insets.bottom + 150
                : 165,
          },
        ]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        updateCellsBatchingPeriod={50}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <BloodHeroCard
            counts={counts}
            selectedFilter={
              filters.urgency === "High" && filters.status === "ACTIVE"
                ? "URGENT"
                : filters.status
            }
            urgentHospital={
              firstUrgentPost?.hospitalName ||
              firstUrgentPost?.location?.split(",")[0]
            }
            urgentBloodGroup={
              firstUrgentPost?.bloodGroup
                ? formatBloodGroupSymbol(firstUrgentPost.bloodGroup)
                : undefined
            }
            onPressStat={handleHeroStatPress}
          />
        }
        ListEmptyComponent={
          isLoading || isSearchPending ? (
            <BloodSkeleton />
          ) : isError ? (
            <BloodError message={errorMessage} onRetry={handleRetryFeed} />
          ) : (
            <BloodEmpty
              searchQuery={debouncedSearch}
              activeFilter={
                filters.urgency === "High"
                  ? "URGENT"
                  : filters.status === "FULFILLED"
                    ? "FULFILLED"
                    : "ALL"
              }
              hasActiveFilters={hasActiveFilters}
              onReset={handleResetFilters}
            />
          )
        }
        ListFooterComponent={renderFooter}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[BLOOD_THEME.crimson]}
            tintColor={BLOOD_THEME.crimson}
          />
        }
      />

      {/* Filter Modal */}
      <BloodFilterModal
        visible={isFilterModalVisible}
        onClose={handleCloseFilterModal}
        filters={filters}
        onApply={handleApplyFilters}
        counts={counts}
      />

      {/* Compose Blood Modal */}
      <ComposeBloodModal
        visible={isComposeVisible}
        form={newPost}
        onChangeForm={setNewPost}
        onSubmit={handlePost}
        onClose={() => setIsComposeVisible(false)}
        isSubmitting={isCreatingPost}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        style={[
          styles.floatingActionButton,
          {
            bottom: isStackScreen
              ? insets.bottom > 0
                ? insets.bottom + 20
                : 28
              : insets.bottom > 0
                ? insets.bottom + 88
                : 100,
          },
        ]}
        onPress={verifyProfileAndCompose}
        activeOpacity={0.88}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Request blood donation"
      >
        <Feather
          name="plus"
          size={18}
          color={BLOOD_THEME.white}
          style={styles.fabIcon}
        />
        <Text style={styles.floatingActionButtonText}>
          {isAdmin ? "Create Request" : "Request Blood"}
        </Text>
      </TouchableOpacity>

      {/* Profile Requirement Incomplete Modal */}
      <ProfileRequirementModal
        visible={isProfileModalVisible}
        missingPhone={profileMissing.missingPhone}
        missingBloodGroup={profileMissing.missingBloodGroup}
        onCompleteProfile={handleCompleteProfile}
        onClose={() => setIsProfileModalVisible(false)}
      />

      {/* Action Confirmation Modal */}
      <BloodConfirmModal
        visible={confirmModal.visible}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        onConfirm={confirmModal.onConfirm}
        onCancel={() =>
          setConfirmModal((prev) => ({ ...prev, visible: false }))
        }
      />

      {/* Community Guidelines Modal (UGC_TERMS_REQUIRED) */}
      <UgcGuidelinesModal
        visible={isGuidelinesVisible}
        onClose={handleCloseGuidelines}
        onAccept={handleAcceptGuidelines}
        isSubmitting={isAcceptingGuidelines}
        isOffline={isOffline}
      />

      {/* Report Blood Request Modal */}
      <UgcReportModal
        visible={Boolean(reportTarget)}
        targetType="BLOOD_POST"
        targetTitle={
          reportTarget
            ? `${formatBloodGroupSymbol(reportTarget.bloodGroup)} — ${reportTarget.patientName}`
            : undefined
        }
        onClose={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
        isSubmitting={isSubmittingReport}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: BLOOD_THEME.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: BLOOD_THEME.background,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  headerLeftGroup: {
    flex: 1,
    marginRight: 12,
  },
  headerTitlesContainer: {
    alignItems: "flex-start",
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  headerIllustrationWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: BLOOD_THEME.roseAlpha08,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  headerIllustration: {
    width: 36,
    height: 36,
  },
  topControlsContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 8,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  searchBarWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.white,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    color: BLOOD_THEME.neutralText,
    padding: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  filterIconButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: BLOOD_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    position: "relative",
    ...BLOOD_THEME.shadow,
  },
  filterIconButtonActive: {
    backgroundColor: BLOOD_THEME.deepNavy,
    borderColor: BLOOD_THEME.deepNavy,
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: BLOOD_THEME.crimson,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: BLOOD_THEME.white,
  },
  filterBadgeText: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: BLOOD_THEME.white,
  },
  activeFiltersStripWrapper: {
    marginBottom: 8,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  activeFiltersScroll: {
    paddingHorizontal: 20,
    paddingVertical: 3,
    gap: 8,
    alignItems: "center",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.white,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 5,
    gap: 6,
    elevation: 0,
  },
  filterChipText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BLOOD_THEME.textBody,
  },
  clearAllChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  clearAllChipText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.crimson,
  },
  placeholderList: {
    opacity: 0.65,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  floatingActionButton: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.crimson,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: BLOOD_THEME.pillRadius,
    ...BLOOD_THEME.fabShadow,
    zIndex: 99,
  },
  fabIcon: {
    marginRight: 6,
  },
  floatingActionButtonText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BLOOD_THEME.white,
    letterSpacing: -0.2,
  },
});
