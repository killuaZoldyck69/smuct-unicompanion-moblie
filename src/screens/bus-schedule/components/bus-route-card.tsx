import React, { useCallback, useState } from "react";
import { LayoutAnimation, Platform, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  formatOperatingDaysSummary,
  sanitizePhoneForDial,
} from "@/features/bus/bus-logic";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusDirectionBadge } from "@/features/bus/components/bus-direction-badge";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { EnrichedBusScheduleItem } from "@/features/bus/types";
import { BusStopTimeline } from "./bus-stop-timeline";
import { BusDriverBar } from "./bus-driver-bar";

interface BusRouteCardProps {
  enriched: EnrichedBusScheduleItem;
  isNextDeparture: boolean;
  searchQuery: string;
  onTogglePin: (routeId: string) => void;
  onCallDriver: (phone: string) => void;
  onCopyPhone: (phone: string) => void;
}

const PIN_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

export const BusRouteCard = React.memo(function BusRouteCard({
  enriched,
  isNextDeparture,
  searchQuery,
  onTogglePin,
  onCallDriver,
  onCopyPhone,
}: BusRouteCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { item, isPinned, departureStatus, matchedStopIndices, matchedStopNames } =
    enriched;
  const isToCampus = item.direction === "TO_CAMPUS";
  const operatingSummary = formatOperatingDaysSummary(item.operatingDays);
  const dialablePhone = sanitizePhoneForDial(item.driverPhone);
  const hasDriverSection = Boolean(item.driverName || item.driverPhone);
  const hasMatchedStopsPreview =
    searchQuery.trim().length > 0 && matchedStopNames.length > 0;

  const toggleExpand = useCallback(() => {
    if (Platform.OS === "ios") {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setIsExpanded((prev) => !prev);
  }, []);

  const isStatusNext = isNextDeparture && departureStatus.state === "UPCOMING";
  const isStatusUpcoming =
    departureStatus.state === "UPCOMING" && !isStatusNext;
  const isStatusDeparted = departureStatus.state === "DEPARTED";
  const statusText = isStatusNext
    ? `Next · ${departureStatus.label}`
    : departureStatus.label;

  return (
    <View style={[styles.card, isNextDeparture && styles.cardNextHighlight]}>
      <View style={styles.metaHeaderRow}>
        <View style={styles.metaPillsWrap}>
          <BusDirectionBadge direction={item.direction} />

          <View style={styles.busNumberPill}>
            <Text style={styles.busNumberText} maxFontSizeMultiplier={1.2}>
              {item.busNumber}
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              isStatusNext
                ? styles.statusPillNext
                : isStatusUpcoming
                  ? styles.statusPillUpcoming
                  : isStatusDeparted
                    ? styles.statusPillDeparted
                    : styles.statusPillMuted,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isStatusNext
                  ? styles.statusTextNext
                  : isStatusUpcoming
                    ? styles.statusTextUpcoming
                    : isStatusDeparted
                      ? styles.statusTextDeparted
                      : styles.statusTextMuted,
              ]}
              maxFontSizeMultiplier={1.2}
            >
              {statusText}
            </Text>
          </View>
        </View>

        <BusPressable
          containerStyle={[
            styles.pinButtonClip,
            isPinned && styles.pinButtonClipActive,
          ]}
          style={styles.pinButton}
          onPress={() => onTogglePin(item.id)}
          hitSlop={PIN_HIT_SLOP}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isPinned }}
          accessibilityLabel={isPinned ? "Unpin route" : "Pin route to top"}
        >
          <Feather
            name="bookmark"
            size={16}
            color={isPinned ? colors.semantic.amber.deep : colors.slate500}
          />
        </BusPressable>
      </View>

      <BusPressable
        containerStyle={styles.mainHeaderClip}
        style={styles.mainHeaderRow}
        onPress={toggleExpand}
        rippleColor={colors.navyAlpha06}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        accessibilityLabel={`${item.route}, ${isToCampus ? "To Campus" : "From Campus"}, departs at ${item.departureTime}, ${item.stops.length} stops. Tap to ${isExpanded ? "collapse" : "expand"}`}
      >
        <View style={styles.routeTitleCol}>
          <Text style={styles.routeNameText} numberOfLines={2}>
            {item.route}
          </Text>
          <View style={styles.subMetaRow}>
            <Text style={styles.subMetaText}>
              {item.stops.length === 0
                ? "Direct route"
                : `${item.stops.length} ${item.stops.length === 1 ? "stop" : "stops"}`}
            </Text>
            <Text style={styles.subMetaDot}>•</Text>
            <Text style={styles.subMetaText}>{operatingSummary}</Text>
          </View>
        </View>

        <View style={styles.timeExpandCol}>
          <Text style={styles.departureTimeText} maxFontSizeMultiplier={1.25}>
            {item.departureTime}
          </Text>
          <View style={styles.chevronRow}>
            <Text style={styles.detailsToggleLabel} maxFontSizeMultiplier={1.2}>
              {isExpanded ? "Hide" : "Details"}
            </Text>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.slate500}
            />
          </View>
        </View>
      </BusPressable>

      {hasMatchedStopsPreview ? (
        <View style={styles.matchedStopBanner}>
          <Feather
            name="map-pin"
            size={12}
            color={colors.semantic.amber.darkText}
          />
          <Text style={styles.matchedStopBannerText} numberOfLines={1}>
            Matches stop: {matchedStopNames[0]}
            {matchedStopNames.length > 1
              ? ` (+${matchedStopNames.length - 1} more)`
              : ""}
          </Text>
        </View>
      ) : null}

      {isExpanded ? (
        <View style={styles.expandedDrawer}>
          <View style={styles.drawerDivider} />

          <BusStopTimeline
            routeId={item.id}
            stops={item.stops}
            matchedStopIndices={matchedStopIndices}
          />

          {item.notes ? (
            <View style={styles.notesCard}>
              <Feather
                name="info"
                size={14}
                color={colors.semantic.sky.deep}
                style={styles.notesIcon}
              />
              <Text style={styles.notesText}>{item.notes}</Text>
            </View>
          ) : null}

          {hasDriverSection ? (
            <BusDriverBar
              driverName={item.driverName}
              driverPhone={item.driverPhone}
              dialablePhone={dialablePhone}
              onCallDriver={onCallDriver}
              onCopyPhone={onCopyPhone}
            />
          ) : null}
        </View>
      ) : null}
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
  cardNextHighlight: {
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  metaHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  metaPillsWrap: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    flex: 1,
    gap: 6,
    marginRight: 8,
  },
  busNumberPill: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  busNumberText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "700",
    color: colors.slate700,
    includeFontPadding: false,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  statusPillNext: {
    backgroundColor: colors.semantic.emerald.soft,
  },
  statusPillUpcoming: {
    backgroundColor: colors.semantic.sky.tint,
  },
  statusPillDeparted: {
    backgroundColor: colors.slate100,
  },
  statusPillMuted: {
    backgroundColor: colors.semantic.amber.tint,
  },
  statusText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statusTextNext: {
    color: colors.semantic.emerald.darkText,
  },
  statusTextUpcoming: {
    color: colors.semantic.sky.deep,
  },
  statusTextDeparted: {
    color: colors.slate600,
  },
  statusTextMuted: {
    color: colors.semantic.amber.darkText,
  },
  pinButtonClip: {
    borderRadius: 22,
    backgroundColor: colors.slate50,
  },
  pinButtonClipActive: {
    backgroundColor: colors.semantic.amber.tint,
  },
  pinButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  mainHeaderClip: {
    borderRadius: 14,
  },
  mainHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 2,
  },
  routeTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  routeNameText: {
    fontFamily: titleFontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.onSurface,
    lineHeight: 22,
    marginBottom: 4,
  },
  subMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  subMetaText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate500,
  },
  subMetaDot: {
    fontFamily,
    fontSize: 12,
    color: colors.slate400,
    marginHorizontal: 6,
  },
  timeExpandCol: {
    alignItems: "flex-end",
  },
  departureTimeText: {
    fontFamily: titleFontFamily,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "800",
    color: colors.navyDeep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
    marginBottom: 3,
  },
  chevronRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  detailsToggleLabel: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.slate500,
    includeFontPadding: false,
  },
  matchedStopBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  matchedStopBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.amber.darkText,
  },
  expandedDrawer: {
    marginTop: 12,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: colors.dividerSubtle,
    marginBottom: 12,
  },
  notesCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
    gap: 8,
  },
  notesIcon: {
    marginTop: 1,
  },
  notesText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    color: colors.semantic.sky.deep,
  },
});
