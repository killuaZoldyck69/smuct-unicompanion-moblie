import React from "react";
import { View, StyleSheet } from "react-native";
import { ExamTheme } from "../theme";

interface SkeletonProps {
  theme: ExamTheme;
}

export const ExamLoadingSkeleton = React.memo(function ExamLoadingSkeleton({
  theme,
}: SkeletonProps) {
  return (
    <View
      accessible
      accessibilityLabel="Loading exam schedule"
      style={styles.container}
    >
      <View
        style={[
          styles.heroSkeleton,
          {
            backgroundColor: theme.surface,
            borderColor: theme.cardBorder,
            borderRadius: theme.cardRadius,
          },
        ]}
      >
        <View
          style={[styles.leftBar, { backgroundColor: theme.surfaceMuted }]}
        />
        <View style={styles.heroInner}>
          <View
            style={[
              styles.skeletonPill,
              { width: 88, height: 22, backgroundColor: theme.surfaceMuted },
            ]}
          />
          <View
            style={[
              styles.skeletonBlock,
              {
                width: "68%",
                height: 24,
                marginTop: 10,
                backgroundColor: theme.surfaceMuted,
              },
            ]}
          />
          <View
            style={[
              styles.skeletonBlock,
              {
                width: 64,
                height: 20,
                marginTop: 8,
                backgroundColor: theme.surfaceMuted,
              },
            ]}
          />
          <View
            style={[
              styles.skeletonBlock,
              {
                width: "54%",
                height: 15,
                marginTop: 10,
                backgroundColor: theme.surfaceMuted,
              },
            ]}
          />
          <View
            style={[
              styles.skeletonBlock,
              {
                width: "44%",
                height: 15,
                marginTop: 6,
                backgroundColor: theme.surfaceMuted,
              },
            ]}
          />
          <View
            style={[
              styles.bottomBarSkeleton,
              { backgroundColor: theme.surfaceMuted, marginTop: 14 },
            ]}
          />
        </View>
      </View>

      <View
        style={[
          styles.tabsSkeleton,
          { backgroundColor: theme.tabBarBg },
        ]}
      />

      {[1, 2, 3].map((key) => (
        <View
          key={key}
          style={[
            styles.cardSkeleton,
            {
              backgroundColor: theme.surface,
              borderColor: theme.cardBorder,
              borderRadius: theme.cardRadius,
            },
          ]}
        >
          <View
            style={[
              styles.leftBar,
              { backgroundColor: theme.surfaceMuted },
            ]}
          />
          <View style={styles.cardInner}>
            <View
              style={[
                styles.skeletonBlock,
                { width: 120, height: 12, backgroundColor: theme.surfaceMuted },
              ]}
            />

            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <View
                style={[
                  styles.skeletonBlock,
                  { width: 130, height: 15, backgroundColor: theme.surfaceMuted },
                ]}
              />
              <View
                style={[
                  styles.skeletonPill,
                  { width: 68, height: 20, backgroundColor: theme.surfaceMuted },
                ]}
              />
            </View>

            <View style={styles.pillRow}>
              <View
                style={[
                  styles.skeletonBlock,
                  { width: 62, height: 18, backgroundColor: theme.surfaceMuted },
                ]}
              />
              <View
                style={[
                  styles.skeletonBlock,
                  { width: 88, height: 18, backgroundColor: theme.surfaceMuted },
                ]}
              />
            </View>

            <View
              style={[
                styles.skeletonBlock,
                { width: "68%", height: 18, marginTop: 8, backgroundColor: theme.surfaceMuted },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 2,
  },
  heroSkeleton: {
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    marginBottom: 16,
  },
  heroInner: {
    paddingLeft: 18,
    paddingRight: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  bottomBarSkeleton: {
    height: 44,
    borderRadius: 14,
  },
  tabsSkeleton: {
    height: 56,
    borderRadius: 14,
    marginBottom: 18,
  },
  cardSkeleton: {
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    marginBottom: 12,
  },
  leftBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3.5,
  },
  cardInner: {
    paddingLeft: 16,
    paddingRight: 14,
    paddingTop: 12,
    paddingBottom: 13,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pillRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  skeletonBlock: {
    borderRadius: 6,
  },
  skeletonPill: {
    borderRadius: 9999,
  },
});
