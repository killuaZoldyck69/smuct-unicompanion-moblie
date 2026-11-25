import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  ListRenderItemInfo,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import { useMyHubsExams } from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  getCountdown,
  getExamTimingStatus,
  getExamsByType,
  getHeroStatus,
  getNextUpcomingExam,
  normalizeHubExams,
} from "@/utils/exam-schedule";
import { EXAM_THEME, fontFamily } from "./theme";
import { ExamItem, ExamTabType } from "./types";
import { ExamRoutineHeader } from "./components/exam-routine-header";
import { NextExamHero } from "./components/next-exam-hero";
import { ExamTypeTabs } from "./components/exam-type-tabs";
import { ExamCard } from "./components/exam-card";
import { ExamEmptyState } from "./components/exam-empty-state";
import { ExamLoadingSkeleton } from "./components/exam-skeleton";
import { ExamErrorState } from "./components/exam-error-state";

export function ExamRoutineScreen() {
  const insets = useSafeAreaInsets();
  const theme = EXAM_THEME;
  const { role, isPending: isUserPending } = useCurrentUser();
  const isNonStudent = !isUserPending && role !== "STUDENT";
  const isStudent = !isUserPending && role === "STUDENT";
  const { isOffline } = useNetworkStatus();
  const currentTime = useMinuteClock();

  const [selectedTab, setSelectedTab] = useState<ExamTabType>("Midterms");
  const hasUserSelectedTabRef = useRef(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleSelectTab = useCallback((tab: ExamTabType) => {
    hasUserSelectedTabRef.current = true;
    setSelectedTab(tab);
  }, []);

  const {
    data: myHubs,
    isLoading,
    isError,
    refetch,
  } = useMyHubsExams(isStudent);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);

  const allExams = useMemo(() => normalizeHubExams(myHubs), [myHubs]);
  const nextExam = useMemo(
    () => getNextUpcomingExam(allExams, currentTime),
    [allExams, currentTime],
  );
  const heroStatus = useMemo(
    () => getHeroStatus(nextExam, currentTime),
    [nextExam, currentTime],
  );
  const countdown = useMemo(
    () => getCountdown(nextExam, currentTime),
    [nextExam, currentTime],
  );

  const midtermExams = useMemo(
    () => getExamsByType(allExams, "Midterms"),
    [allExams],
  );
  const finalExams = useMemo(
    () => getExamsByType(allExams, "Finals"),
    [allExams],
  );
  const activeExams = useMemo(
    () => (selectedTab === "Midterms" ? midtermExams : finalExams),
    [selectedTab, midtermExams, finalExams],
  );

  useEffect(() => {
    if (hasUserSelectedTabRef.current || allExams.length === 0) return;
    if (nextExam?.type.toLowerCase().includes("fin")) {
      setSelectedTab("Finals");
    } else if (midtermExams.length === 0 && finalExams.length > 0) {
      setSelectedTab("Finals");
    }
  }, [allExams.length, nextExam, midtermExams.length, finalExams.length]);

  const hasCachedData = Array.isArray(myHubs);
  const isInitialLoading = (isLoading || isUserPending) && !hasCachedData;
  const showFatalError = isError && !hasCachedData;
  const showSyncErrorBanner = isError && hasCachedData && !isOffline;

  const listData = useMemo(
    () => (isInitialLoading || showFatalError ? [] : activeExams),
    [isInitialLoading, showFatalError, activeExams],
  );

  const keyExtractor = useCallback((item: ExamItem) => item.id, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<ExamItem>) => {
      const status = getExamTimingStatus(item, currentTime);
      return <ExamCard exam={item} status={status} theme={theme} />;
    },
    [currentTime, theme],
  );

  const listHeaderElement = useMemo(() => {
    if (isInitialLoading) {
      return <ExamLoadingSkeleton theme={theme} />;
    }
    if (showFatalError) {
      return <ExamErrorState onRetry={refetch} theme={theme} />;
    }
    return (
      <>
        {isOffline && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              styles.banner,
              { backgroundColor: theme.amberBg, borderColor: theme.amberBorder },
            ]}
          >
            <Feather
              name="wifi-off"
              size={14}
              color={theme.amberText}
              importantForAccessibility="no"
            />
            <Text style={[styles.bannerText, { color: theme.amberText }]}>
              Offline mode — showing your last synced exam schedule.
            </Text>
          </View>
        )}

        {showSyncErrorBanner && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              styles.banner,
              { backgroundColor: theme.dangerBg, borderColor: theme.dangerBorder },
            ]}
          >
            <Feather
              name="alert-circle"
              size={14}
              color={theme.dangerText}
              importantForAccessibility="no"
            />
            <Text style={[styles.bannerText, { color: theme.dangerText }]}>
              Couldn&apos;t refresh exam routines.
            </Text>
            <Pressable
              onPress={() => void refetch()}
              style={({ pressed }) => [
                styles.bannerRetryBtn,
                pressed && { opacity: 0.78 },
              ]}
              android_ripple={{ color: colors.semantic.red.alpha20, borderless: false }}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing exam schedule"
            >
              <Text
                maxFontSizeMultiplier={1.2}
                style={[styles.bannerRetry, { color: theme.dangerText }]}
              >
                Retry
              </Text>
            </Pressable>
          </View>
        )}

        <NextExamHero
          nextExam={nextExam}
          heroStatus={heroStatus}
          countdown={countdown}
          theme={theme}
        />

        <ExamTypeTabs
          selectedTab={selectedTab}
          onSelectTab={handleSelectTab}
          midtermCount={midtermExams.length}
          finalCount={finalExams.length}
          theme={theme}
        />
      </>
    );
  }, [
    isInitialLoading,
    showFatalError,
    isOffline,
    showSyncErrorBanner,
    nextExam,
    heroStatus,
    countdown,
    selectedTab,
    handleSelectTab,
    midtermExams.length,
    finalExams.length,
    theme,
    refetch,
  ]);

  const listEmptyElement = useMemo(() => {
    if (isInitialLoading || showFatalError) return null;
    const otherTabLabel: ExamTabType =
      selectedTab === "Midterms" ? "Finals" : "Midterms";
    const otherTabCount =
      selectedTab === "Midterms" ? finalExams.length : midtermExams.length;
    return (
      <ExamEmptyState
        selectedTab={selectedTab}
        hasAnyExams={allExams.length > 0}
        otherTabLabel={otherTabLabel}
        otherTabCount={otherTabCount}
        onSwitchTab={() => handleSelectTab(otherTabLabel)}
        onRefresh={onRefresh}
        theme={theme}
      />
    );
  }, [
    isInitialLoading,
    showFatalError,
    selectedTab,
    allExams.length,
    finalExams.length,
    midtermExams.length,
    handleSelectTab,
    onRefresh,
    theme,
  ]);

  if (isNonStudent) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      <StatusBar style="dark" />
      <ExamRoutineHeader theme={theme} />

      <FlatList
        data={listData}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeaderElement}
        ListEmptyComponent={listEmptyElement}
        contentContainerStyle={[
          styles.scrollContainer,
          styles.contentWrapper,
          { paddingBottom: insets.bottom > 0 ? insets.bottom + 120 : 132 },
        ]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[theme.mint, theme.deepNavy]}
            tintColor={theme.mint}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  contentWrapper: {
    width: "100%",
    maxWidth: 740,
    alignSelf: "center",
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  bannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
  },
  bannerRetryBtn: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
    borderRadius: 10,
    overflow: "hidden",
  },
  bannerRetry: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    includeFontPadding: false,
  },
});
