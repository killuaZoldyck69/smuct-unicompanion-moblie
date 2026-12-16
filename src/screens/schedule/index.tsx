import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  SectionList,
  SectionListRenderItemInfo,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useMyHubsSchedule } from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { colors } from "@/theme/colors";
import {
  BENTO_COLORS,
  ClassRoutineItem,
  DayScheduleSection,
  fontFamily,
  titleFontFamily,
} from "./constants";
import {
  buildTodaySummaryCopy,
  formatDhakaFullDate,
  getDhakaDateParts,
  parseWeeklySchedule,
} from "./utils";
import { ScheduleDayFilters } from "./components/schedule-day-filters";
import { ScheduleTimelineRow } from "./components/schedule-timeline-row";
import { ClassNoticeModal } from "./components/class-notice-modal";
import {
  ScheduleEmpty,
  ScheduleError,
  ScheduleSkeleton,
} from "./components/schedule-states";

const SCHEDULE_HEADER_BG = require("@/assets/header-bg-images/my-schedule-bg.png");

export function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const { isOffline } = useNetworkStatus();
  const { role, isPending: isUserPending } = useCurrentUser();
  const isAdmin = !isUserPending && role === "ADMIN";
  const now = useMinuteClock();

  const todayWeekday = useMemo(
    () => getDhakaDateParts(now).weekday,
    [now],
  );

  const todayFullDate = useMemo(
    () => formatDhakaFullDate(now),
    [now],
  );

  const [selectedDayFilter, setSelectedDayFilter] =
    useState<string>(todayWeekday);
  const prevTodayRef = useRef<string>(todayWeekday);

  useEffect(() => {
    if (prevTodayRef.current !== todayWeekday) {
      const previousToday = prevTodayRef.current;
      prevTodayRef.current = todayWeekday;
      setSelectedDayFilter((current) =>
        current === previousToday ? todayWeekday : current,
      );
    }
  }, [todayWeekday]);

  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [noticeModalItem, setNoticeModalItem] =
    useState<ClassRoutineItem | null>(null);
  const [isNoticeModalVisible, setIsNoticeModalVisible] =
    useState<boolean>(false);

  const {
    data: myHubs,
    isLoading,
    isError,
    refetch,
  } = useMyHubsSchedule(!isUserPending && !isAdmin);

  const onRefresh = useCallback(async () => {
    if (isOffline) return;
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [isOffline, refetch]);

  const { scheduleSections, todayStats } = useMemo(
    () => parseWeeklySchedule(myHubs, now),
    [myHubs, now],
  );

  const daysWithClasses = useMemo(
    () => new Set(scheduleSections.map((s) => s.title)),
    [scheduleSections],
  );

  const classesCountByDay = useMemo(() => {
    const map = new Map<string, number>();
    scheduleSections.forEach((s) => {
      map.set(s.title, s.data.length);
    });
    return map;
  }, [scheduleSections]);

  const filteredSections = useMemo(() => {
    if (selectedDayFilter === "ALL") return scheduleSections;
    return scheduleSections.filter((s) => s.title === selectedDayFilter);
  }, [scheduleSections, selectedDayFilter]);

  const hasCachedData = Array.isArray(myHubs);
  const isInitialLoading = (isLoading || isUserPending) && !hasCachedData;
  const showFatalError = isError && !hasCachedData;

  const sectionsData = useMemo(
    () => (isInitialLoading || showFatalError ? [] : filteredSections),
    [isInitialLoading, showFatalError, filteredSections],
  );

  const summaryCopy = useMemo(
    () => buildTodaySummaryCopy(todayStats),
    [todayStats],
  );

  const handleOpenNotice = useCallback((target: ClassRoutineItem) => {
    setNoticeModalItem(target);
    setIsNoticeModalVisible(true);
  }, []);

  const keyExtractor = useCallback((item: ClassRoutineItem) => item.id, []);

  const renderSectionHeader = useCallback(
    ({ section }: { section: DayScheduleSection }) => {
      const isToday = section.title === todayStats.weekday;
      const countLabel =
        section.data.length === 1
          ? "1 CLASS"
          : `${section.data.length} CLASSES`;

      return (
        <View style={styles.daySectionHeader}>
          <View style={styles.dayTitleBox}>
            <Text
              style={[
                styles.dayTitleText,
                isToday && styles.dayTitleTextToday,
              ]}
              accessibilityRole="header"
            >
              {section.title.toUpperCase()}
            </Text>
            {isToday && (
              <View style={styles.todayIndicatorDot}>
                <View style={styles.todayDotInner} />
                <Text
                  style={styles.todayIndicatorLabel}
                  maxFontSizeMultiplier={1.25}
                >
                  Today
                </Text>
              </View>
            )}
          </View>

          <View style={styles.dayCountPill}>
            <Text style={styles.dayCountPillText} maxFontSizeMultiplier={1.25}>
              {countLabel}
            </Text>
          </View>
        </View>
      );
    },
    [todayStats.weekday],
  );

  const renderSectionFooter = useCallback(
    () => <View style={styles.daySectionFooterSpacer} />,
    [],
  );

  const renderItem = useCallback(
    ({
      item,
      index,
      section,
    }: SectionListRenderItemInfo<ClassRoutineItem, DayScheduleSection>) => (
      <ScheduleTimelineRow
        item={item}
        index={index}
        dayItems={section.data}
        isToday={section.title === todayStats.weekday}
        nextClassId={todayStats.nextClass?.id}
        now={now}
        onOpenNotice={handleOpenNotice}
      />
    ),
    [todayStats.weekday, todayStats.nextClass?.id, now, handleOpenNotice],
  );

  const listHeaderElement = useMemo(
    () => (
      <>
        {isOffline && (
          <View
            style={styles.offlineBanner}
            accessible={true}
            accessibilityRole="alert"
          >
            <Feather
              name="wifi-off"
              size={14}
              color={colors.semantic.amber.darkText}
              style={styles.bannerIcon}
            />
            <Text style={styles.offlineBannerText}>
              You are offline. Showing cached weekly routine.
            </Text>
          </View>
        )}

        {isError && hasCachedData && !isOffline && (
          <View
            style={styles.refreshErrorBanner}
            accessible={true}
            accessibilityRole="alert"
          >
            <Feather
              name="alert-triangle"
              size={14}
              color={colors.semantic.red.deep}
              style={styles.bannerIcon}
            />
            <Text style={styles.refreshErrorText}>
              Couldn't refresh latest updates. Showing saved schedule.
            </Text>
            <Pressable
              onPress={() => {
                void refetch();
              }}
              hitSlop={6}
              android_ripple={{ color: colors.semantic.red.softBorder }}
              style={styles.refreshRetryPill}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing schedule"
            >
              <Text
                style={styles.refreshRetryText}
                maxFontSizeMultiplier={1.25}
              >
                Retry
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.todayDateSection}>
          <View style={styles.todayDateTextCol}>
            <Text style={styles.todayDayHeading}>{todayStats.weekday}</Text>
            <Text style={styles.todayFullDateText}>{todayFullDate}</Text>
          </View>
          <View style={styles.todayBadgePill}>
            <View style={styles.todayBadgeDot} />
            <Text
              style={styles.todayBadgePillText}
              maxFontSizeMultiplier={1.25}
            >
              TODAY
            </Text>
          </View>
        </View>

        <ScheduleDayFilters
          selectedDay={selectedDayFilter}
          onSelectDay={setSelectedDayFilter}
          daysWithClasses={daysWithClasses}
          todayWeekday={todayStats.weekday}
          classesCountByDay={classesCountByDay}
          now={now}
          isLoading={isInitialLoading}
        />

        {!isInitialLoading && !showFatalError && (
          <View style={styles.todaySummaryBanner}>
            <View
              style={[
                styles.todaySummaryIconCircle,
                todayStats.activeClassesCountToday === 0
                  ? styles.iconCircleFree
                  : styles.iconCircleActive,
              ]}
            >
              <Feather
                name={
                  todayStats.activeClassesCountToday === 0
                    ? "coffee"
                    : "book-open"
                }
                size={16}
                color={
                  todayStats.activeClassesCountToday === 0
                    ? colors.slate500
                    : colors.semantic.blue.accent
                }
              />
            </View>

            <View style={styles.todaySummaryTextContainer}>
              <Text style={styles.todaySummaryTitle}>{summaryCopy.title}</Text>
              <Text style={styles.todaySummarySubtitle} numberOfLines={1}>
                {summaryCopy.subtitle}
              </Text>
            </View>

            <View
              style={[
                styles.todaySummaryCountBadge,
                todayStats.activeClassesCountToday === 0 &&
                  styles.countBadgeFree,
                summaryCopy.allCancelledToday && styles.countBadgeCancelled,
                todayStats.liveClass && styles.countBadgeLive,
              ]}
            >
              <Text
                style={[
                  styles.todaySummaryCountText,
                  todayStats.activeClassesCountToday === 0 &&
                    styles.countTextFree,
                  summaryCopy.allCancelledToday && styles.countTextCancelled,
                  todayStats.liveClass && styles.countTextLive,
                ]}
                maxFontSizeMultiplier={1.25}
              >
                {summaryCopy.badgeLabel}
              </Text>
            </View>
          </View>
        )}
      </>
    ),
    [
      isOffline,
      isError,
      hasCachedData,
      refetch,
      todayStats,
      todayFullDate,
      selectedDayFilter,
      daysWithClasses,
      classesCountByDay,
      now,
      isInitialLoading,
      showFatalError,
      summaryCopy,
    ],
  );

  const listEmptyElement = useMemo(() => {
    if (isInitialLoading) return <ScheduleSkeleton />;
    if (showFatalError) {
      return (
        <ScheduleError
          onRetry={() => {
            void refetch();
          }}
        />
      );
    }
    return (
      <ScheduleEmpty
        selectedDay={selectedDayFilter}
        onResetDay={() => setSelectedDayFilter("ALL")}
      />
    );
  }, [isInitialLoading, showFatalError, refetch, selectedDayFilter]);

  if (isAdmin) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.safeContainer} edges={["top"]}>
      <StatusBar style="dark" />

      <View
        style={[
          styles.screenHeader,
          isTablet && styles.tabletCenteredContainer,
        ]}
      >
        <View style={styles.headerTitlesContainer}>
          <Text
            style={styles.screenTitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
            accessibilityRole="header"
          >
            My Schedule
          </Text>
          <Text
            style={styles.screenSubtitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
          >
            Weekly class routine
          </Text>
        </View>

        <View
          style={styles.headerIllustrationWrap}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessible={false}
        >
          <Image
            source={SCHEDULE_HEADER_BG}
            style={styles.headerIllustration}
            contentFit="contain"
            contentPosition="right center"
            accessible={false}
          />
        </View>
      </View>

      <SectionList<ClassRoutineItem, DayScheduleSection>
        sections={sectionsData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        renderSectionFooter={renderSectionFooter}
        ListHeaderComponent={listHeaderElement}
        ListEmptyComponent={listEmptyElement}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.tabletCenteredContainer,
          { paddingBottom: insets.bottom > 0 ? insets.bottom + 120 : 130 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void onRefresh();
            }}
            colors={[BENTO_COLORS.deepNavy]}
            tintColor={BENTO_COLORS.deepNavy}
          />
        }
      />

      <ClassNoticeModal
        visible={isNoticeModalVisible}
        item={noticeModalItem}
        onClose={() => {
          setIsNoticeModalVisible(false);
          setNoticeModalItem(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
  },
  tabletCenteredContainer: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  screenHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: BENTO_COLORS.background,
  },
  headerTitlesContainer: {
    flex: 1,
    minWidth: 0,
    marginRight: 10,
  },
  headerIllustrationWrap: {
    width: 132,
    height: 60,
    justifyContent: "center",
    alignItems: "flex-end",
    overflow: "hidden",
    flexShrink: 0,
  },
  headerIllustration: {
    width: 132,
    height: 60,
    opacity: 0.92,
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
    includeFontPadding: false,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: BENTO_COLORS.subtleText,
    marginTop: 2,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  bannerIcon: {
    marginRight: 8,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  offlineBannerText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
    flex: 1,
    includeFontPadding: false,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  refreshErrorText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: colors.semantic.red.deep,
    flex: 1,
    marginRight: 8,
    includeFontPadding: false,
  },
  refreshRetryPill: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    overflow: "hidden",
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    includeFontPadding: false,
  },
  todayDateSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    marginTop: 4,
    paddingHorizontal: 2,
  },
  todayDateTextCol: {
    flex: 1,
  },
  todayDayHeading: {
    fontFamily,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.4,
    includeFontPadding: false,
  },
  todayFullDateText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.slate500,
    marginTop: 2,
    includeFontPadding: false,
  },
  todayBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.tint,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorderStrong,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BENTO_COLORS.pillRadius,
    gap: 5,
  },
  todayBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.semantic.emerald.accent,
  },
  todayBadgePillText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  todaySummaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  todaySummaryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconCircleActive: {
    backgroundColor: colors.semantic.blue.tint,
  },
  iconCircleFree: {
    backgroundColor: colors.slate100,
  },
  todaySummaryTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  todaySummaryTitle: {
    fontFamily,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
    includeFontPadding: false,
  },
  todaySummarySubtitle: {
    fontFamily,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: "500",
    color: colors.slate500,
    marginTop: 3,
    includeFontPadding: false,
  },
  todaySummaryCountBadge: {
    backgroundColor: colors.semantic.blue.tint,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  countBadgeFree: {
    backgroundColor: colors.slate50,
    borderColor: colors.slate200,
  },
  countBadgeCancelled: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  countBadgeLive: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  todaySummaryCountText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.blue.darker,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  countTextFree: {
    color: colors.slate600,
  },
  countTextCancelled: {
    color: colors.semantic.red.deep,
  },
  countTextLive: {
    color: colors.semantic.red.deep,
  },
  daySectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  daySectionFooterSpacer: {
    height: 20,
  },
  dayTitleBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dayTitleText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: 0.8,
    includeFontPadding: false,
  },
  dayTitleTextToday: {
    color: colors.semantic.emerald.darker,
  },
  todayIndicatorDot: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.tint,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BENTO_COLORS.pillRadius,
    gap: 4,
  },
  todayDotInner: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.semantic.emerald.accent,
  },
  todayIndicatorLabel: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    includeFontPadding: false,
  },
  dayCountPill: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  dayCountPillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.5,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
