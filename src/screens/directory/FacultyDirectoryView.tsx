import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useInfiniteTeachersDirectory,
  useTeacherDepartments,
} from "@/features/directory/useDirectory";
import {
  DEFAULT_DIRECTORY_PAGE_LIMIT,
  normalizeSelectedDepartments,
  toggleDepartmentSelection,
} from "@/features/directory/directory-logic";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { TeacherDirectoryItem } from "@/services/directory-service";
import { colors } from "@/theme/colors";
import { THEME, fontFamily } from "./constants";
import { AmbientBackground } from "./components/AmbientBackground";
import { DirectoryHeader } from "./components/DirectoryHeader";
import { ActiveFiltersBar } from "./components/ActiveFiltersBar";
import { DirectoryFilterModal } from "./components/DirectoryFilterModal";
import { TeacherCard } from "./components/TeacherCard";
import { TeacherDetailModal } from "./components/TeacherDetailModal";
import { TeacherDirectorySkeleton } from "./components/TeacherDirectorySkeleton";
import { TeacherDirectoryEmptyState } from "./components/TeacherDirectoryEmptyState";

export interface FacultyDirectoryViewProps {
  initialDepartment?: string | null;
  initialDepartments?: string[];
}

export const FacultyDirectoryView: React.FC<FacultyDirectoryViewProps> = React.memo(
  ({ initialDepartment = null, initialDepartments }) => {
    const insets = useSafeAreaInsets();
    const { isOffline } = useNetworkStatus();

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedDepartments, setSelectedDepartments] = useState<string[]>(() =>
      normalizeSelectedDepartments([
        ...(initialDepartments ?? []),
        ...(initialDepartment ? [initialDepartment] : []),
      ]),
    );
    const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

    const [selectedTeacher, setSelectedTeacher] =
      useState<TeacherDirectoryItem | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useFocusEffect(
      useCallback(() => {
        StatusBar.setBarStyle("dark-content", true);
        if (Platform.OS === "android") {
          StatusBar.setBackgroundColor("transparent", true);
          StatusBar.setTranslucent(true);
        }
      }, []),
    );

    useEffect(() => {
      const timer = setTimeout(() => {
        setDebouncedSearch(searchQuery.trim());
      }, 350);

      return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
      return () => {
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      };
    }, []);

    const { data: availableDepartments = [] } = useTeacherDepartments();

    const {
      data,
      isLoading,
      isError,
      isFetchingNextPage,
      isFetchNextPageError,
      hasNextPage,
      fetchNextPage,
      refetch,
      isRefetching,
    } = useInfiniteTeachersDirectory({
      search: debouncedSearch,
      departments: selectedDepartments,
      limit: DEFAULT_DIRECTORY_PAGE_LIMIT,
    });

    const allTeachers = useMemo(() => {
      if (!data?.pages) return [];
      const seenIds = new Set<string>();
      const deduped: TeacherDirectoryItem[] = [];
      for (const page of data.pages) {
        for (const teacher of page.data) {
          if (seenIds.has(teacher.id)) continue;
          seenIds.add(teacher.id);
          deduped.push(teacher);
        }
      }
      return deduped;
    }, [data]);

    const totalCount = data?.pages?.[0]?.meta?.total ?? allTeachers.length;

    const handleClearSearch = useCallback(() => {
      setSearchQuery("");
    }, []);

    const handleOpenFilter = useCallback(() => {
      setIsFilterModalOpen(true);
    }, []);

    const handleCloseFilter = useCallback(() => {
      setIsFilterModalOpen(false);
    }, []);

    const handleSelectTeacher = useCallback((teacher: TeacherDirectoryItem) => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setSelectedTeacher(teacher);
      setIsDetailOpen(true);
    }, []);

    const handleCloseDetail = useCallback(() => {
      setIsDetailOpen(false);
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
      closeTimerRef.current = setTimeout(() => {
        setSelectedTeacher(null);
        closeTimerRef.current = null;
      }, 300);
    }, []);

    const handleRemoveDepartment = useCallback((dept: string) => {
      setSelectedDepartments((prev) => toggleDepartmentSelection(prev, dept));
    }, []);

    const handleClearDepartments = useCallback(() => {
      setSelectedDepartments([]);
    }, []);

    const handleApplyDepartments = useCallback((depts: string[]) => {
      setSelectedDepartments(normalizeSelectedDepartments(depts));
      setIsFilterModalOpen(false);
    }, []);

    const handleResetFilters = useCallback(() => {
      setSearchQuery("");
      setDebouncedSearch("");
      setSelectedDepartments([]);
      setIsFilterModalOpen(false);
    }, []);

    const handleEndReached = useCallback(() => {
      if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) {
        fetchNextPage();
      }
    }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

    const renderItem = useCallback(
      ({ item, index }: { item: TeacherDirectoryItem; index: number }) => (
        <TeacherCard
          teacher={item}
          index={index}
          onPress={handleSelectTeacher}
        />
      ),
      [handleSelectTeacher],
    );

    const keyExtractor = useCallback(
      (item: TeacherDirectoryItem) => item.id,
      [],
    );

    const renderListFooter = useCallback(() => {
      if (isFetchingNextPage) {
        return (
          <View style={styles.listFooterLoading}>
            <ActivityIndicator size="small" color={THEME.primary} />
            <Text style={styles.listFooterLoadingText}>
              Loading more faculty members...
            </Text>
          </View>
        );
      }

      if (isFetchNextPageError && allTeachers.length > 0) {
        return (
          <View style={styles.listFooterError}>
            <Text style={styles.listFooterErrorText}>
              Could not load more faculty members.
            </Text>
            <TouchableOpacity
              onPress={() => fetchNextPage()}
              style={styles.inlineRetryBtn}
              hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Retry loading more faculty members"
            >
              <Text style={styles.inlineRetryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        );
      }

      if (allTeachers.length > 0 && !hasNextPage) {
        return (
          <View style={styles.listFooterEnd}>
            <Text style={styles.listFooterEndText}>
              Showing all {totalCount}{" "}
              {totalCount === 1 ? "faculty member" : "faculty members"}
            </Text>
          </View>
        );
      }

      return <View style={styles.listFooterSpacer} />;
    }, [
      isFetchingNextPage,
      isFetchNextPageError,
      allTeachers.length,
      hasNextPage,
      totalCount,
      fetchNextPage,
    ]);

    const hasActiveFilters = Boolean(
      debouncedSearch.length > 0 || selectedDepartments.length > 0,
    );
    const showRefreshErrorBanner =
      isError && !isFetchNextPageError && allTeachers.length > 0;

    return (
      <View style={styles.container}>
        <AmbientBackground topInset={insets.top} />

        <View style={[styles.mainWrapper, { paddingTop: insets.top }]}>
          <DirectoryHeader
            searchQuery={searchQuery}
            debouncedSearch={debouncedSearch}
            onSearchChange={setSearchQuery}
            onClearSearch={handleClearSearch}
            onOpenFilter={handleOpenFilter}
            selectedDepartmentCount={selectedDepartments.length}
            totalCount={totalCount}
          />

          {isOffline ? (
            <View style={styles.offlineBanner}>
              <Feather
                name="wifi-off"
                size={14}
                color={colors.semantic.amber.darkText}
              />
              <Text style={styles.offlineBannerText}>
                You&apos;re offline — showing cached faculty directory
              </Text>
            </View>
          ) : null}

          {showRefreshErrorBanner ? (
            <View style={styles.refreshErrorBanner}>
              <Text style={styles.refreshErrorText}>
                Could not refresh directory. Showing cached results.
              </Text>
              <TouchableOpacity
                onPress={() => refetch()}
                style={styles.inlineRetryBtn}
                hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry refreshing directory"
              >
                <Text style={styles.inlineRetryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <ActiveFiltersBar
            selectedDepartments={selectedDepartments}
            onRemoveDepartment={handleRemoveDepartment}
            onClearAll={handleClearDepartments}
          />

          {isLoading && allTeachers.length === 0 ? (
            <TeacherDirectorySkeleton />
          ) : isError && allTeachers.length === 0 ? (
            <TeacherDirectoryEmptyState
              hasFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
              isError={true}
              onRetry={refetch}
            />
          ) : allTeachers.length === 0 ? (
            <TeacherDirectoryEmptyState
              hasFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />
          ) : (
            <FlatList
              data={allTeachers}
              renderItem={renderItem}
              keyExtractor={keyExtractor}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.4}
              ListFooterComponent={renderListFooter}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching && !isFetchingNextPage}
                  onRefresh={refetch}
                  colors={[THEME.primary]}
                  tintColor={THEME.primary}
                />
              }
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              windowSize={5}
              removeClippedSubviews={Platform.OS === "android"}
            />
          )}
        </View>

        <DirectoryFilterModal
          visible={isFilterModalOpen}
          onClose={handleCloseFilter}
          selectedDepartments={selectedDepartments}
          availableDepartments={availableDepartments}
          onApplyDepartments={handleApplyDepartments}
          topInset={insets.top}
          bottomInset={insets.bottom}
        />

        <TeacherDetailModal
          teacher={selectedTeacher}
          visible={isDetailOpen}
          onClose={handleCloseDetail}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  mainWrapper: {
    flex: 1,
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
    backgroundColor: colors.semantic.amber.soft,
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
    minHeight: 32,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: THEME.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  inlineRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 128,
  },
  listFooterLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 8,
  },
  listFooterLoadingText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: THEME.textSecondary,
  },
  listFooterError: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
  },
  listFooterErrorText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.semantic.red.accent,
  },
  listFooterEnd: {
    alignItems: "center",
    paddingVertical: 20,
  },
  listFooterEndText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: THEME.textMuted,
  },
  listFooterSpacer: {
    height: 24,
  },
});
