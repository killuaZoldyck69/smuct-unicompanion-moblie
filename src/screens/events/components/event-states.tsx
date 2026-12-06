import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { BENTO_COLORS, fontFamily, getCategoryConfig } from "../constants";

interface EventSkeletonProps {
  count?: number;
}

export const EventSkeleton = React.memo(function EventSkeleton({
  count = 3,
}: EventSkeletonProps) {
  return (
    <View style={styles.skeletonContainer}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.skeletonCard}>
          <View style={styles.skeletonDateBlock}>
            <View style={styles.skeletonMonth} />
            <View style={styles.skeletonDateNumber} />
            <View style={styles.skeletonWeekday} />
          </View>
          <View style={styles.skeletonContent}>
            <View
              style={[
                styles.skeletonTitleBar,
                index % 2 === 0 && styles.skeletonTitleBarShort,
              ]}
            />
            <View style={styles.skeletonMetaRow}>
              <View style={styles.skeletonMetaItem} />
              <View style={styles.skeletonMetaItemShort} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
});

interface EventErrorProps {
  onRetry: () => void;
}

export const EventError = React.memo(function EventError({
  onRetry,
}: EventErrorProps) {
  return (
    <View style={styles.card}>
      <View style={styles.errorIconCircle}>
        <Feather name="alert-circle" size={32} color={BENTO_COLORS.redAccent} />
      </View>
      <Text style={styles.title}>Failed to Load Events</Text>
      <Text style={styles.desc}>
        An error occurred while fetching campus events. Please check your
        connection and try again.
      </Text>
      <TouchableOpacity
        style={styles.retryBtn}
        onPress={onRetry}
        activeOpacity={0.8}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Retry loading events"
      >
        <Feather
          name="refresh-cw"
          size={14}
          color={BENTO_COLORS.white}
          style={{ marginRight: 8 }}
        />
        <Text style={styles.retryBtnText} maxFontSizeMultiplier={1.25}>
          Try Again
        </Text>
      </TouchableOpacity>
    </View>
  );
});

interface EventEmptyProps {
  searchQuery: string;
  category?: string;
  activeTab: string;
  onReset: () => void;
}

export const EventEmpty = React.memo(function EventEmpty({
  searchQuery,
  category,
  activeTab,
  onReset,
}: EventEmptyProps) {
  const hasCategoryFilter = Boolean(category && category.toUpperCase() !== "ALL");
  const categoryLabel = hasCategoryFilter
    ? getCategoryConfig(category).label
    : "";
  const hasFilter =
    activeTab !== "all" ||
    searchQuery.trim().length > 0 ||
    hasCategoryFilter;

  return (
    <View style={styles.card}>
      <View style={styles.emptyIconCircle}>
        <Feather name="calendar" size={36} color={BENTO_COLORS.subtleText} />
      </View>
      <Text style={styles.title}>
        {searchQuery.trim()
          ? "No matching events"
          : hasCategoryFilter
            ? `No ${categoryLabel} Events`
            : activeTab === "today"
              ? "No Events Today"
              : activeTab === "upcoming"
                ? "No Upcoming Events"
                : "No Events Found"}
      </Text>
      <Text style={styles.desc}>
        {searchQuery.trim()
          ? `No events matched "${searchQuery}". Try a different keyword.`
          : hasCategoryFilter
            ? `There are currently no events under the ${categoryLabel} category.`
            : "Check back later for new programs, seminars, and campus activities."}
      </Text>
      {hasFilter && (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={onReset}
          activeOpacity={0.8}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Reset all filters and view all events"
        >
          <Text style={styles.resetBtnText} maxFontSizeMultiplier={1.25}>
            Reset Filters & View All
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

interface EventListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  hasEvents: boolean;
  bottomInset: number;
  isAdmin: boolean;
  onRetryNextPage: () => void;
}

export const EventListFooter = React.memo(function EventListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  hasEvents,
  bottomInset,
  isAdmin,
  onRetryNextPage,
}: EventListFooterProps) {
  const spacerHeight =
    (bottomInset > 0 ? bottomInset + 96 : 110) + (isAdmin ? 48 : 0);

  if (isFetchingNextPage) {
    return <EventSkeleton count={1} />;
  }

  if (isFetchNextPageError) {
    return (
      <View style={styles.footerErrorBox}>
        <Text style={styles.footerErrorText}>
          Could not load more events.
        </Text>
        <TouchableOpacity
          style={styles.footerRetryBtn}
          onPress={onRetryNextPage}
          activeOpacity={0.8}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Retry loading more events"
        >
          <Feather
            name="refresh-cw"
            size={13}
            color={BENTO_COLORS.white}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.footerRetryText} maxFontSizeMultiplier={1.2}>
            Retry
          </Text>
        </TouchableOpacity>
        <View style={{ height: spacerHeight }} />
      </View>
    );
  }

  if (!hasNextPage && hasEvents) {
    return (
      <View style={styles.endOfListContainer}>
        <View style={styles.endOfListDot} />
        <Text style={styles.endOfListText} maxFontSizeMultiplier={1.25}>
          You&apos;re all caught up
        </Text>
        <View style={{ height: spacerHeight }} />
      </View>
    );
  }

  return <View style={{ height: spacerHeight }} />;
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BENTO_COLORS.subtleBorder,
    ...BENTO_COLORS.shadow,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: BENTO_COLORS.redTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO_COLORS.neutralText,
    marginBottom: 8,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    color: BENTO_COLORS.subtleText,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_COLORS.white,
  },
  resetBtn: {
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  resetBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_COLORS.white,
  },
  footerErrorBox: {
    alignItems: "center",
    paddingTop: 14,
  },
  footerErrorText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO_COLORS.redText,
    marginBottom: 10,
  },
  footerRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: BENTO_COLORS.white,
  },
  endOfListContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 18,
  },
  endOfListDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BENTO_COLORS.slate300,
    marginBottom: 6,
  },
  endOfListText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BENTO_COLORS.subtleText,
  },
  skeletonContainer: {
    paddingTop: 4,
  },
  skeletonCard: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BENTO_COLORS.subtleBorder,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  skeletonDateBlock: {
    width: 60,
    height: 68,
    borderRadius: 14,
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  skeletonMonth: {
    width: 24,
    height: 7,
    borderRadius: 4,
    backgroundColor: BENTO_COLORS.slate200,
  },
  skeletonDateNumber: {
    width: 20,
    height: 18,
    borderRadius: 5,
    backgroundColor: BENTO_COLORS.slate200,
  },
  skeletonWeekday: {
    width: 30,
    height: 7,
    borderRadius: 4,
    backgroundColor: BENTO_COLORS.slate200,
  },
  skeletonContent: {
    flex: 1,
    marginLeft: 14,
    paddingTop: 3,
  },
  skeletonTitleBar: {
    width: "90%",
    height: 16,
    backgroundColor: BENTO_COLORS.slate200,
    borderRadius: 6,
  },
  skeletonTitleBarShort: {
    width: "70%",
  },
  skeletonMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },
  skeletonMetaItem: {
    width: 72,
    height: 9,
    borderRadius: 4,
    backgroundColor: BENTO_COLORS.slate100,
  },
  skeletonMetaItemShort: {
    width: 88,
    height: 9,
    borderRadius: 4,
    backgroundColor: BENTO_COLORS.slate100,
  },
});
