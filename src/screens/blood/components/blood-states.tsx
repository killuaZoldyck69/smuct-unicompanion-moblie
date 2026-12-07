import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { BLOOD_THEME, fontFamily } from "../constants";

export const BloodSkeleton = React.memo(function BloodSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      <View style={styles.skeletonCard}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonPill} />
          <View style={[styles.skeletonPill, styles.skeletonPillNarrow]} />
        </View>
        <View style={styles.skeletonTitleBar} />
        <View style={[styles.skeletonTitleBar, styles.skeletonTitleMedium]} />
        <View style={styles.skeletonFooterBar} />
      </View>
      <View style={[styles.skeletonCard, styles.skeletonCardSpaced]}>
        <View style={styles.skeletonRow}>
          <View style={styles.skeletonPill} />
          <View style={[styles.skeletonPill, styles.skeletonPillNarrow]} />
        </View>
        <View style={styles.skeletonTitleBar} />
        <View style={[styles.skeletonTitleBar, styles.skeletonTitleShort]} />
        <View style={styles.skeletonFooterBar} />
      </View>
    </View>
  );
});

interface BloodErrorProps {
  message?: string;
  onRetry: () => void;
}

export const BloodError = React.memo(function BloodError({
  message,
  onRetry,
}: BloodErrorProps) {
  return (
    <View style={styles.card}>
      <View style={styles.errorIconCircle}>
        <Feather
          name="alert-circle"
          size={32}
          color={BLOOD_THEME.crimsonHighlight}
        />
      </View>
      <Text style={styles.title}>Failed to Load Blood Feed</Text>
      <Text style={styles.desc}>
        {message ||
          "An error occurred while fetching emergency requests. Please check your connection and try again."}
      </Text>
      <TouchableOpacity
        style={styles.retryBtn}
        onPress={onRetry}
        activeOpacity={0.8}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Retry loading blood requests"
      >
        <Feather
          name="refresh-cw"
          size={14}
          color={BLOOD_THEME.white}
          style={styles.btnIcon}
        />
        <Text style={styles.retryBtnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
});

interface BloodEmptyProps {
  searchQuery: string;
  activeFilter: string;
  hasActiveFilters?: boolean;
  onReset: () => void;
}

export const BloodEmpty = React.memo(function BloodEmpty({
  searchQuery,
  activeFilter,
  hasActiveFilters = false,
  onReset,
}: BloodEmptyProps) {
  const showReset = hasActiveFilters || activeFilter !== "ALL";
  return (
    <View style={styles.card}>
      <View style={styles.emptyIconCircle}>
        <Feather name="heart" size={36} color={BLOOD_THEME.crimson} />
      </View>
      <Text style={styles.title}>
        {searchQuery.trim()
          ? "No matching requests"
          : activeFilter === "URGENT"
            ? "No Urgent Requests"
            : "No Requests Found"}
      </Text>
      <Text style={styles.desc}>
        {searchQuery.trim()
          ? `No blood requests matched "${searchQuery}".`
          : "There are currently no blood donor requests matching your selected filters."}
      </Text>
      {showReset && (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={onReset}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Reset blood feed filters"
        >
          <Text style={styles.resetBtnText}>Reset Filters</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: BLOOD_THEME.cardRadius,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: BLOOD_THEME.errorTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: BLOOD_THEME.roseBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BLOOD_THEME.neutralText,
    marginBottom: 8,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    color: BLOOD_THEME.subtleText,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.deepNavy,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  btnIcon: {
    marginRight: 8,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  resetBtn: {
    backgroundColor: BLOOD_THEME.crimson,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  resetBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  skeletonContainer: {
    paddingVertical: 4,
  },
  skeletonCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: BLOOD_THEME.cardRadius,
    padding: 20,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  skeletonCardSpaced: {
    marginTop: 14,
  },
  skeletonRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  skeletonPill: {
    width: 80,
    height: 22,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    borderRadius: 11,
  },
  skeletonPillNarrow: {
    width: 70,
  },
  skeletonTitleBar: {
    height: 18,
    backgroundColor: BLOOD_THEME.borderInput,
    borderRadius: 6,
    marginBottom: 8,
  },
  skeletonTitleMedium: {
    width: "60%",
  },
  skeletonTitleShort: {
    width: "50%",
  },
  skeletonFooterBar: {
    width: "40%",
    height: 16,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    borderRadius: 6,
    marginTop: 10,
  },
});
