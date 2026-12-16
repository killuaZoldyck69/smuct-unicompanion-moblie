import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  AdminBusFleetStats,
  BUS_ADMIN_LIMITS,
} from "@/features/bus/bus-admin-logic";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";

interface AdminBusSummaryProps {
  stats: AdminBusFleetStats;
  isOffline: boolean;
  isFleetFull: boolean;
  onAddRoute: () => void;
}

export const AdminBusSummary = React.memo(function AdminBusSummary({
  stats,
  isOffline,
  isFleetFull,
  onAddRoute,
}: AdminBusSummaryProps) {
  const isAddDisabled = isOffline || isFleetFull;
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badgePill}>
          <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>
            FLEET CONTROL
          </Text>
        </View>
        <View style={styles.directionChip}>
          <Text style={styles.directionChipText} maxFontSizeMultiplier={1.25}>
            To Campus: {stats.toCampus} • From: {stats.fromCampus}
          </Text>
        </View>
      </View>

      <Text style={styles.title}>Transport Fleet Manager</Text>
      <Text style={styles.subtitle}>
        Create routes, manage stops, update driver contacts, or pause seasonal shuttles.
      </Text>

      <View style={styles.statsRow}>
        <View
          style={styles.statItem}
          accessible={true}
          accessibilityLabel={`${stats.total} total routes`}
        >
          <Text style={styles.statValue} maxFontSizeMultiplier={1.25}>
            {stats.total}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
            Total Routes
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View
          style={styles.statItem}
          accessible={true}
          accessibilityLabel={`${stats.active} active routes`}
        >
          <Text style={styles.statValueActive} maxFontSizeMultiplier={1.25}>
            {stats.active}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
            Active
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View
          style={styles.statItem}
          accessible={true}
          accessibilityLabel={`${stats.paused} paused routes`}
        >
          <Text style={styles.statValuePaused} maxFontSizeMultiplier={1.25}>
            {stats.paused}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
            Paused
          </Text>
        </View>
      </View>

      <BusPressable
        containerStyle={[
          styles.addBtnClip,
          isAddDisabled && styles.addBtnDisabled,
        ]}
        style={styles.addBtn}
        onPress={onAddRoute}
        disabled={isAddDisabled}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ disabled: isAddDisabled }}
        accessibilityLabel={
          isFleetFull
            ? `Fleet limit reached (${BUS_ADMIN_LIMITS.maxRoutesList} of ${BUS_ADMIN_LIMITS.maxRoutesList})`
            : "Add new bus route"
        }
      >
        <Feather
          name={isFleetFull ? "slash" : "plus"}
          size={16}
          color={colors.navyDeep}
        />
        <Text
          style={styles.addBtnText}
          numberOfLines={1}
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.25}
        >
          {isFleetFull
            ? `Fleet Limit Reached (${BUS_ADMIN_LIMITS.maxRoutesList}/${BUS_ADMIN_LIMITS.maxRoutesList})`
            : "Add New Bus Route"}
        </Text>
      </BusPressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.navyDeep,
    borderRadius: 28,
    padding: 20,
    marginBottom: 16,
    ...BUS_UI_THEME.heroShadow,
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
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  badgeText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.8,
    includeFontPadding: false,
  },
  directionChip: {
    backgroundColor: colors.whiteAlpha10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  directionChipText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.slate300,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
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
    lineHeight: 22,
    fontWeight: "800",
    color: colors.white,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statValueActive: {
    fontFamily,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.semantic.emerald.light,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statValuePaused: {
    fontFamily,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.semantic.amber.solid,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statLabel: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    color: colors.slate300,
    marginTop: 2,
    includeFontPadding: false,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.whiteAlpha15,
  },
  addBtnClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 18,
  },
  addBtnDisabled: {
    opacity: 0.6,
  },
  addBtnText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.navyDeep,
    includeFontPadding: false,
  },
});
