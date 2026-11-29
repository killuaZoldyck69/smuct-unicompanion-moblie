import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

interface SubmissionsAnalyticsCardProps {
  total: number;
  submitted: number;
  pending: number;
  graded: number;
  isOffline?: boolean;
  readOnly?: boolean;
  onViewAll?: () => void;
  onBulkGrade?: () => void;
}

export const SubmissionsAnalyticsCard: React.FC<SubmissionsAnalyticsCardProps> = React.memo(
  ({ total, submitted, pending, graded, isOffline = false, readOnly = false, onViewAll, onBulkGrade }) => {
    return (
      <View style={styles.container}>
        {/* Header Row */}
        <View style={styles.sectionHeaderRow}>
          <Text
            style={styles.sectionTitle}
            numberOfLines={2}
            ellipsizeMode="tail"
            accessibilityRole="header"
          >
            {isOffline ? "In-Person Evaluation Overview" : "Submissions Overview"}
          </Text>
          <View style={styles.headerRightActions}>
            {!readOnly && onBulkGrade && (
              <Pressable
                style={({ pressed }) => [
                  styles.headerBulkBtn,
                  pressed && Platform.OS === "ios" && { opacity: 0.75 },
                ]}
                hitSlop={6}
                android_ripple={{ color: colors.semantic.blue.alpha14, borderless: false }}
                onPress={onBulkGrade}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Open bulk grade from overview"
              >
                <Feather
                  name="layers"
                  size={12}
                  color={colors.semantic.blue.darker}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.headerBulkBtnText} maxFontSizeMultiplier={1.2}>
                  Bulk Grade
                </Text>
              </Pressable>
            )}
            {onViewAll && (
              <TouchableOpacity
                onPress={onViewAll}
                hitSlop={6}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="View all submissions"
              >
                <Text style={styles.sectionActionText}>View all</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Stats Cards: Total | (Submitted if online) | Pending | Graded */}
        <View style={styles.statsRow}>
          {/* 1. Total */}
          <View style={styles.statBox}>
            <Text style={styles.statNum} maxFontSizeMultiplier={1.2}>
              {total}
            </Text>
            <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
              {isOffline ? "Enrolled" : "Total"}
            </Text>
          </View>

          {/* 2. Submitted (Only for online) */}
          {!isOffline && (
            <View style={styles.statBox}>
              <Text style={styles.statNum} maxFontSizeMultiplier={1.2}>
                {submitted}
              </Text>
              <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
                Submitted
              </Text>
            </View>
          )}

          {/* 3. Pending (Rose tint with dark rose WCAG contrast) */}
          <View style={[styles.statBox, styles.statBoxPending]}>
            <Text
              style={[styles.statNum, { color: colors.semantic.rose.darkText }]}
              maxFontSizeMultiplier={1.2}
            >
              {pending}
            </Text>
            <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
              Pending
            </Text>
          </View>

          {/* 4. Graded (Green tint with dark emerald WCAG contrast) */}
          <View style={[styles.statBox, styles.statBoxGraded]}>
            <Text
              style={[styles.statNum, { color: colors.semantic.emerald.darkText }]}
              maxFontSizeMultiplier={1.2}
            >
              {graded}
            </Text>
            <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
              Graded
            </Text>
          </View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 10,
  },
  sectionTitle: {
    flex: 1,
    flexShrink: 1,
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyInk,
  },
  sectionActionText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.semantic.blue.darker,
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerBulkBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: colors.semantic.blue.tint,
    borderColor: colors.semantic.blue.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    overflow: "hidden",
  },
  headerBulkBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.blue.darker,
    includeFontPadding: false,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.slate50,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.navyAlpha05,
  },
  statBoxPending: {
    backgroundColor: colors.semantic.rose.tint,
    borderColor: colors.semantic.rose.softBorder,
  },
  statBoxGraded: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderColor: colors.semantic.emerald.soft,
  },
  statNum: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 4,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statLabel: {
    fontFamily,
    fontSize: 11,
    includeFontPadding: false,
    color: colors.slate500,
    fontWeight: "600",
  },
});
