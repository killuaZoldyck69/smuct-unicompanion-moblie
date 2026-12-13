import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { AdminBusFleetStats } from "@/features/bus/bus-admin-logic";
import { ADMIN_BUS_THEME, fontFamily, titleFontFamily } from "../constants";

interface AdminBusSummaryProps {
  stats: AdminBusFleetStats;
  isOffline: boolean;
  onAddRoute: () => void;
}

export const AdminBusSummary = React.memo(function AdminBusSummary({
  stats,
  isOffline,
  onAddRoute,
}: AdminBusSummaryProps) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badgePill}>
          <Text style={styles.badgeText} maxFontSizeMultiplier={1.35}>
            FLEET CONTROL
          </Text>
        </View>
        <View style={styles.directionChip}>
          <Text style={styles.directionChipText} maxFontSizeMultiplier={1.35}>
            To Campus: {stats.toCampus} • From: {stats.fromCampus}
          </Text>
        </View>
      </View>

      <Text style={styles.title}>Transport Fleet Manager</Text>
      <Text style={styles.subtitle}>
        Create routes, manage stops, update driver contacts, or pause seasonal shuttles.
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue} maxFontSizeMultiplier={1.35}>
            {stats.total}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Total Routes
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValueActive} maxFontSizeMultiplier={1.35}>
            {stats.active}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Active
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValuePaused} maxFontSizeMultiplier={1.35}>
            {stats.paused}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Paused
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.addBtn, isOffline && styles.addBtnDisabled]}
        onPress={onAddRoute}
        disabled={isOffline}
        activeOpacity={0.85}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Add new bus route"
      >
        <Feather name="plus" size={16} color={colors.navyDeep} />
        <Text style={styles.addBtnText} maxFontSizeMultiplier={1.35}>
          Add New Bus Route
        </Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.navyDeep,
    borderRadius: 28,
    padding: 20,
    marginBottom: 16,
    ...ADMIN_BUS_THEME.heroShadow,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  badgePill: {
    backgroundColor: colors.whiteAlpha15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
  },
  badgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.8,
  },
  directionChip: {
    backgroundColor: colors.whiteAlpha10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
  },
  directionChipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate300,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 21,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    lineHeight: 18,
    color: colors.slate300,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.whiteAlpha10,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 14,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.white,
  },
  statValueActive: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.semantic.emerald.light,
  },
  statValuePaused: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.semantic.amber.solid,
  },
  statLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "600",
    color: colors.slate300,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.whiteAlpha15,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    minHeight: 44,
    paddingHorizontal: 18,
  },
  addBtnDisabled: {
    opacity: 0.6,
  },
  addBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.navyDeep,
  },
});
