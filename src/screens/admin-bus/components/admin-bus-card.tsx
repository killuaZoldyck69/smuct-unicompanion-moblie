import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatOperatingDaysSummary } from "@/features/bus/bus-logic";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusDirectionBadge } from "@/features/bus/components/bus-direction-badge";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { BusScheduleItem } from "@/features/bus/types";

interface AdminBusCardProps {
  item: BusScheduleItem;
  isToggling: boolean;
  isOffline: boolean;
  onEdit: (item: BusScheduleItem) => void;
  onToggleActive: (item: BusScheduleItem) => void;
  onDelete: (item: BusScheduleItem) => void;
}

export const AdminBusCard = React.memo(function AdminBusCard({
  item,
  isToggling,
  isOffline,
  onEdit,
  onToggleActive,
  onDelete,
}: AdminBusCardProps) {
  const daysSummary = formatOperatingDaysSummary(item.operatingDays);

  return (
    <View style={[styles.card, !item.isActive && styles.cardPaused]}>
      <View style={styles.metaRow}>
        <View
          style={[
            styles.statusBadge,
            item.isActive ? styles.statusActive : styles.statusPaused,
          ]}
        >
          <View
            style={[
              styles.statusDot,
              item.isActive ? styles.dotActive : styles.dotPaused,
            ]}
          />
          <Text
            style={[
              styles.statusText,
              item.isActive ? styles.statusTextActive : styles.statusTextPaused,
            ]}
            maxFontSizeMultiplier={1.2}
          >
            {item.isActive ? "Active" : "Paused"}
          </Text>
        </View>

        <BusDirectionBadge direction={item.direction} />

        <View style={styles.busNumBadge}>
          <Text style={styles.busNumText} maxFontSizeMultiplier={1.2}>
            {item.busNumber}
          </Text>
        </View>
      </View>

      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text
            style={[styles.routeTitle, !item.isActive && styles.routeTitleMuted]}
            numberOfLines={2}
          >
            {item.route}
          </Text>
          <Text style={styles.metaLine}>
            {item.stops.length} {item.stops.length === 1 ? "stop" : "stops"} •{" "}
            {daysSummary}
          </Text>
        </View>

        <View style={styles.timeCol}>
          <Text style={styles.timeText} maxFontSizeMultiplier={1.25}>
            {item.departureTime}
          </Text>
        </View>
      </View>

      {item.stops.length > 0 ? (
        <Text style={styles.stopsSnippet} numberOfLines={2}>
          {item.stops.join(" → ")}
        </Text>
      ) : null}

      {item.driverName || item.driverPhone || item.notes ? (
        <View style={styles.extraMetaBox}>
          {item.driverName || item.driverPhone ? (
            <View style={styles.extraMetaRow}>
              <Feather name="user" size={12} color={colors.slate500} />
              <Text style={styles.extraMetaText} numberOfLines={1}>
                {[item.driverName, item.driverPhone].filter(Boolean).join(" • ")}
              </Text>
            </View>
          ) : null}
          {item.notes ? (
            <View style={styles.extraMetaRow}>
              <Feather name="info" size={12} color={colors.semantic.sky.deep} />
              <Text style={styles.extraMetaNotes} numberOfLines={2}>
                {item.notes}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <BusPressable
          containerStyle={styles.actionBtnClip}
          style={styles.actionBtn}
          onPress={() => onEdit(item)}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.route}`}
        >
          <Feather name="edit-2" size={14} color={colors.slate700} />
          <Text
            style={styles.actionBtnText}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            Edit
          </Text>
        </BusPressable>

        <BusPressable
          containerStyle={[
            styles.actionBtnClip,
            item.isActive ? styles.actionBtnPause : styles.actionBtnActivate,
            (isToggling || isOffline) && styles.actionBtnDisabled,
          ]}
          style={styles.actionBtn}
          onPress={() => onToggleActive(item)}
          disabled={isToggling || isOffline}
          rippleColor={
            item.isActive
              ? colors.semantic.amber.border
              : colors.semantic.emerald.border
          }
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{
            disabled: isToggling || isOffline,
            busy: isToggling,
          }}
          accessibilityLabel={
            item.isActive ? `Pause ${item.route}` : `Activate ${item.route}`
          }
        >
          {isToggling ? (
            <ActivityIndicator
              size="small"
              color={
                item.isActive
                  ? colors.semantic.amber.darkText
                  : colors.semantic.emerald.darker
              }
            />
          ) : (
            <>
              <Feather
                name={item.isActive ? "pause-circle" : "play-circle"}
                size={14}
                color={
                  item.isActive
                    ? colors.semantic.amber.darkText
                    : colors.semantic.emerald.darker
                }
              />
              <Text
                style={
                  item.isActive
                    ? styles.actionPauseText
                    : styles.actionActivateText
                }
                numberOfLines={1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={1.2}
              >
                {item.isActive ? "Pause" : "Activate"}
              </Text>
            </>
          )}
        </BusPressable>

        <BusPressable
          containerStyle={[
            styles.actionBtnDeleteClip,
            isOffline && styles.actionBtnDisabled,
          ]}
          style={styles.actionBtn}
          onPress={() => onDelete(item)}
          disabled={isOffline}
          rippleColor={colors.semantic.red.border}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isOffline }}
          accessibilityLabel={`Delete ${item.route}`}
        >
          <Feather name="trash-2" size={14} color={colors.semantic.red.deep} />
          <Text
            style={styles.actionDeleteText}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            Delete
          </Text>
        </BusPressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: BUS_UI_THEME.cardRadius,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BUS_UI_THEME.cardShadow,
  },
  cardPaused: {
    borderColor: colors.semantic.amber.border,
    backgroundColor: colors.semantic.amber.softSurface,
    elevation: 0,
    shadowOpacity: 0,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
    gap: 5,
  },
  statusActive: {
    backgroundColor: colors.semantic.emerald.soft,
  },
  statusPaused: {
    backgroundColor: colors.semantic.amber.soft,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: colors.semantic.emerald.solid,
  },
  dotPaused: {
    backgroundColor: colors.semantic.amber.solid,
  },
  statusText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    includeFontPadding: false,
  },
  statusTextActive: {
    color: colors.semantic.emerald.darkText,
  },
  statusTextPaused: {
    color: colors.semantic.amber.darkText,
  },
  busNumBadge: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  busNumText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "700",
    color: colors.slate700,
    includeFontPadding: false,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  routeTitle: {
    fontFamily: titleFontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.onSurface,
    lineHeight: 22,
    marginBottom: 3,
  },
  routeTitleMuted: {
    color: colors.slate600,
  },
  metaLine: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
  },
  timeCol: {
    backgroundColor: colors.slate50,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  timeText: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "800",
    color: colors.navyDeep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  stopsSnippet: {
    fontFamily,
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 17,
    marginTop: 10,
    backgroundColor: colors.slate50,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  extraMetaBox: {
    marginTop: 10,
    gap: 4,
  },
  extraMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  extraMetaText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    color: colors.slate600,
    fontWeight: "600",
  },
  extraMetaNotes: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    color: colors.semantic.sky.deep,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.dividerSubtle,
  },
  actionBtnClip: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 8,
    minHeight: 48,
  },
  actionBtnPause: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  actionBtnActivate: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.border,
  },
  actionBtnDeleteClip: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.softBorder,
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  actionBtnText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.slate700,
    includeFontPadding: false,
  },
  actionPauseText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.amber.darkText,
    includeFontPadding: false,
  },
  actionActivateText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
    includeFontPadding: false,
  },
  actionDeleteText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.red.deep,
    includeFontPadding: false,
  },
});
