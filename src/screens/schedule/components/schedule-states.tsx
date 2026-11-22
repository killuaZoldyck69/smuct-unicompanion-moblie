import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

export const ScheduleSkeleton = React.memo(function ScheduleSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      <View style={styles.skeletonHeader} />
      <View style={styles.skeletonCard}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonPill} />
          <View style={[styles.skeletonPill, styles.skeletonPillShort]} />
        </View>
        <View style={styles.skeletonTimeBar} />
        <View style={styles.skeletonTitleBar} />
        <View style={styles.skeletonFooterBar} />
      </View>
      <View style={[styles.skeletonCard, styles.skeletonCardSpacing]}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonPill} />
          <View style={[styles.skeletonPill, styles.skeletonPillShorter]} />
        </View>
        <View style={styles.skeletonTimeBar} />
        <View style={styles.skeletonTitleBar} />
        <View style={styles.skeletonFooterBar} />
      </View>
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
          color={colors.semantic.red.accent}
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
        <Text style={styles.retryBtnText}>Try Again</Text>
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
          <Text style={styles.actionBtnText}>View Full Week</Text>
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
          <Text style={styles.actionBtnText}>Explore Hubs</Text>
        </Pressable>
      )}
    </View>
  );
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
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  skeletonContainer: {
    paddingVertical: 8,
  },
  skeletonHeader: {
    width: 120,
    height: 20,
    backgroundColor: colors.slate200,
    borderRadius: 8,
    marginBottom: 14,
  },
  skeletonCard: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 20,
    borderWidth: 1,
    borderColor: BENTO_COLORS.subtleBorder,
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
    borderRadius: 11,
  },
  skeletonPillShort: {
    width: 60,
  },
  skeletonPillShorter: {
    width: 50,
  },
  skeletonTimeBar: {
    width: 140,
    height: 24,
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
    width: 90,
    height: 22,
    backgroundColor: colors.slate100,
    borderRadius: 11,
  },
});
