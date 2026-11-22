import React from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";
import { AcademicCalendarItem, CalendarStatus } from "@/services/calendar-service";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import {
  AdminCalendarListSkeleton,
  AdminStatusTabsSkeleton,
} from "./AdminCalendarSkeleton";
import { CalendarListCard } from "./CalendarListCard";
import { adminCalendarSharedStyles } from "./adminCalendarStyles";

interface AdminCalendarListViewProps {
  isTablet: boolean;
  isOffline: boolean;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  selectedStatusTab: "ALL" | CalendarStatus;
  onSelectStatusTab: (tab: "ALL" | CalendarStatus) => void;
  statusTabs: Array<{ key: "ALL" | CalendarStatus; label: string }>;
  calendars: AcademicCalendarItem[];
  filteredCalendars: AcademicCalendarItem[];
  pagination: { page: number; totalPages: number };
  page: number;
  onPageChange: (updater: (current: number) => number) => void;
  isLoadingCalendars: boolean;
  isErrorCalendars: boolean;
  onRetryCalendars: () => void;
  onOpenCreateChoice: () => void;
  onOpenDetail: (id: string) => void;
  onStatusChange: (id: string, status: CalendarStatus) => void;
  onDuplicateCalendar: (id: string) => void;
  onDeleteCalendar: (id: string, title?: string) => void;
  onExportCsv: (id: string, semester: string, academicYear?: number) => void;
}

export const AdminCalendarListView: React.FC<AdminCalendarListViewProps> = ({
  isTablet,
  isOffline,
  searchQuery,
  onSearchChange,
  selectedStatusTab,
  onSelectStatusTab,
  statusTabs,
  calendars,
  filteredCalendars,
  pagination,
  page,
  onPageChange,
  isLoadingCalendars,
  isErrorCalendars,
  onRetryCalendars,
  onOpenCreateChoice,
  onOpenDetail,
  onStatusChange,
  onDuplicateCalendar,
  onDeleteCalendar,
  onExportCsv,
}) => {
  const insets = useSafeAreaInsets();
  const totalPages = Math.max(1, pagination.totalPages);

  return (
    <>
      <View
        style={[
          styles.fixedHeaderContainer,
          { paddingTop: Math.max(insets.top + 8, 28) },
        ]}
      >
        <View style={isTablet ? adminCalendarSharedStyles.tabletConstraint : undefined}>
          <View style={styles.pageHeader}>
            <Text style={styles.pageTitle} maxFontSizeMultiplier={1.25}>
              Academic Calendars & Terms
            </Text>
            <Text style={styles.pageSubtitle} maxFontSizeMultiplier={1.2}>
              Manage institutional timelines, exam periods, and semester schedules.
            </Text>
          </View>

          <View style={styles.actionSearchRow}>
            <View style={styles.searchBox}>
              <Feather name="search" size={15} color={colors.slate600} />
              <TextInput
                style={styles.searchBoxInput}
                placeholder="Search calendars, terms..."
                placeholderTextColor={colors.slate500}
                value={searchQuery}
                onChangeText={onSearchChange}
                autoCorrect={false}
                clearButtonMode="while-editing"
                returnKeyType="search"
                accessibilityLabel="Search calendars and terms"
              />
              {searchQuery.length > 0 && (
                <Pressable
                  onPress={() => onSearchChange("")}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search query"
                >
                  <Feather name="x" size={14} color={colors.slate600} />
                </Pressable>
              )}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.createBtn,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
              onPress={onOpenCreateChoice}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Create Calendar"
            >
              <Feather name="plus" size={15} color={colors.white} />
              <Text style={styles.createBtnText} maxFontSizeMultiplier={1.2}>
                Create
              </Text>
            </Pressable>
          </View>

          {isLoadingCalendars ? (
            <AdminStatusTabsSkeleton />
          ) : (
            <View style={styles.filterTabsContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterTabsScroll}
              >
                {statusTabs.map((tab) => {
                  const isSelected = selectedStatusTab === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      style={({ pressed }) => [
                        styles.filterTabPill,
                        isSelected && styles.filterTabPillActive,
                        pressed && adminCalendarSharedStyles.btnPressed,
                      ]}
                      android_ripple={{
                        color: isSelected
                          ? "rgba(255, 255, 255, 0.16)"
                          : "rgba(15, 23, 42, 0.08)",
                      }}
                      onPress={() => onSelectStatusTab(tab.key)}
                      accessible={true}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${tab.label} calendars`}
                    >
                      <Text
                        style={[
                          styles.filterTabPillText,
                          isSelected && styles.filterTabPillActiveText,
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>
      </View>

      {isOffline && (
        <View
          style={[
            adminCalendarSharedStyles.offlineBanner,
            isTablet && adminCalendarSharedStyles.tabletConstraint,
          ]}
        >
          <Feather name="wifi-off" size={14} color={colors.semantic.amber.darkText} />
          <Text style={adminCalendarSharedStyles.offlineBannerText} maxFontSizeMultiplier={1.2}>
            Offline mode — editing and syncing require an internet connection
          </Text>
        </View>
      )}

      <FlatList<AcademicCalendarItem>
        style={styles.cardsScrollView}
        contentContainerStyle={[
          styles.listContent,
          isTablet && adminCalendarSharedStyles.tabletConstraint,
          { paddingBottom: Math.max(insets.bottom + 112, 128) },
        ]}
        showsVerticalScrollIndicator={false}
        data={!isLoadingCalendars && !(isErrorCalendars && calendars.length === 0) ? filteredCalendars : []}
        keyExtractor={(item) => item.id}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        renderItem={({ item: cal }) => (
          <CalendarListCard
            calendar={cal}
            onOpenDetail={onOpenDetail}
            onStatusChange={onStatusChange}
            onDuplicate={onDuplicateCalendar}
            onDelete={onDeleteCalendar}
            onExportCsv={onExportCsv}
          />
        )}
        ListFooterComponent={
          !isLoadingCalendars && calendars.length > 0 ? (
            <View style={styles.paginationBar}>
              <Pressable
                style={({ pressed }) => [
                  styles.paginationButton,
                  page <= 1 && styles.paginationButtonDisabled,
                  pressed && page > 1 && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(15, 23, 42, 0.1)" }}
                disabled={page <= 1}
                onPress={() => onPageChange((current) => Math.max(1, current - 1))}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: page <= 1 }}
                accessibilityLabel="Previous page"
              >
                <Text style={styles.paginationButtonText} maxFontSizeMultiplier={1.2}>
                  Previous
                </Text>
              </Pressable>

              <Text style={styles.paginationText} maxFontSizeMultiplier={1.2}>
                Page {pagination.page} / {totalPages}
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.paginationButton,
                  page >= totalPages && styles.paginationButtonDisabled,
                  pressed && page < totalPages && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(15, 23, 42, 0.1)" }}
                disabled={page >= totalPages}
                onPress={() => onPageChange((current) => Math.min(totalPages, current + 1))}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: page >= totalPages }}
                accessibilityLabel="Next page"
              >
                <Text style={styles.paginationButtonText} maxFontSizeMultiplier={1.2}>
                  Next
                </Text>
              </Pressable>
            </View>
          ) : null
        }
        ListEmptyComponent={
          isLoadingCalendars ? (
            <AdminCalendarListSkeleton />
          ) : isErrorCalendars && calendars.length === 0 ? (
            <View style={adminCalendarSharedStyles.emptyCard}>
              <Feather
                name="alert-circle"
                size={40}
                color={colors.semantic.red.accent}
                style={{ marginBottom: 12 }}
              />
              <Text style={adminCalendarSharedStyles.emptyTitle}>
                Unable to Load Calendars
              </Text>
              <Text style={adminCalendarSharedStyles.emptyDesc}>
                Check your connection or wait a moment while the server wakes up, then retry.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  adminCalendarSharedStyles.emptyCreateBtn,
                  pressed && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
                onPress={onRetryCalendars}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry loading calendars"
              >
                <Feather name="refresh-cw" size={15} color={colors.white} />
                <Text
                  style={adminCalendarSharedStyles.emptyCreateBtnText}
                  maxFontSizeMultiplier={1.2}
                >
                  Try Again
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={adminCalendarSharedStyles.emptyCard}>
              <Feather
                name="calendar"
                size={40}
                color={colors.slate500}
                style={{ marginBottom: 12 }}
              />
              <Text style={adminCalendarSharedStyles.emptyTitle}>
                {searchQuery.trim() ? "No Matching Calendars" : "No Calendars Found"}
              </Text>
              <Text style={adminCalendarSharedStyles.emptyDesc}>
                {searchQuery.trim()
                  ? `No academic calendars match "${searchQuery.trim()}".`
                  : `No ${selectedStatusTab.toLowerCase()} academic calendars found.`}
              </Text>
              {searchQuery.trim().length > 0 ? (
                <Pressable
                  style={({ pressed }) => [
                    adminCalendarSharedStyles.emptyCreateBtn,
                    pressed && adminCalendarSharedStyles.btnPressed,
                  ]}
                  android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
                  onPress={() => onSearchChange("")}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                >
                  <Feather name="x" size={15} color={colors.white} />
                  <Text
                    style={adminCalendarSharedStyles.emptyCreateBtnText}
                    maxFontSizeMultiplier={1.2}
                  >
                    Clear Search
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  style={({ pressed }) => [
                    adminCalendarSharedStyles.emptyCreateBtn,
                    pressed && adminCalendarSharedStyles.btnPressed,
                  ]}
                  android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
                  onPress={onOpenCreateChoice}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Create Calendar"
                >
                  <Feather name="plus" size={15} color={colors.white} />
                  <Text
                    style={adminCalendarSharedStyles.emptyCreateBtnText}
                    maxFontSizeMultiplier={1.2}
                  >
                    Create Calendar
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
      />
    </>
  );
};

const styles = StyleSheet.create({
  fixedHeaderContainer: {
    backgroundColor: "#f8fafc",
    zIndex: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  pageHeader: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  pageTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.4,
    lineHeight: 30,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: "#64748b",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  actionSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    height: 38,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 8,
  },
  searchBoxInput: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "500",
    color: "#0f172a",
    padding: 0,
  },
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.semantic.emerald.darker,
    paddingHorizontal: 13,
    minHeight: 40,
    borderRadius: 10,
    justifyContent: "center",
    overflow: "hidden",
  },
  createBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  filterTabsContainer: {
    paddingBottom: 14,
  },
  filterTabsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterTabPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    justifyContent: "center",
    overflow: "hidden",
  },
  filterTabPillActive: {
    backgroundColor: colors.navyInk,
    borderColor: colors.navyInk,
  },
  filterTabPillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate700,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  filterTabPillActiveText: {
    color: colors.white,
    fontWeight: "700",
  },
  cardsScrollView: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 130,
  },
  paginationBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.white,
  },
  paginationButton: {
    minWidth: 84,
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  paginationButtonDisabled: {
    opacity: 0.45,
  },
  paginationButtonText: {
    fontFamily,
    color: colors.navyInk,
    fontSize: 12,
    fontWeight: "700",
    includeFontPadding: false,
  },
  paginationText: {
    fontFamily,
    color: colors.slate600,
    fontSize: 12,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
