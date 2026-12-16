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

const ADD_BTN_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 } as const;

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
          <Text
            style={styles.badgeText}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            FLEET CONTROL
          </Text>
        </View>

        <View
          style={styles.capacityPill}
          accessible={true}
          accessibilityLabel={`${stats.total} of ${BUS_ADMIN_LIMITS.maxRoutesList} route slots used`}
        >
          <Text
            style={styles.capacityText}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
          >
            {stats.total}/{BUS_ADMIN_LIMITS.maxRoutesList} SLOTS
          </Text>
        </View>
      </View>

      <View style={styles.calloutRow}>
        <View style={styles.calloutLeft}>
          <Text
            style={styles.title}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            Transport Fleet
          </Text>
          <Text
            style={styles.subtitle}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            Routes, stops &amp; live timings
          </Text>
        </View>

        <BusPressable
          containerStyle={[
            styles.addBtnClip,
            isAddDisabled && styles.addBtnDisabled,
          ]}
          style={styles.addBtn}
          onPress={onAddRoute}
          disabled={isAddDisabled}
          hitSlop={ADD_BTN_HIT_SLOP}
          rippleColor={colors.navyAlpha08}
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
            size={14}
            color={colors.navyDeep}
          />
          <Text
            style={styles.addBtnText}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            {isFleetFull ? "Fleet Full" : "Add Route"}
          </Text>
        </BusPressable>
      </View>

      <View style={styles.metricsStrip}>
        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`${stats.total} total routes`}
        >
          <Text style={styles.metricText} maxFontSizeMultiplier={1.2}>
            <Text style={styles.metricValue}>{stats.total}</Text>{" "}
            <Text style={styles.metricLabel}>Total</Text>
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`${stats.active} active routes`}
        >
          <Text style={styles.metricText} maxFontSizeMultiplier={1.2}>
            <Text style={styles.metricValueActive}>{stats.active}</Text>{" "}
            <Text style={styles.metricLabel}>Active</Text>
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`${stats.paused} paused routes`}
        >
          <Text style={styles.metricText} maxFontSizeMultiplier={1.2}>
            <Text style={styles.metricValuePaused}>{stats.paused}</Text>{" "}
            <Text style={styles.metricLabel}>Paused</Text>
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.navyDeep,
    borderRadius: BUS_UI_THEME.cardRadius,
    padding: 16,
    marginBottom: 12,
    ...BUS_UI_THEME.heroShadow,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  badgePill: {
    flexShrink: 1,
    backgroundColor: colors.whiteAlpha15,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  badgeText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.7,
    includeFontPadding: false,
  },
  capacityPill: {
    flexShrink: 0,
    backgroundColor: colors.whiteAlpha12,
    borderWidth: 1,
    borderColor: colors.whiteAlpha18,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  capacityText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "700",
    color: colors.slate300,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  calloutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  calloutLeft: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    color: colors.slate300,
  },
  addBtnClip: {
    flexShrink: 0,
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
  },
  addBtnDisabled: {
    opacity: 0.55,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 13,
  },
  addBtnText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "800",
    color: colors.navyDeep,
    includeFontPadding: false,
  },
  metricsStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.whiteAlpha10,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  metricCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  metricText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    includeFontPadding: false,
    textAlign: "center",
  },
  metricValue: {
    fontWeight: "800",
    color: colors.white,
    fontVariant: ["tabular-nums"],
  },
  metricValueActive: {
    fontWeight: "800",
    color: colors.semantic.emerald.light,
    fontVariant: ["tabular-nums"],
  },
  metricValuePaused: {
    fontWeight: "800",
    color: colors.semantic.amber.solid,
    fontVariant: ["tabular-nums"],
  },
  metricLabel: {
    fontWeight: "600",
    color: colors.slate300,
  },
  metricDivider: {
    width: 1,
    height: 14,
    backgroundColor: colors.whiteAlpha15,
  },
});
