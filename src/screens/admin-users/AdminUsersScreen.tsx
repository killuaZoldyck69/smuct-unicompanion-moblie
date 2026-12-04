import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";

import { THEME } from "./constants";
import { AdminUser, RoleStatusTag, TabType } from "./types";
import { useAdminUsers } from "./hooks/use-admin-users";
import { AmbientBackground } from "./components/AmbientBackground";
import { DirectoryHeader } from "./components/DirectoryHeader";
import { DirectoryTabs } from "./components/DirectoryTabs";
import { ActiveFiltersBar } from "./components/ActiveFiltersBar";
import {
  DirectoryEmptyOrErrorState,
  DirectoryListFooter,
  DirectoryStatusBanners,
} from "./components/DirectoryStatusViews";
import { UserCard } from "./components/UserCard";
import { UserDirectorySkeleton } from "./components/UserDirectorySkeleton";
import { FilterModal } from "./components/FilterModal";
import { UserProfileModal } from "./components/profile-modal/UserProfileModal";

export function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const {
    isPending,
    isAuthenticated,
    role,
    isOffline,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    selectedDepartment,
    setSelectedDepartment,
    filterRoleTag,
    setFilterRoleTag,
    isFilterModalOpen,
    setIsFilterModalOpen,
    selectedUser,
    setSelectedUser,
    users,
    isLoading,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    handleToggleRestrict,
    handleUpdateRole,
    handleUpdateTeacherPosition,
    handleUpdateTeacherProfile,
    handleUpdateStudentProfile,
    clearActiveFilters,
    resetFilters,
    isStudentTab,
    primaryThemeColor,
    isUpdatingRole,
    isUpdatingTeacherPosition,
    isUpdatingTeacherProfile,
    isUpdatingStudentProfile,
    isRestrictingUser,
  } = useAdminUsers();

  const handleClearSearch = useCallback(() => setSearchQuery(""), [setSearchQuery]);
  const handleOpenFilterModal = useCallback(
    () => setIsFilterModalOpen(true),
    [setIsFilterModalOpen],
  );
  const handleCloseFilterModal = useCallback(
    () => setIsFilterModalOpen(false),
    [setIsFilterModalOpen],
  );
  const handleTabChange = useCallback(
    (tab: TabType) => {
      setActiveTab(tab);
      setSelectedDepartment(null);
      setFilterRoleTag("ALL");
    },
    [setActiveTab, setSelectedDepartment, setFilterRoleTag],
  );
  const handleClearDepartment = useCallback(
    () => setSelectedDepartment(null),
    [setSelectedDepartment],
  );
  const handleClearRoleTag = useCallback(
    () => setFilterRoleTag("ALL"),
    [setFilterRoleTag],
  );
  const handleApplyFilters = useCallback(
    (department: string | null, roleTag: RoleStatusTag) => {
      setSelectedDepartment(department);
      setFilterRoleTag(roleTag);
      setIsFilterModalOpen(false);
    },
    [setSelectedDepartment, setFilterRoleTag, setIsFilterModalOpen],
  );
  const handleCloseProfileModal = useCallback(
    () => setSelectedUser(null),
    [setSelectedUser],
  );
  const handleRefetch = useCallback(() => {
    void refetch();
  }, [refetch]);
  const handleFetchNextPage = useCallback(() => {
    void fetchNextPage();
  }, [fetchNextPage]);

  const keyExtractor = useCallback((item: AdminUser) => item.id, []);
  const renderUserCard = useCallback(
    ({ item, index }: { item: AdminUser; index: number }) => (
      <UserCard item={item} index={index} onPress={setSelectedUser} />
    ),
    [setSelectedUser],
  );

  const handleEndReached = useCallback(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      !isOffline
    ) {
      fetchNextPage();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isOffline,
    fetchNextPage,
  ]);

  const renderFooter = useCallback(
    () => (
      <DirectoryListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        usersCount={users.length}
        hasNextPage={hasNextPage}
        isStudentTab={isStudentTab}
        primaryThemeColor={primaryThemeColor}
        onRetryNextPage={handleFetchNextPage}
      />
    ),
    [
      isFetchingNextPage,
      isFetchNextPageError,
      users.length,
      hasNextPage,
      isStudentTab,
      primaryThemeColor,
      handleFetchNextPage,
    ],
  );

  if (isPending) {
    return (
      <View style={styles.loadingFullContainer}>
        <ExpoStatusBar style="dark" />
        <ActivityIndicator size="large" color={THEME.studentPrimary} />
      </View>
    );
  }

  if (!isAuthenticated || role !== "ADMIN") {
    return <Redirect href="/" />;
  }

  const hasActiveFilters = Boolean(
    selectedDepartment || (isStudentTab && filterRoleTag !== "ALL"),
  );
  const hasSearchOrFilters =
    searchQuery.length > 0 ||
    selectedDepartment !== null ||
    (isStudentTab && filterRoleTag !== "ALL");
  const tabBarClearance =
    (insets.bottom > 0 ? insets.bottom + 16 : 24) + 68 + 24;

  return (
    <View style={styles.container}>
      <ExpoStatusBar style="dark" />
      <AmbientBackground isStudentTab={isStudentTab} topInset={insets.top} />

      <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
        <DirectoryHeader
          searchQuery={searchQuery}
          debouncedSearch={debouncedSearch}
          onSearchChange={setSearchQuery}
          onClearSearch={handleClearSearch}
          onOpenFilter={handleOpenFilterModal}
          hasActiveFilters={hasActiveFilters}
          primaryThemeColor={primaryThemeColor}
        />

        <DirectoryTabs activeTab={activeTab} onTabChange={handleTabChange} />

        <ActiveFiltersBar
          selectedDepartment={selectedDepartment}
          filterRoleTag={filterRoleTag}
          isStudentTab={isStudentTab}
          primaryThemeColor={primaryThemeColor}
          onClearDepartment={handleClearDepartment}
          onClearRoleTag={handleClearRoleTag}
          onClearAll={clearActiveFilters}
        />

        <DirectoryStatusBanners
          isOffline={isOffline}
          isError={isError}
          hasUsers={users.length > 0}
          onRetry={handleRefetch}
        />

        {isLoading && users.length === 0 ? (
          <UserDirectorySkeleton />
        ) : users.length === 0 ? (
          <DirectoryEmptyOrErrorState
            isError={isError}
            isOffline={isOffline}
            hasSearchOrFilters={hasSearchOrFilters}
            isStudentTab={isStudentTab}
            primaryThemeColor={primaryThemeColor}
            tabBarClearance={tabBarClearance}
            onRetry={handleRefetch}
            onResetFilters={resetFilters}
          />
        ) : (
          <FlatList
            data={users}
            keyExtractor={keyExtractor}
            renderItem={renderUserCard}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: tabBarClearance },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews={Platform.OS === "android"}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.4}
            ListFooterComponent={renderFooter}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching && !isFetchingNextPage}
                onRefresh={refetch}
                colors={[primaryThemeColor]}
                tintColor={primaryThemeColor}
              />
            }
          />
        )}
      </View>

      <FilterModal
        visible={isFilterModalOpen}
        onClose={handleCloseFilterModal}
        isStudentTab={isStudentTab}
        filterRoleTag={filterRoleTag}
        selectedDepartment={selectedDepartment}
        onApplyFilters={handleApplyFilters}
        primaryThemeColor={primaryThemeColor}
        topInset={insets.top}
        bottomInset={insets.bottom}
      />

      <UserProfileModal
        user={selectedUser}
        onClose={handleCloseProfileModal}
        onUpdateRole={handleUpdateRole}
        onUpdateTeacherPosition={handleUpdateTeacherPosition}
        onUpdateTeacherProfile={handleUpdateTeacherProfile}
        onUpdateStudentProfile={handleUpdateStudentProfile}
        onToggleRestrict={handleToggleRestrict}
        isUpdatingRole={isUpdatingRole}
        isUpdatingTeacherPosition={isUpdatingTeacherPosition}
        isUpdatingTeacherProfile={isUpdatingTeacherProfile}
        isUpdatingStudentProfile={isUpdatingStudentProfile}
        isRestrictingUser={isRestrictingUser}
        topInset={insets.top}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  mainWrapper: {
    flex: 1,
  },
  loadingFullContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: THEME.bg,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
});
