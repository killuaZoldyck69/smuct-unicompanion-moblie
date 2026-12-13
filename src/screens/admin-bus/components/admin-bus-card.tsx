import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatOperatingDaysSummary } from "@/features/bus/bus-logic";
import type { BusScheduleItem } from "@/features/bus/types";
import { ADMIN_BUS_THEME, fontFamily, titleFontFamily } from "../constants";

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
  const isToCampus = item.direction === "TO_CAMPUS";
  const stops = Array.isArray(item.stops) ? item.stops : [];
  const daysSummary = formatOperatingDaysSummary(item.operatingDays);

  return (
    <View style={[styles.card, !item.isActive && styles.cardPaused]}>
      {/* Meta Badges Row */}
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
            maxFontSizeMultiplier={1.35}
          >
            {item.isActive ? "Active" : "Paused"}
          </Text>
        </View>

        <View
          style={[
            styles.directionBadge,
            isToCampus ? styles.directionToCampus : styles.directionFromCampus,
          ]}
        >
          <Feather
            name={isToCampus ? "arrow-up-right" : "arrow-down-left"}
            size={11}
            color={
              isToCampus
                ? colors.semantic.emerald.darker
                : colors.semantic.blue.darker
            }
          />
          <Text
            style={[
              styles.directionText,
              isToCampus
                ? styles.directionTextToCampus
                : styles.directionTextFromCampus,
            ]}
            maxFontSizeMultiplier={1.35}
          >
            {isToCampus ? "To Campus" : "From Campus"}
          </Text>
        </View>

        <View style={styles.busNumBadge}>
          <Text style={styles.busNumText} maxFontSizeMultiplier={1.35}>
            {item.busNumber}
          </Text>
        </View>
      </View>

      {/* Main Title & Time */}
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text
            style={[styles.routeTitle, !item.isActive && styles.routeTitleMuted]}
            numberOfLines={2}
          >
            {item.route}
          </Text>
          <Text style={styles.metaLine}>
            {stops.length} {stops.length === 1 ? "stop" : "stops"} • {daysSummary}
          </Text>
        </View>

        <View style={styles.timeCol}>
          <Text style={styles.timeText} maxFontSizeMultiplier={1.35}>
            {item.departureTime}
          </Text>
        </View>
      </View>

      {/* Stops Preview */}
      {stops.length > 0 ? (
        <Text style={styles.stopsSnippet} numberOfLines={2}>
          {stops.join(" → ")}
        </Text>
      ) : null}

      {/* Optional Driver & Notes Line */}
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

      {/* Action Bar */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => onEdit(item)}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${item.route}`}
        >
          <Feather name="edit-2" size={14} color={colors.slate700} />
          <Text style={styles.actionBtnText} maxFontSizeMultiplier={1.35}>
            Edit
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtn,
            item.isActive ? styles.actionBtnPause : styles.actionBtnActivate,
            (isToggling || isOffline) && styles.actionBtnDisabled,
          ]}
          onPress={() => onToggleActive(item)}
          disabled={isToggling || isOffline}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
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
                maxFontSizeMultiplier={1.35}
              >
                {item.isActive ? "Pause" : "Activate"}
              </Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionBtnDelete,
            isOffline && styles.actionBtnDisabled,
          ]}
          onPress={() => onDelete(item)}
          disabled={isOffline}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.route}`}
        >
          <Feather name="trash-2" size={14} color={colors.semantic.red.deep} />
          <Text style={styles.actionDeleteText} maxFontSizeMultiplier={1.35}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: ADMIN_BUS_THEME.cardRadius,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...ADMIN_BUS_THEME.cardShadow,
  },
  cardPaused: {
    borderColor: colors.semantic.amber.border,
    backgroundColor: colors.semantic.amber.softSurface,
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
    borderRadius: ADMIN_BUS_THEME.pillRadius,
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
    fontWeight: "800",
  },
  statusTextActive: {
    color: colors.semantic.emerald.darkText,
  },
  statusTextPaused: {
    color: colors.semantic.amber.darkText,
  },
  directionBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    gap: 4,
  },
  directionToCampus: {
    backgroundColor: colors.semantic.emerald.tint,
  },
  directionFromCampus: {
    backgroundColor: colors.semantic.blue.tint,
  },
  directionText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
  },
  directionTextToCampus: {
    color: colors.semantic.emerald.darker,
  },
  directionTextFromCampus: {
    color: colors.semantic.blue.darker,
  },
  busNumBadge: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
  },
  busNumText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate700,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCol: {
    flex: 1,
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
    fontWeight: "800",
    color: colors.navyDeep,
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
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 40,
    borderRadius: 12,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  actionBtnPause: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  actionBtnActivate: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.border,
  },
  actionBtnDelete: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    minHeight: 40,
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
    fontWeight: "700",
    color: colors.slate700,
  },
  actionPauseText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.amber.darkText,
  },
  actionActivateText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
  },
  actionDeleteText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.red.deep,
  },
});
