import React from "react";
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";
import { AcademicCalendarItem, AcademicEventItem } from "@/services/calendar-service";
import { fontFamily } from "@/theme/typography";
import { BENTO_COLORS, CATEGORY_VISUALS } from "../constants";
import { WeekGroup } from "../utils/grouping";
import { ActionTilesRow } from "./ActionTilesRow";
import { AdminCalendarDetailSkeleton } from "./AdminCalendarSkeleton";
import { CalendarHeroBentoGrid } from "./CalendarHeroBentoGrid";
import { WeekBentoContainer } from "./WeekBentoContainer";
import { adminCalendarSharedStyles } from "./adminCalendarStyles";

const DETAIL_FILTER_LABELS: Record<string, string> = {
  ALL: "All",
  CLASS: "Classes",
  EXAM: "Exams",
  HOLIDAY: "Holidays",
  DEADLINE: "Deadlines",
  REGISTRATION: "Registration",
  MAKEUP_CLASS: "Makeup",
  RESULT: "Results",
  ACADEMIC: "Academic",
  OTHER: "Other",
};

const DETAIL_FILTER_ORDER: string[] = [
  "ALL",
  "CLASS",
  "EXAM",
  "HOLIDAY",
  "DEADLINE",
  "REGISTRATION",
  "MAKEUP_CLASS",
  "RESULT",
  "ACADEMIC",
  "OTHER",
];

interface AdminCalendarDetailViewProps {
  isTablet: boolean;
  isOffline: boolean;
  selectedCalendar?: AcademicCalendarItem | null;
  isLoadingCalendarDetail: boolean;
  isErrorCalendarDetail: boolean;
  onRetryCalendarDetail: () => void;
  selectedCategoryFilter: string;
  onSelectCategoryFilter: (category: string) => void;
  categoryCounts: Record<string, number>;
  filteredEventsCount: number;
  weekGroups: WeekGroup[];
  onBack: () => void;
  onExportCsv: () => void;
  onManageCohorts: () => void;
  onAddEvent: (weekNumber?: number | null) => void;
  onImportCsv: () => void;
  onPreview: () => void;
  onArchiveCalendar: () => void;
  onEditEvent: (event: AcademicEventItem) => void;
  onPromptDeleteEvent: (eventId: string, title: string) => void;
}

export const AdminCalendarDetailView: React.FC<AdminCalendarDetailViewProps> = ({
  isTablet,
  isOffline,
  selectedCalendar,
  isLoadingCalendarDetail,
  isErrorCalendarDetail,
  onRetryCalendarDetail,
  selectedCategoryFilter,
  onSelectCategoryFilter,
  categoryCounts,
  filteredEventsCount,
  weekGroups,
  onBack,
  onExportCsv,
  onManageCohorts,
  onAddEvent,
  onImportCsv,
  onPreview,
  onArchiveCalendar,
  onEditEvent,
  onPromptDeleteEvent,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <>
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, 28) }]}>
        <View
          style={[
            styles.topHeaderInner,
            isTablet && adminCalendarSharedStyles.tabletConstraint,
          ]}
        >
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.headerIconBtn,
              pressed && adminCalendarSharedStyles.btnPressed,
            ]}
            android_ripple={{ color: "rgba(15, 23, 42, 0.08)", borderless: true }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Back to calendar list"
          >
            <Feather name="arrow-left" size={18} color={colors.navyInk} />
          </Pressable>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerSemesterText} numberOfLines={1}>
              {selectedCalendar
                ? `${selectedCalendar.semester} ${selectedCalendar.academicYear || ""}`.trim()
                : "Academic Calendar"}
            </Text>
            <Text style={styles.headerSubtitleText} numberOfLines={1}>
              Academic Cohort Calendar
            </Text>
          </View>

          <View style={styles.headerRightRow}>
            <Pressable
              onPress={onExportCsv}
              style={({ pressed }) => [
                styles.headerIconBtn,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(3, 105, 161, 0.12)", borderless: true }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Export calendar CSV"
            >
              <Feather name="download" size={17} color={colors.semantic.sky.deep} />
            </Pressable>
          </View>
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

      <FlatList<WeekGroup>
        data={!isLoadingCalendarDetail && selectedCalendar ? weekGroups : []}
        keyExtractor={(group) => group.id}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerStyle={[
          styles.detailsScrollContent,
          isTablet && adminCalendarSharedStyles.tabletConstraint,
          { paddingBottom: Math.max(insets.bottom + 112, 124) },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          !isLoadingCalendarDetail && selectedCalendar ? (
            <>
              <CalendarHeroBentoGrid
                calendar={selectedCalendar}
                onManageCohorts={onManageCohorts}
              />

              <ActionTilesRow
                onAddEvent={() => onAddEvent()}
                onImport={onImportCsv}
                onPreview={onPreview}
                onArchive={onArchiveCalendar}
                isArchived={selectedCalendar.status === "ARCHIVED"}
              />

              <View style={styles.streamHeaderRow}>
                <View style={styles.streamTitleLeft}>
                  <View style={styles.streamDot} />
                  <Text style={styles.streamHeading}>Timeline Stream</Text>
                  <View style={styles.nodesBadge}>
                    <Text style={styles.nodesBadgeText} maxFontSizeMultiplier={1.2}>
                      {filteredEventsCount} Nodes
                    </Text>
                  </View>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryFilterScroll}
              >
                {DETAIL_FILTER_ORDER.map((key) => {
                  const isSelected = selectedCategoryFilter === key;
                  const count = categoryCounts[key] || 0;
                  const visual = key !== "ALL"
                    ? CATEGORY_VISUALS[key as keyof typeof CATEGORY_VISUALS]
                    : undefined;
                  const label = DETAIL_FILTER_LABELS[key] ?? key;

                  return (
                    <Pressable
                      key={key}
                      style={({ pressed }) => [
                        styles.catFilterPill,
                        isSelected && styles.catFilterPillActive,
                        pressed && adminCalendarSharedStyles.btnPressed,
                      ]}
                      android_ripple={{
                        color: isSelected
                          ? "rgba(255, 255, 255, 0.16)"
                          : "rgba(15, 23, 42, 0.08)",
                      }}
                      onPress={() => onSelectCategoryFilter(key)}
                      accessible={true}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${label}, ${count} events`}
                    >
                      {visual && (
                        <View
                          style={[styles.filterDot, { backgroundColor: visual.text }]}
                        />
                      )}
                      <Text
                        style={[
                          styles.catFilterPillText,
                          isSelected && styles.catFilterPillTextActive,
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {label} ({count})
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null
        }
        renderItem={({ item: group }) => (
          <WeekBentoContainer
            group={group}
            onAddEventToWeek={onAddEvent}
            onEditEvent={onEditEvent}
            onDeleteEvent={(ev) => onPromptDeleteEvent(ev.id, ev.title)}
          />
        )}
        ListEmptyComponent={
          isLoadingCalendarDetail ? (
            <AdminCalendarDetailSkeleton />
          ) : isErrorCalendarDetail && !selectedCalendar ? (
            <View style={adminCalendarSharedStyles.emptyCard}>
              <Feather
                name="alert-circle"
                size={40}
                color={colors.semantic.red.accent}
                style={{ marginBottom: 12 }}
              />
              <Text style={adminCalendarSharedStyles.emptyTitle}>
                Unable to Load Calendar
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
                onPress={onRetryCalendarDetail}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry loading calendar details"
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
          ) : !selectedCalendar ? (
            <View style={adminCalendarSharedStyles.centerBox}>
              <Text style={adminCalendarSharedStyles.emptyTitle}>
                Academic Calendar Not Found
              </Text>
            </View>
          ) : (
            <View style={adminCalendarSharedStyles.emptyCard}>
              <Feather name="calendar" size={36} color={colors.slate500} />
              <Text style={adminCalendarSharedStyles.emptyTitle}>
                No Nodes Match Filter
              </Text>
              <Text style={adminCalendarSharedStyles.emptyDesc}>
                Try selecting a different category filter or choose &quot;All&quot;.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  adminCalendarSharedStyles.emptyCreateBtn,
                  pressed && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
                onPress={() => onSelectCategoryFilter("ALL")}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Reset category filters"
              >
                <Text
                  style={adminCalendarSharedStyles.emptyCreateBtnText}
                  maxFontSizeMultiplier={1.2}
                >
                  Reset Filters
                </Text>
              </Pressable>
            </View>
          )
        }
      />
    </>
  );
};

const styles = StyleSheet.create({
  topHeader: {
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  topHeaderInner: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    elevation: 1,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  headerSemesterText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.3,
  },
  headerSubtitleText: {
    fontSize: 11,
    fontWeight: "500",
    color: "#64748b",
    marginTop: 1,
  },
  headerRightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailsScrollContent: {
    padding: 16,
    paddingBottom: 130,
  },
  streamHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    marginTop: 4,
  },
  streamTitleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  streamDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.semantic.indigo.solid,
  },
  streamHeading: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.2,
  },
  nodesBadge: {
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  nodesBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  categoryFilterScroll: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 14,
    paddingVertical: 2,
  },
  catFilterPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  catFilterPillActive: {
    backgroundColor: BENTO_COLORS.heroNavy,
    borderColor: BENTO_COLORS.heroNavy,
  },
  catFilterPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  catFilterPillTextActive: {
    color: colors.white,
  },
  filterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
