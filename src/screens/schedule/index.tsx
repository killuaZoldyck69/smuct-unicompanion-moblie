import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AppState,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { useMyHubsSchedule } from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { colors } from "@/theme/colors";
import {
  BENTO_COLORS,
  ClassRoutineItem,
  fontFamily,
  titleFontFamily,
} from "./constants";
import {
  calculateClassInterval,
  formatTimeDisplay,
  getEffectiveClassTimes,
  getScheduleRoomLabel,
  parseWeeklySchedule,
} from "./utils";
import { ScheduleDayFilters } from "./components/schedule-day-filters";
import { ClassRoutineCard } from "./components/class-routine-card";
import { ClassNoticeModal } from "./components/class-notice-modal";
import { LiveNodeBeepRing } from "./components/live-beep-indicator";
import {
  ScheduleEmpty,
  ScheduleError,
  ScheduleSkeleton,
} from "./components/schedule-states";

export { BENTO_COLORS, PASTEL_THEMES } from "./constants";
export {
  timeToMinutes,
  calculateDuration,
  isClassLiveNow,
  getDeterministicColorTheme,
  formatTimeDisplay,
} from "./utils";

const getMinuteBucket = (): number => Math.floor(Date.now() / 60_000) * 60_000;

export function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const { isOffline } = useNetworkStatus();
  const { role, isPending: isUserPending } = useCurrentUser();
  const isAdmin = !isUserPending && role === "ADMIN";

  const [minuteTick, setMinuteTick] = useState<number>(getMinuteBucket);

  useEffect(() => {
    const updateTick = () => setMinuteTick(getMinuteBucket());
    const interval = setInterval(updateTick, 60_000);
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        updateTick();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  const now = useMemo(() => new Date(minuteTick), [minuteTick]);

  const todayWeekday = useMemo(
    () => now.toLocaleDateString("en-US", { weekday: "long" }),
    [now],
  );

  const todayFullDate = useMemo(
    () =>
      now.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    [now],
  );

  const [selectedDayFilter, setSelectedDayFilter] =
    useState<string>(todayWeekday);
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

  if (isAdmin) {
    return <Redirect href="/(tabs)" />;
  }

  const hasCachedData = Array.isArray(myHubs);
  const showFatalError = isError && !hasCachedData;
  const allCancelledToday =
    todayStats.totalClassesToday > 0 && todayStats.activeClassesCountToday === 0;

  const summaryTitle =
    todayStats.totalClassesToday === 0
      ? "No classes scheduled today"
      : allCancelledToday
        ? todayStats.totalClassesToday === 1
          ? "1 class cancelled today"
          : `${todayStats.totalClassesToday} classes cancelled today`
        : todayStats.activeClassesCountToday === 1
          ? "1 class scheduled today"
          : `${todayStats.activeClassesCountToday} classes scheduled today`;

  const liveRoomLabel = todayStats.liveClass
    ? getScheduleRoomLabel(
        todayStats.liveClass.room,
        todayStats.liveClass.activeNotice,
      )
    : "";

  const nextStartLabel = todayStats.nextClass
    ? formatTimeDisplay(getEffectiveClassTimes(todayStats.nextClass).startTime)
    : "";

  const summarySubtitle = todayStats.liveClass
    ? `Live now: ${todayStats.liveClass.courseCode} (${liveRoomLabel})`
    : todayStats.nextClass
      ? `Next: ${nextStartLabel} · ${todayStats.nextClass.courseCode}`
      : todayStats.totalClassesToday === 0
        ? "Free day · Enjoy your time off"
        : allCancelledToday
          ? "All scheduled sessions cancelled today"
          : "All sessions completed for today";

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
          <Text style={styles.screenTitle} numberOfLines={1}>
            My Schedule
          </Text>
          <Text style={styles.screenSubtitle}>Weekly class routine</Text>
        </View>

        <View style={styles.headerIllustrationWrap} pointerEvents="none">
          <Image
            source={require("@/assets/header-bg-images/my-schedule-bg.png")}
            style={styles.headerIllustration}
            resizeMode="contain"
            accessible={false}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.tabletCenteredContainer,
          { paddingBottom: insets.bottom > 0 ? insets.bottom + 120 : 130 },
        ]}
        showsVerticalScrollIndicator={false}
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
      >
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
              hitSlop={8}
              android_ripple={{ color: colors.semantic.red.softBorder }}
              style={styles.refreshRetryPill}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing schedule"
            >
              <Text style={styles.refreshRetryText}>Retry</Text>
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
            <Text style={styles.todayBadgePillText}>TODAY</Text>
          </View>
        </View>

        <ScheduleDayFilters
          selectedDay={selectedDayFilter}
          onSelectDay={setSelectedDayFilter}
          daysWithClasses={daysWithClasses}
          todayWeekday={todayStats.weekday}
          classesCountByDay={classesCountByDay}
          now={now}
        />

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
            <Text style={styles.todaySummaryTitle}>{summaryTitle}</Text>
            <Text style={styles.todaySummarySubtitle} numberOfLines={1}>
              {summarySubtitle}
            </Text>
          </View>

          <View
            style={[
              styles.todaySummaryCountBadge,
              todayStats.activeClassesCountToday === 0 && styles.countBadgeFree,
              allCancelledToday && styles.countBadgeCancelled,
              todayStats.liveClass && styles.countBadgeLive,
            ]}
          >
            <Text
              style={[
                styles.todaySummaryCountText,
                todayStats.activeClassesCountToday === 0 && styles.countTextFree,
                allCancelledToday && styles.countTextCancelled,
                todayStats.liveClass && styles.countTextLive,
              ]}
            >
              {todayStats.liveClass
                ? "LIVE"
                : allCancelledToday
                  ? "Cancelled"
                  : todayStats.totalClassesToday === 0
                    ? "Free Day"
                    : `${todayStats.activeClassesCountToday} ${
                        todayStats.activeClassesCountToday === 1
                          ? "Class"
                          : "Classes"
                      }`}
            </Text>
          </View>
        </View>

        {isLoading || isUserPending ? (
          <ScheduleSkeleton />
        ) : showFatalError ? (
          <ScheduleError
            onRetry={() => {
              void refetch();
            }}
          />
        ) : filteredSections.length === 0 ? (
          <ScheduleEmpty
            selectedDay={selectedDayFilter}
            onResetDay={() => setSelectedDayFilter("ALL")}
          />
        ) : (
          filteredSections.map((section) => {
            const isToday = section.title === todayStats.weekday;
            const countLabel =
              section.data.length === 1
                ? "1 CLASS"
                : `${section.data.length} CLASSES`;

            return (
              <View key={section.title} style={styles.daySectionContainer}>
                <View style={styles.daySectionHeader}>
                  <View style={styles.dayTitleBox}>
                    <Text
                      style={[
                        styles.dayTitleText,
                        isToday && styles.dayTitleTextToday,
                      ]}
                    >
                      {section.title.toUpperCase()}
                    </Text>
                    {isToday && (
                      <View style={styles.todayIndicatorDot}>
                        <View style={styles.todayDotInner} />
                        <Text style={styles.todayIndicatorLabel}>Today</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.dayCountPill}>
                    <Text style={styles.dayCountPillText}>{countLabel}</Text>
                  </View>
                </View>

                <View style={styles.dayCardsContainer}>
                  {section.data.map((item, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === section.data.length - 1;
                    const sequenceNumber = idx + 1;
                    const totalInDay = section.data.length;
                    const nextItem = !isLast ? section.data[idx + 1] : null;
                    const intervalInfo = nextItem
                      ? calculateClassInterval(item, nextItem)
                      : null;

                    const isLive = item.id === todayStats.liveClass?.id;
                    const isNext =
                      !isLive &&
                      isToday &&
                      item.id === todayStats.nextClass?.id;
                    const isCancelled = item.activeNotice?.type === "CANCELLED";

                    return (
                      <View key={item.id} style={styles.streamlineItemWrapper}>
                        <View style={styles.streamlineRow}>
                          <View style={styles.streamlineRail}>
                            <View
                              style={[
                                styles.streamlineLine,
                                isFirst && styles.streamlineLineFirst,
                                isLast &&
                                  totalInDay > 1 &&
                                  styles.streamlineLineLast,
                                totalInDay === 1 && styles.streamlineLineSingle,
                              ]}
                            />

                            <View
                              style={[
                                styles.streamlineNode,
                                isLive && styles.streamlineNodeLive,
                                isNext && styles.streamlineNodeNext,
                                isCancelled && styles.streamlineNodeCancelled,
                              ]}
                            >
                              {isLive && <LiveNodeBeepRing size={24} />}
                              <Text
                                style={[
                                  styles.streamlineNodeText,
                                  isCancelled &&
                                    styles.streamlineNodeTextCancelled,
                                ]}
                              >
                                {sequenceNumber}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.streamlineCardContent}>
                            <ClassRoutineCard
                              item={item}
                              isToday={isToday}
                              isLast={isLast}
                              isLive={isLive}
                              nextClassId={todayStats.nextClass?.id}
                              sequenceNumber={sequenceNumber}
                              totalInDay={totalInDay}
                              onOpenNotice={(target) => {
                                setNoticeModalItem(target);
                                setIsNoticeModalVisible(true);
                              }}
                            />
                          </View>
                        </View>

                        {!isLast && (
                          <View style={styles.streamlineConnectorRow}>
                            <View style={styles.streamlineRail}>
                              <View style={styles.streamlineConnectorLine} />
                              <View
                                style={[
                                  styles.streamlineConnectorDot,
                                  intervalInfo?.isBackToBack &&
                                    styles.streamlineConnectorDotBackToBack,
                                ]}
                              />
                            </View>

                            <View style={styles.streamlineBreakWrap}>
                              <View
                                style={[
                                  styles.breakPill,
                                  intervalInfo?.isBackToBack &&
                                    styles.breakPillBackToBack,
                                  intervalInfo?.isOverlap &&
                                    styles.breakPillOverlap,
                                ]}
                              >
                                <View
                                  style={[
                                    styles.breakIconCircle,
                                    intervalInfo?.isBackToBack &&
                                      styles.breakIconCircleBackToBack,
                                    intervalInfo?.isOverlap &&
                                      styles.breakIconCircleOverlap,
                                  ]}
                                >
                                  <Feather
                                    name={
                                      intervalInfo?.isBackToBack
                                        ? "zap"
                                        : intervalInfo?.isOverlap
                                          ? "alert-circle"
                                          : "coffee"
                                    }
                                    size={11}
                                    color={
                                      intervalInfo?.isBackToBack
                                        ? colors.semantic.emerald.accent
                                        : intervalInfo?.isOverlap
                                          ? colors.semantic.red.accent
                                          : colors.semantic.violet.accent
                                    }
                                  />
                                </View>

                                <Text
                                  style={[
                                    styles.breakDurationText,
                                    intervalInfo?.isBackToBack &&
                                      styles.breakDurationTextBackToBack,
                                    intervalInfo?.isOverlap &&
                                      styles.breakDurationTextOverlap,
                                  ]}
                                >
                                  {intervalInfo?.label || "Next Class"}
                                </Text>

                                {intervalInfo?.timeSpan && (
                                  <>
                                    <View style={styles.breakSeparatorDot} />
                                    <Text style={styles.breakTimeSpanText}>
                                      {intervalInfo.timeSpan}
                                    </Text>
                                  </>
                                )}
                              </View>
                            </View>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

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
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: BENTO_COLORS.background,
  },
  headerTitlesContainer: {
    flex: 1,
    paddingTop: 6,
  },
  headerIllustrationWrap: {
    width: 110,
    height: 80,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  headerIllustration: {
    width: 250,
    height: 120,
    opacity: 0.7,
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
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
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
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
    flex: 1,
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
    fontWeight: "600",
    color: colors.semantic.red.deep,
    flex: 1,
    marginRight: 8,
  },
  refreshRetryPill: {
    minHeight: 30,
    justifyContent: "center",
    paddingHorizontal: 10,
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
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.4,
    includeFontPadding: false,
  },
  todayFullDateText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: colors.slate500,
    marginTop: 2,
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
    borderRadius: 14,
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
        elevation: 1.5,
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
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
    includeFontPadding: false,
  },
  todaySummarySubtitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: colors.slate500,
    marginTop: 3,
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
    color: colors.semantic.red.accent,
  },
  daySectionContainer: {
    marginBottom: 20,
  },
  daySectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingHorizontal: 4,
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
    color: BENTO_COLORS.subtleText,
    letterSpacing: 0.5,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  dayCardsContainer: {
    marginTop: 6,
  },
  streamlineItemWrapper: {
    position: "relative",
  },
  streamlineRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  streamlineRail: {
    width: 26,
    alignItems: "center",
    position: "relative",
  },
  streamlineLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.slate300,
    left: 12,
  },
  streamlineLineFirst: {
    top: 14,
  },
  streamlineLineLast: {
    bottom: undefined,
    height: 26,
  },
  streamlineLineSingle: {
    display: "none",
  },
  streamlineNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BENTO_COLORS.deepNavy,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    zIndex: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  streamlineNodeLive: {
    backgroundColor: colors.semantic.red.solid,
    borderWidth: 2,
    borderColor: colors.semantic.red.border,
  },
  streamlineNodeNext: {
    backgroundColor: colors.semantic.sky.accent,
    borderWidth: 2,
    borderColor: colors.semantic.sky.border,
  },
  streamlineNodeCancelled: {
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1.5,
    borderColor: colors.semantic.red.light,
  },
  streamlineNodeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.white,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  streamlineNodeTextCancelled: {
    color: colors.semantic.red.accent,
  },
  streamlineCardContent: {
    flex: 1,
    marginLeft: 8,
  },
  streamlineConnectorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
    minHeight: 32,
  },
  streamlineConnectorLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.slate300,
    left: 12,
  },
  streamlineConnectorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.slate400,
    borderWidth: 1.5,
    borderColor: colors.white,
    zIndex: 2,
  },
  streamlineConnectorDotBackToBack: {
    backgroundColor: colors.semantic.emerald.accent,
  },
  streamlineBreakWrap: {
    flex: 1,
    marginLeft: 8,
    justifyContent: "center",
  },
  breakPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    gap: 5,
  },
  breakPillBackToBack: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  breakPillOverlap: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  breakIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.semantic.violet.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  breakIconCircleBackToBack: {
    backgroundColor: colors.semantic.emerald.soft,
  },
  breakIconCircleOverlap: {
    backgroundColor: colors.semantic.red.softBorder,
  },
  breakDurationText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    includeFontPadding: false,
  },
  breakDurationTextBackToBack: {
    color: colors.semantic.emerald.darker,
  },
  breakDurationTextOverlap: {
    color: colors.semantic.red.accent,
  },
  breakSeparatorDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.slate400,
  },
  breakTimeSpanText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
