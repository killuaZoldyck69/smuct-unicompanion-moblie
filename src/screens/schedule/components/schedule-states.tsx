import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

export const ScheduleSkeleton = React.memo(function ScheduleSkeleton() {
  return (
    <View
      style={styles.skeletonContainer}
      accessible={true}
      accessibilityLabel="Loading weekly class schedule"
    >
      <View style={styles.skeletonSummaryBanner}>
        <View style={styles.skeletonSummaryCircle} />
        <View style={styles.skeletonSummaryTextCol}>
          <View style={styles.skeletonSummaryTitle} />
          <View style={styles.skeletonSummarySub} />
        </View>
        <View style={styles.skeletonSummaryBadge} />
      </View>

      <View style={styles.skeletonHeaderRow}>
        <View style={styles.skeletonHeader} />
        <View style={styles.skeletonHeaderCount} />
      </View>

      {[0, 1].map((idx) => (
        <View
          key={idx}
          style={[
            styles.skeletonTimelineRow,
            idx > 0 && styles.skeletonCardSpacing,
          ]}
        >
          <View style={styles.skeletonRail}>
            <View
              style={[
                styles.skeletonRailLine,
                idx === 0 && styles.skeletonRailLineFirst,
                idx === 1 && styles.skeletonRailLineLast,
              ]}
            />
            <View style={styles.skeletonRailNode} />
          </View>

          <View style={styles.skeletonCard}>
            <View style={styles.skeletonRow}>
              <View style={styles.skeletonPill} />
              <View
                style={[
                  styles.skeletonPill,
                  idx === 0
                    ? styles.skeletonPillShort
                    : styles.skeletonPillShorter,
                ]}
              />
            </View>
            <View style={styles.skeletonTimeBar} />
            <View style={styles.skeletonTitleBar} />
            <View style={styles.skeletonFooterBar} />
          </View>
        </View>
      ))}
    </View>
  );
});

interface ScheduleErrorProps {
  onRetry: () => void;
}

export const ScheduleError = React.memo(function ScheduleError({
  onRetry,
}: ScheduleErrorProps) {
  return (
    <View style={styles.card}>
      <View style={styles.errorIconCircle}>
        <Feather
          name="alert-circle"
          size={32}
          color={colors.semantic.red.deep}
        />
      </View>
      <Text style={styles.title}>Couldn't load your schedule</Text>
      <Text style={styles.desc}>
        We couldn't connect to retrieve your weekly routines. Please check your
        connection.
      </Text>
      <Pressable
        style={styles.retryBtn}
        onPress={onRetry}
        android_ripple={{ color: colors.whiteAlpha20 }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Retry loading class schedule"
      >
        <Feather
          name="refresh-cw"
          size={14}
          color={colors.white}
          style={styles.btnIcon}
        />
        <Text style={styles.retryBtnText} maxFontSizeMultiplier={1.25}>
          Try Again
        </Text>
      </Pressable>
    </View>
  );
});

interface ScheduleEmptyProps {
  selectedDay: string;
  onResetDay: () => void;
}

export const ScheduleEmpty = React.memo(function ScheduleEmpty({
  selectedDay,
  onResetDay,
}: ScheduleEmptyProps) {
  const router = useRouter();

  return (
    <View style={styles.card}>
      <View style={styles.emptyIconCircle}>
        <Feather name="coffee" size={36} color={colors.slate500} />
      </View>
      <Text style={styles.title}>
        {selectedDay !== "ALL"
          ? `No classes on ${selectedDay}`
          : "No classes scheduled"}
      </Text>
      <Text style={styles.desc}>
        {selectedDay !== "ALL"
          ? "Enjoy your free day or review materials from other courses."
          : "Join your semester course hubs to automatically build your routine."}
      </Text>
      {selectedDay !== "ALL" ? (
        <Pressable
          style={styles.actionBtn}
          onPress={onResetDay}
          android_ripple={{ color: colors.whiteAlpha20 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="View entire week"
        >
          <Text style={styles.actionBtnText} maxFontSizeMultiplier={1.25}>
            View Full Week
          </Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.actionBtn}
          onPress={() => router.push("/(tabs)/hubs")}
          android_ripple={{ color: colors.whiteAlpha20 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Explore Course Hubs"
        >
          <Text style={styles.actionBtnText} maxFontSizeMultiplier={1.25}>
            Explore Hubs
          </Text>
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 16,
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
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily,
    fontSize: 18,
    lineHeight: 24,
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
  btnIcon: {
    marginRight: 8,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: BENTO_COLORS.pillRadius,
    overflow: "hidden",
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  actionBtn: {
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: BENTO_COLORS.pillRadius,
    overflow: "hidden",
  },
  actionBtnText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  skeletonContainer: {
    paddingTop: 2,
    paddingBottom: 8,
  },
  skeletonSummaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  skeletonSummaryCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.slate100,
    marginRight: 12,
  },
  skeletonSummaryTextCol: {
    flex: 1,
    marginRight: 8,
  },
  skeletonSummaryTitle: {
    width: "68%",
    height: 14,
    borderRadius: 6,
    backgroundColor: colors.slate200,
  },
  skeletonSummarySub: {
    width: "48%",
    height: 11,
    borderRadius: 5,
    backgroundColor: colors.slate100,
    marginTop: 6,
  },
  skeletonSummaryBadge: {
    width: 64,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.slate100,
  },
  skeletonHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  skeletonHeader: {
    width: 108,
    height: 16,
    backgroundColor: colors.slate200,
    borderRadius: 6,
  },
  skeletonHeaderCount: {
    width: 64,
    height: 18,
    backgroundColor: colors.slate100,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  skeletonTimelineRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  skeletonRail: {
    width: 26,
    alignItems: "center",
    position: "relative",
  },
  skeletonRailLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.slate200,
    left: 12,
  },
  skeletonRailLineFirst: {
    top: 14,
  },
  skeletonRailLineLast: {
    bottom: undefined,
    height: 26,
  },
  skeletonRailNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.slate200,
    marginTop: 14,
  },
  skeletonCard: {
    flex: 1,
    marginLeft: 8,
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.borderCard,
    borderLeftWidth: 4,
    borderLeftColor: colors.slate200,
  },
  skeletonCardSpacing: {
    marginTop: 14,
  },
  skeletonRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  skeletonPill: {
    width: 70,
    height: 22,
    backgroundColor: colors.slate100,
    borderRadius: 6,
  },
  skeletonPillShort: {
    width: 60,
  },
  skeletonPillShorter: {
    width: 50,
  },
  skeletonTimeBar: {
    width: 140,
    height: 20,
    backgroundColor: colors.slate200,
    borderRadius: 6,
    marginBottom: 10,
  },
  skeletonTitleBar: {
    width: "80%",
    height: 18,
    backgroundColor: colors.slate100,
    borderRadius: 6,
    marginBottom: 14,
  },
  skeletonFooterBar: {
    width: 96,
    height: 22,
    backgroundColor: colors.slate100,
    borderRadius: 6,
  },
});
