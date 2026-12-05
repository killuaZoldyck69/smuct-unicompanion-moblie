import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Platform,
  ListRenderItem,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { NOTICE_COLORS, fontFamily } from "./constants";
import { NormalizedNotice } from "./types";
import { useNoticeboardController } from "./hooks/use-noticeboard-controller";
import { NoticeHeader } from "./components/notice-header";
import { NoticeSearchBar } from "./components/notice-search-bar";
import { NoticeFilterModal } from "./components/notice-filter-modal";
import { NoticeCard } from "./components/notice-card";
import { NoticeDetailView } from "./components/notice-detail-view";
import { CreateNoticeModal } from "./components/create-notice-modal";
import { DeleteNoticeModal } from "./components/delete-notice-modal";
import { NoticeStatusBanners } from "./components/notice-status-banners";
import {
  NoticeSkeleton,
  NoticeErrorState,
  NoticeEmptyState,
  NoticeListFooter,
} from "./components/notice-states";

export interface NoticeboardScreenProps {
  hasBackButton?: boolean;
  isStackScreen?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
}

const noticeKeyExtractor = (item: NormalizedNotice) => item.id;

export function NoticeboardScreen({
  hasBackButton = false,
  isStackScreen = false,
  headerTitle,
  headerSubtitle,
}: NoticeboardScreenProps = {}) {
  const insets = useSafeAreaInsets();
  const {
    isAdmin,
    isOffline,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    debouncedSearchQuery,
    isFilterModalOpen,
    activeSelectedNotice,
    isCreateOpen,
    editingNotice,
    noticeToDelete,
    isDeleting,
    isRefreshing,
    normalizedNotices,
    totalNoticeCount,
    activeCategoryLabel,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    showFullLoading,
    showFullError,
    showCachedRefreshError,
    onRefresh,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleClearCategoryFilter,
    handleCloseCreateModal,
    handleNoticeSaved,
    handleCancelDelete,
    handleRetryRefetch,
    handleRetryNextPage,
    handleOpenCreate,
    handleEditNotice,
    handleDeleteNotice,
    handleConfirmDelete,
    handleResetFilters,
    handleOpenNotice,
    handleCloseDetail,
    handleEndReached,
    handleBack,
  } = useNoticeboardController();

  const renderNoticeItem: ListRenderItem<NormalizedNotice> = useCallback(
    ({ item }) => (
      <NoticeCard
        item={item}
        onPress={handleOpenNotice}
        isAdmin={isAdmin}
        onEdit={handleEditNotice}
        onDelete={handleDeleteNotice}
      />
    ),
    [handleOpenNotice, isAdmin, handleEditNotice, handleDeleteNotice],
  );

  const listHeaderComponent = useMemo(
    () => (
      <View style={styles.headerContainer}>
        <NoticeStatusBanners
          isOffline={isOffline}
          showCachedRefreshError={showCachedRefreshError}
          onRetryRefresh={handleRetryRefetch}
          selectedCategory={selectedCategory}
          activeCategoryLabel={activeCategoryLabel}
          totalNoticeCount={totalNoticeCount}
          onClearCategory={handleClearCategoryFilter}
        />

        <NoticeSearchBar
          searchQuery={searchQuery}
          onChangeSearchQuery={setSearchQuery}
          isFiltersVisible={isFilterModalOpen}
          onToggleFilters={handleOpenFilterModal}
          hasActiveFilter={selectedCategory !== "ALL"}
        />
      </View>
    ),
    [
      isOffline,
      showCachedRefreshError,
      handleRetryRefetch,
      selectedCategory,
      activeCategoryLabel,
      totalNoticeCount,
      handleClearCategoryFilter,
      searchQuery,
      setSearchQuery,
      isFilterModalOpen,
      handleOpenFilterModal,
    ],
  );

  const listEmptyComponent = useMemo(() => {
    if (showFullLoading) {
      return <NoticeSkeleton />;
    }
    if (showFullError) {
      return <NoticeErrorState onRetry={handleRetryRefetch} />;
    }
    return (
      <NoticeEmptyState
        searchQuery={debouncedSearchQuery}
        selectedCategory={selectedCategory}
        onReset={handleResetFilters}
      />
    );
  }, [
    showFullLoading,
    showFullError,
    debouncedSearchQuery,
    selectedCategory,
    handleRetryRefetch,
    handleResetFilters,
  ]);

  const listFooterComponent = useMemo(() => {
    if (showFullLoading || showFullError) return null;
    return (
      <NoticeListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={hasNextPage}
        itemCount={normalizedNotices.length}
        onRetryNextPage={handleRetryNextPage}
      />
    );
  }, [
    showFullLoading,
    showFullError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    normalizedNotices.length,
    handleRetryNextPage,
  ]);

  const listPaddingBottom = isAdmin
    ? isStackScreen
      ? insets.bottom > 0
        ? insets.bottom + 92
        : 104
      : insets.bottom > 0
        ? insets.bottom + 156
        : 168
    : insets.bottom > 0
      ? insets.bottom + 120
      : 132;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ExpoStatusBar style="dark" />

      <NoticeHeader
        title={headerTitle || "Noticeboard"}
        badgeText={
          headerSubtitle ||
          (isAdmin
            ? "Admin Management & Official Notices"
            : "Official University Announcements")
        }
        hasBackButton={hasBackButton}
        onBack={handleBack}
      />

      <FlatList
        data={showFullLoading || showFullError ? [] : normalizedNotices}
        keyExtractor={noticeKeyExtractor}
        renderItem={renderNoticeItem}
        ListHeaderComponent={listHeaderComponent}
        ListEmptyComponent={listEmptyComponent}
        ListFooterComponent={listFooterComponent}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: listPaddingBottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews={Platform.OS === "android"}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[NOTICE_COLORS.deepNavy]}
            tintColor={NOTICE_COLORS.deepNavy}
          />
        }
      />

      {isAdmin && (
        <TouchableOpacity
          style={[
            styles.fab,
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
          onPress={handleOpenCreate}
          activeOpacity={0.85}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Create new campus notice"
        >
          <Feather
            name="plus"
            size={18}
            color={NOTICE_COLORS.white}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.fabText} maxFontSizeMultiplier={1.25}>
            Create Notice
          </Text>
        </TouchableOpacity>
      )}

      <NoticeFilterModal
        visible={isFilterModalOpen}
        onClose={handleCloseFilterModal}
        selectedCategory={selectedCategory}
        onApplyCategory={setSelectedCategory}
      />

      <NoticeDetailView
        notice={activeSelectedNotice}
        onClose={handleCloseDetail}
        isAdmin={isAdmin}
        onEdit={handleEditNotice}
        onDelete={handleDeleteNotice}
      />

      {isAdmin && isCreateOpen && (
        <CreateNoticeModal
          visible={isCreateOpen}
          onClose={handleCloseCreateModal}
          onSuccess={handleNoticeSaved}
          noticeToEdit={editingNotice}
        />
      )}

      <DeleteNoticeModal
        visible={!!noticeToDelete}
        notice={noticeToDelete}
        isDeleting={isDeleting}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NOTICE_COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    maxWidth: 780,
    width: "100%",
    alignSelf: "center",
  },
  headerContainer: {
    width: "100%",
  },
  fab: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: NOTICE_COLORS.deepNavy,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 30,
    ...Platform.select({
      ios: {
        shadowColor: NOTICE_COLORS.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  fabText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: NOTICE_COLORS.white,
    letterSpacing: 0.2,
  },
});
