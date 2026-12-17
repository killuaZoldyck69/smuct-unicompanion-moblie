import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  BackHandler,
  Platform,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors } from "@/theme/colors";
import { formatDisplayDate, formatShortMonthDay } from "@/utils/calendar-date";

import {
  useAcademicCalendars,
  useCurrentAcademicCalendar,
} from "@/features/schedule/useSchedule";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { AcademicCalendarItem } from "@/services/calendar-service";
import { BENTO_COLORS, fontFamily, titleFontFamily } from "./constants";
import {
  resolveCalendarMeta,
  toISODateString,
  groupEventsChronologically,
  findTargetScrollDate,
  calculateSemesterDuration,
  isEventOnDate,
} from "./utils";
import { TimelineEventCard } from "./components/timeline-event-card";
import { CalendarDateStrip } from "./components/calendar-date-strip";
import { CalendarFilterItem, CalendarFilterPills } from "./components/calendar-filter-pills";
import {
  CalendarHeaderLoadingSkeleton,
  CalendarLoadingState,
  CalendarErrorState,
  CalendarEmptyState,
} from "./components/calendar-states";
import { ChronologicalDateGroup, WeekHeadingInfo } from "./utils";

export { BENTO_COLORS, CATEGORY_CONFIG } from "./constants";
export { formatEventDate, getMonthAndDay } from "./utils";

const ACADEMIC_CALENDAR_HEADER_BG = require("@/assets/header-bg-images/academic-calendar-bg.png");

// ─── Sub-components ──────────────────────────────────────────────────────────

interface WeekBannerProps {
  info: WeekHeadingInfo;
}

const WeekBanner = React.memo(function WeekBanner({ info }: WeekBannerProps) {
  return (
    <View style={subStyles.weekDivider}>
      <View style={[subStyles.weekBanner, info.isCurrentWeek && subStyles.weekBannerCurrent]}>
        <View style={subStyles.weekBannerLeft}>
          <View style={[subStyles.weekIcon, info.isCurrentWeek && subStyles.weekIconCurrent]}>
            <Feather
              name="flag"
              size={12}
              color={info.isCurrentWeek ? colors.white : colors.semantic.sky.deep}
            />
          </View>
          <Text
            style={[subStyles.weekTitle, info.isCurrentWeek && subStyles.weekTitleCurrent]}
            maxFontSizeMultiplier={1.2}
          >
            WEEK {String(info.weekNumber).padStart(2, "0")}
          </Text>
        </View>

        <View style={subStyles.weekBannerRight}>
          {info.isCurrentWeek && (
            <View style={subStyles.currentWeekPill}>
              <View style={subStyles.activeDot} />
              <Text style={subStyles.currentWeekText} maxFontSizeMultiplier={1.15}>
                CURRENT WEEK
              </Text>
            </View>
          )}
          {info.hasExam && (
            <View style={subStyles.examPill}>
              <Feather
                name="alert-circle"
                size={10}
                color={colors.semantic.amber.deep}
                style={{ marginRight: 3 }}
              />
              <Text style={subStyles.examPillText} maxFontSizeMultiplier={1.15}>
                EXAM WEEK
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
});

interface SemesterBarProps {
  months: number;
  days: number;
  startDate: string;
  endDate: string;
}

const SemesterBar = React.memo(function SemesterBar({
  months,
  days,
  startDate,
  endDate,
}: SemesterBarProps) {
  const duration =
    months > 0
      ? `${months} Month${months !== 1 ? "s" : ""}${days > 0 ? ` ${days} Day${days !== 1 ? "s" : ""}` : ""}`
      : `${days} Day${days !== 1 ? "s" : ""}`;

  return (
    <View style={subStyles.semesterBar}>
      <View style={subStyles.semesterLeft}>
        <Feather name="clock" size={12} color={colors.slate600} />
        <Text style={subStyles.semesterLabel} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          Full Semester
        </Text>
        <View style={subStyles.semesterDot} />
        <Text style={subStyles.semesterDuration} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {duration}
        </Text>
      </View>
      <Text style={subStyles.semesterRange} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {formatShortMonthDay(startDate)} – {formatDisplayDate(endDate)}
      </Text>
    </View>
  );
});

interface DateGroupHeaderProps {
  displayDate: string;
  isToday: boolean;
  isSelected: boolean;
  eventCount: number;
}

const DateGroupHeader = React.memo(function DateGroupHeader({
  displayDate,
  isToday,
  isSelected,
  eventCount,
}: DateGroupHeaderProps) {
  return (
    <View style={subStyles.dateHeaderRow}>
      <View style={subStyles.dateHeaderLeft}>
        <Text
          style={[subStyles.dateHeading, (isToday || isSelected) && subStyles.dateHeadingActive]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          {displayDate}
        </Text>
        {isToday && (
          <View style={subStyles.todayPill}>
            <Text style={subStyles.todayPillText} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              TODAY
            </Text>
          </View>
        )}
      </View>
      <Text style={subStyles.eventCount} maxFontSizeMultiplier={1.2}>
        {eventCount} {eventCount === 1 ? "event" : "events"}
      </Text>
    </View>
  );
});

// ─── Styles for sub-components ───────────────────────────────────────────────

const subStyles = StyleSheet.create({
  weekDivider: {
    marginTop: 14,
    marginBottom: 12,
  },
  weekBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.adminBackground,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 12,
    gap: 8,
  },
  weekBannerCurrent: {
    backgroundColor: colors.semantic.sky.tint,
    borderColor: colors.semantic.sky.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.semantic.sky.deep,
    elevation: 1,
  },
  weekBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  weekIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: colors.semantic.sky.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  weekIconCurrent: {
    backgroundColor: colors.semantic.sky.deep,
  },
  weekTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.slate700,
    letterSpacing: 0.8,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  weekTitleCurrent: {
    color: colors.semantic.sky.deep,
    fontWeight: "900",
  },
  weekBannerRight: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 6,
  },
  currentWeekPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.soft,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorderStrong,
    gap: 5,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.semantic.emerald.accent,
  },
  currentWeekText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.emerald.darkText,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  examPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.amber.soft,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  examPillText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.amber.darkText,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  semesterBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: colors.adminBackground,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: 8,
  },
  semesterLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },
  semesterLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate600,
    includeFontPadding: false,
  },
  semesterDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.slate500,
  },
  semesterDuration: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.navyInk,
    flexShrink: 1,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  semesterRange: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: colors.slate600,
    flexShrink: 1,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  dateHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingLeft: 4,
    paddingRight: 4,
    gap: 8,
  },
  dateHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  dateHeading: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.2,
    flexShrink: 1,
    includeFontPadding: false,
  },
  dateHeadingActive: {
    color: colors.semantic.sky.deep,
  },
  todayPill: {
    backgroundColor: colors.semantic.blue.soft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  todayPillText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "900",
    color: colors.semantic.blue.deep,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  eventCount: {
    fontFamily,
    fontSize: 11.5,
    color: colors.slate600,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});

// ─── Screen ──────────────────────────────────────────────────────────────────

export interface AcademicCalendarScreenProps {
  previewCalendar?: AcademicCalendarItem | null;
  onClosePreview?: () => void;
}

export function AcademicCalendarScreen({
  previewCalendar,
  onClosePreview,
}: AcademicCalendarScreenProps = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const { isOffline } = useNetworkStatus();
  const isPreviewMode = Boolean(previewCalendar);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedDate, setSelectedDate] = useState<string | null>(() =>
    toISODateString(new Date()),
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const mainListRef = useRef<FlatList<ChronologicalDateGroup>>(null);
  const autoScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAutoScrolled = useRef(false);

  const clearAutoScrollTimer = useCallback(() => {
    if (autoScrollTimerRef.current) {
      clearTimeout(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return clearAutoScrollTimer;
  }, [clearAutoScrollTimer]);

  const {
    data: currentCalendar,
    isLoading: isLoadingCurrent,
    isError: isErrorCurrent,
    refetch: refetchCurrent,
  } = useCurrentAcademicCalendar(!isPreviewMode);

  const shouldFetchFallbackList =
    !isPreviewMode && !isLoadingCurrent && !currentCalendar;

  const {
    data: calendars,
    isLoading: isLoadingAll,
    isError: isErrorAll,
    refetch: refetchAll,
  } = useAcademicCalendars(shouldFetchFallbackList);

  const isLoading = isPreviewMode
    ? false
    : isLoadingCurrent || (shouldFetchFallbackList && isLoadingAll);
  const isError = isPreviewMode ? false : isErrorCurrent && isErrorAll;

  const activeCalendar =
    previewCalendar ||
    currentCalendar ||
    calendars?.find((c) => c.status === "PUBLISHED") ||
    calendars?.[0] ||
    null;

  const semesterLabel = activeCalendar?.semester
    ? `${activeCalendar.semester}${activeCalendar.academicYear ? ` ${activeCalendar.academicYear}` : ""}`
    : "University Schedule";

  const { allEvents, currentWeekNumber, totalCount } = useMemo(
    () => resolveCalendarMeta(activeCalendar?.events ?? []),
    [activeCalendar?.events],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: totalCount };
    allEvents.forEach((ev) => {
      counts[ev.category] = (counts[ev.category] ?? 0) + 1;
    });
    return counts;
  }, [allEvents, totalCount]);

  const semesterDuration = useMemo(
    () => calculateSemesterDuration(allEvents),
    [allEvents],
  );

  const filteredEvents = useMemo(
    () =>
      selectedCategory === "ALL"
        ? allEvents
        : allEvents.filter((ev) => ev.category === selectedCategory),
    [allEvents, selectedCategory],
  );

  const chronologicalGroups = useMemo(
    () => groupEventsChronologically(filteredEvents, currentWeekNumber),
    [filteredEvents, currentWeekNumber],
  );

  const categoryFilterList = useMemo<CalendarFilterItem[]>(
    () => [
      { key: "ALL", label: "All Events", count: categoryCounts.ALL ?? 0 },
      { key: "CLASS", label: "Classes", count: categoryCounts.CLASS ?? 0 },
      { key: "EXAM", label: "Exams", count: categoryCounts.EXAM ?? 0 },
      { key: "HOLIDAY", label: "Holidays", count: categoryCounts.HOLIDAY ?? 0 },
      { key: "REGISTRATION", label: "Registration", count: categoryCounts.REGISTRATION ?? 0 },
      { key: "DEADLINE", label: "Deadlines", count: categoryCounts.DEADLINE ?? 0 },
      { key: "MAKEUP_CLASS", label: "Makeup", count: categoryCounts.MAKEUP_CLASS ?? 0 },
      { key: "RESULT", label: "Results", count: categoryCounts.RESULT ?? 0 },
      { key: "ACADEMIC", label: "Academic", count: categoryCounts.ACADEMIC ?? 0 },
      { key: "OTHER", label: "Other", count: categoryCounts.OTHER ?? 0 },
    ],
    [categoryCounts],
  );

  const scrollToTargetDate = useCallback(
    (targetDate: string, animated = true) => {
      const bestDate = findTargetScrollDate(chronologicalGroups, targetDate);
      if (!bestDate) return;
      const index = chronologicalGroups.findIndex((g) => g.dateString === bestDate);
      if (index < 0) return;
      mainListRef.current?.scrollToIndex({ index, animated, viewPosition: 0 });
    },
    [chronologicalGroups],
  );

  const handleScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      mainListRef.current?.scrollToOffset({
        offset: Math.max(0, info.averageItemLength * info.index),
        animated: true,
      });
      clearAutoScrollTimer();
      autoScrollTimerRef.current = setTimeout(() => {
        mainListRef.current?.scrollToIndex({
          index: info.index,
          animated: true,
          viewPosition: 0,
        });
      }, 150);
    },
    [clearAutoScrollTimer],
  );

  useEffect(() => {
    if (!hasAutoScrolled.current && chronologicalGroups.length > 0 && selectedDate) {
      const target = findTargetScrollDate(chronologicalGroups, selectedDate);
      if (target) {
        hasAutoScrolled.current = true;
        clearAutoScrollTimer();
        autoScrollTimerRef.current = setTimeout(() => scrollToTargetDate(target, true), 250);
        return clearAutoScrollTimer;
      }
    }
  }, [chronologicalGroups, selectedDate, scrollToTargetDate, clearAutoScrollTimer]);

  const handleSelectDate = useCallback(
    (dateStr: string | null) => {
      setSelectedDate(dateStr);
      if (dateStr) scrollToTargetDate(dateStr, true);
    },
    [scrollToTargetDate],
  );

  const handleSelectCategory = useCallback(
    (category: string) => {
      setSelectedCategory(category);
      hasAutoScrolled.current = false;
      clearAutoScrollTimer();
    },
    [clearAutoScrollTimer],
  );

  const handleBack = useCallback(() => {
    if (isPreviewMode && onClosePreview) {
      onClosePreview();
      return;
    }
    const todayStr = toISODateString(new Date());
    if (selectedDate && selectedDate !== todayStr) {
      setSelectedDate(todayStr);
      scrollToTargetDate(todayStr, true);
      return;
    }
    router.replace("/(tabs)/menu");
  }, [isPreviewMode, onClosePreview, selectedDate, router, scrollToTargetDate]);

  const onRefresh = useCallback(async () => {
    if (isPreviewMode || isOffline) {
      return;
    }
    setIsRefreshing(true);
    hasAutoScrolled.current = false;
    clearAutoScrollTimer();
    try {
      const currentRes = await refetchCurrent();
      if (!currentRes.data) {
        await refetchAll();
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isPreviewMode, isOffline, refetchCurrent, refetchAll, clearAutoScrollTimer]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack]);

  const showTimelineList =
    !isLoading &&
    !(isError && !activeCalendar) &&
    Boolean(activeCalendar) &&
    allEvents.length > 0;

  const renderDateGroupItem = useCallback(
    ({ item: group, index: groupIndex }: { item: ChronologicalDateGroup; index: number }) => {
      const isSelected =
        Boolean(selectedDate) &&
        (selectedDate === group.dateString ||
          group.events.some((ev) => isEventOnDate(ev, selectedDate!)));
      const isLastGroup = groupIndex === chronologicalGroups.length - 1;

      return (
        <View style={[styles.dateGroup, group.isPast && styles.dateGroupPast]}>
          {group.weekHeading && <WeekBanner info={group.weekHeading} />}

          <DateGroupHeader
            displayDate={group.displayDate}
            isToday={group.isToday}
            isSelected={isSelected}
            eventCount={group.events.length}
          />

          {group.events.map((ev, evIdx) => (
            <TimelineEventCard
              key={ev.id}
              event={ev}
              isLast={isLastGroup && evIdx === group.events.length - 1}
              highlight={isSelected}
            />
          ))}
        </View>
      );
    },
    [chronologicalGroups.length, selectedDate],
  );

  const keyExtractorGroup = useCallback(
    (item: ChronologicalDateGroup) => item.dateString,
    [],
  );

  return (
    <SafeAreaView style={styles.safe} edges={isPreviewMode ? [] : ["top"]}>
      <StatusBar style="dark" />

      <View style={[styles.navHeader, isTablet && styles.tabletConstraint]}>
        <View style={styles.navTitleBox}>
          <Text
            style={styles.navTitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
            accessibilityRole="header"
          >
            Academic Calendar
          </Text>
          <Text
            style={styles.navSubtitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            {isPreviewMode ? `Student Preview • ${semesterLabel}` : semesterLabel}
          </Text>
        </View>

        <View
          style={styles.headerIllustrationWrap}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessible={false}
        >
          <Image
            source={ACADEMIC_CALENDAR_HEADER_BG}
            style={styles.headerIllustration}
            contentFit="contain"
            contentPosition="right center"
            accessible={false}
          />
        </View>
      </View>

      {isOffline && !isPreviewMode && (
        <View style={[styles.offlineBanner, isTablet && styles.tabletConstraint]}>
          <Feather name="wifi-off" size={14} color={colors.semantic.amber.darkText} />
          <Text style={styles.offlineBannerText} maxFontSizeMultiplier={1.2}>
            {activeCalendar
              ? "Offline mode — showing cached schedule"
              : "Offline mode — connect to load the academic calendar"}
          </Text>
        </View>
      )}

      <View style={styles.fixedTop}>
        <View style={isTablet ? styles.tabletConstraint : undefined}>
          {isLoading ? (
            <CalendarHeaderLoadingSkeleton />
          ) : (
            <>
              <CalendarDateStrip
                events={allEvents}
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
              />
              <CalendarFilterPills
                filters={categoryFilterList}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
              />
              {semesterDuration && (
                <SemesterBar
                  months={semesterDuration.months}
                  days={semesterDuration.days}
                  startDate={semesterDuration.startDate}
                  endDate={semesterDuration.endDate}
                />
              )}
            </>
          )}
        </View>
      </View>

      <FlatList
        ref={mainListRef}
        data={showTimelineList ? chronologicalGroups : []}
        keyExtractor={keyExtractorGroup}
        renderItem={renderDateGroupItem}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.tabletConstraint,
          {
            paddingBottom: isPreviewMode
              ? insets.bottom > 0
                ? insets.bottom + 40
                : 56
              : insets.bottom > 0
                ? insets.bottom + 112
                : 124,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          isPreviewMode ? undefined : (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[BENTO_COLORS.deepNavy]}
              tintColor={BENTO_COLORS.deepNavy}
            />
          )
        }
        ListEmptyComponent={
          isLoading ? (
            <CalendarLoadingState />
          ) : isError && !activeCalendar ? (
            <CalendarErrorState onRetry={onRefresh} />
          ) : !activeCalendar || allEvents.length === 0 ? (
            <CalendarEmptyState />
          ) : (
            <View style={styles.emptyFilter}>
              <View style={styles.emptyFilterIcon}>
                <Feather name="calendar" size={24} color={colors.slate600} />
              </View>
              <Text style={styles.emptyFilterTitle}>
                No {selectedCategory} Events
              </Text>
              <Text style={styles.emptyFilterDesc}>
                There are no scheduled events found under this category.
              </Text>
              <Pressable
                onPress={() => setSelectedCategory("ALL")}
                style={({ pressed }) => [styles.showAllBtn, pressed && styles.btnPressed]}
                android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Show all events"
              >
                <Text style={styles.showAllBtnText} maxFontSizeMultiplier={1.2}>
                  Show All Events
                </Text>
              </Pressable>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

// ─── Screen styles ───────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
  },
  tabletConstraint: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: BENTO_COLORS.background,
  },
  btnPressed: {
    opacity: 0.85,
  },
  navTitleBox: {
    flex: 1,
    minWidth: 0,
    marginRight: 6,
  },
  headerIllustrationWrap: {
    width: 116,
    height: 76,
    marginVertical: -6,
    marginRight: -6,
    justifyContent: "center",
    alignItems: "flex-end",
    flexShrink: 0,
  },
  headerIllustration: {
    width: 152,
    height: 96,
    opacity: 0.95,
  },
  navTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
    includeFontPadding: false,
  },
  navSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BENTO_COLORS.subtleText,
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  offlineBannerText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
    flex: 1,
    includeFontPadding: false,
  },
  fixedTop: {
    backgroundColor: BENTO_COLORS.background,
    paddingTop: 4,
    zIndex: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  dateGroup: {
    marginBottom: 16,
  },
  dateGroupPast: {
    opacity: 0.68,
  },
  emptyFilter: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.slate200,
    marginTop: 20,
    elevation: 1,
  },
  emptyFilterIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyFilterTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    marginBottom: 4,
  },
  emptyFilterDesc: {
    fontFamily,
    fontSize: 12.5,
    color: BENTO_COLORS.subtleText,
    textAlign: "center",
    marginBottom: 18,
    lineHeight: 18,
  },
  showAllBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: BENTO_COLORS.pillRadius,
    backgroundColor: colors.semantic.sky.deep,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  showAllBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
});
