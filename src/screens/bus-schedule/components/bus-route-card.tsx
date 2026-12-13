import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  LayoutAnimation,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  formatOperatingDaysSummary,
  sanitizePhoneForDial,
} from "@/features/bus/bus-logic";
import type { EnrichedBusScheduleItem } from "@/features/bus/types";
import { BENTO_COLORS, fontFamily, titleFontFamily } from "../constants";

interface BusRouteCardProps {
  enriched: EnrichedBusScheduleItem;
  isNextDeparture: boolean;
  searchQuery: string;
  onTogglePin: (routeId: string) => void;
  onCallDriver: (phone: string) => void;
  onCopyPhone: (phone: string) => void;
}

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
  const stops = Array.isArray(item.stops) ? item.stops : [];
  const isToCampus = item.direction === "TO_CAMPUS";
  const operatingSummary = formatOperatingDaysSummary(item.operatingDays);
  const dialablePhone = sanitizePhoneForDial(item.driverPhone);
  const hasDriverSection = Boolean(item.driverName || item.driverPhone);
  const hasMatchedStopsPreview =
    searchQuery.trim().length > 0 && matchedStopNames.length > 0;

  const toggleExpand = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded((prev) => !prev);
  }, []);

  const statusText =
    isNextDeparture && departureStatus.state === "UPCOMING"
      ? `Next · ${departureStatus.label}`
      : departureStatus.label;

  const isStatusNext = isNextDeparture && departureStatus.state === "UPCOMING";
  const isStatusUpcoming = departureStatus.state === "UPCOMING" && !isStatusNext;
  const isStatusDeparted = departureStatus.state === "DEPARTED";

  return (
    <View style={[styles.card, isNextDeparture && styles.cardNextHighlight]}>
      {/* Top Meta & Pin Row */}
      <View style={styles.metaHeaderRow}>
        <View style={styles.metaPillsWrap}>
          <View
            style={[
              styles.directionPill,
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

          <View style={styles.busNumberPill}>
            <Text style={styles.busNumberText} maxFontSizeMultiplier={1.35}>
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
              maxFontSizeMultiplier={1.35}
            >
              {statusText}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onTogglePin(item.id)}
          style={[styles.pinButton, isPinned && styles.pinButtonActive]}
          activeOpacity={0.75}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isPinned }}
          accessibilityLabel={isPinned ? "Unpin route" : "Pin route to top"}
        >
          <Feather
            name="bookmark"
            size={16}
            color={isPinned ? colors.semantic.amber.accent : colors.slate400}
          />
        </TouchableOpacity>
      </View>

      {/* Main Route Header (Tap to Expand) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={toggleExpand}
        style={styles.mainHeaderRow}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        accessibilityLabel={`${item.route}, ${isToCampus ? "To Campus" : "From Campus"}, departs at ${item.departureTime}, ${stops.length} stops. Tap to ${isExpanded ? "collapse" : "expand"}`}
      >
        <View style={styles.routeTitleCol}>
          <Text style={styles.routeNameText} numberOfLines={2}>
            {item.route}
          </Text>
          <View style={styles.subMetaRow}>
            <Text style={styles.subMetaText}>
              {stops.length === 0
                ? "Direct route"
                : `${stops.length} ${stops.length === 1 ? "stop" : "stops"}`}
            </Text>
            <Text style={styles.subMetaDot}>•</Text>
            <Text style={styles.subMetaText}>{operatingSummary}</Text>
          </View>
        </View>

        <View style={styles.timeExpandCol}>
          <Text style={styles.departureTimeText} maxFontSizeMultiplier={1.35}>
            {item.departureTime}
          </Text>
          <View style={styles.chevronRow}>
            <Text style={styles.detailsToggleLabel} maxFontSizeMultiplier={1.35}>
              {isExpanded ? "Hide" : "Details"}
            </Text>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.slate500}
            />
          </View>
        </View>
      </TouchableOpacity>

      {/* Matched Stop Preview Chip while searching */}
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

      {/* Expanded Details Drawer */}
      {isExpanded ? (
        <View style={styles.expandedDrawer}>
          <View style={styles.drawerDivider} />

          {/* Stop Timeline */}
          {stops.length > 0 ? (
            <View style={styles.timelineContainer}>
              {stops.map((stop, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === stops.length - 1;
                const isMatched = matchedStopIndices.includes(idx);

                return (
                  <View key={`${item.id}-stop-${idx}`} style={styles.timelineRow}>
                    <View style={styles.timelineGraphicCol}>
                      <View
                        style={[
                          styles.timelineDot,
                          isFirst
                            ? styles.timelineDotStart
                            : isLast
                              ? styles.timelineDotEnd
                              : styles.timelineDotTransit,
                        ]}
                      />
                      {!isLast ? <View style={styles.timelineVerticalLine} /> : null}
                    </View>

                    <View
                      style={[
                        styles.stopContentRow,
                        isMatched && styles.stopContentRowMatched,
                        isLast && styles.stopContentRowLast,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stopNameText,
                          (isFirst || isLast || isMatched) &&
                            styles.stopNameTextPrimary,
                        ]}
                      >
                        {stop}
                      </Text>

                      <View style={styles.stopRoleRow}>
                        {isMatched ? (
                          <Text
                            style={styles.stopRolePillMatch}
                            maxFontSizeMultiplier={1.35}
                          >
                            MATCH
                          </Text>
                        ) : null}
                        {isFirst ? (
                          <Text
                            style={styles.stopRolePillStart}
                            maxFontSizeMultiplier={1.35}
                          >
                            START
                          </Text>
                        ) : null}
                        {isLast && stops.length > 1 ? (
                          <Text
                            style={styles.stopRolePillEnd}
                            maxFontSizeMultiplier={1.35}
                          >
                            END
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={styles.directRouteNotice}>
              Direct express route — no intermediate stops listed.
            </Text>
          )}

          {/* Route Notes */}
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

          {/* Driver Contact Bar */}
          {hasDriverSection ? (
            <View style={styles.driverBar}>
              <View style={styles.driverInfoCol}>
                <View style={styles.driverAvatar}>
                  <Feather name="user" size={14} color={colors.navyDeep} />
                </View>
                <View style={styles.driverTextCol}>
                  <Text style={styles.driverName} numberOfLines={1}>
                    {item.driverName || "Transport Contact"}
                  </Text>
                  {item.driverPhone ? (
                    <Text style={styles.driverPhone} numberOfLines={1}>
                      {item.driverPhone}
                    </Text>
                  ) : null}
                </View>
              </View>

              {dialablePhone ? (
                <View style={styles.driverActionsRow}>
                  <TouchableOpacity
                    style={styles.driverActionBtn}
                    onPress={() => onCallDriver(dialablePhone)}
                    activeOpacity={0.8}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${item.driverName || "driver"} at ${dialablePhone}`}
                  >
                    <Feather
                      name="phone"
                      size={13}
                      color={colors.semantic.emerald.darker}
                    />
                    <Text
                      style={styles.driverCallText}
                      maxFontSizeMultiplier={1.35}
                    >
                      Call
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.driverActionBtnSecondary}
                    onPress={() => onCopyPhone(dialablePhone)}
                    activeOpacity={0.8}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy phone number ${dialablePhone}`}
                  >
                    <Feather name="copy" size={13} color={colors.slate700} />
                    <Text
                      style={styles.driverCopyText}
                      maxFontSizeMultiplier={1.35}
                    >
                      Copy
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BENTO_COLORS.shadow,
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
  directionPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BENTO_COLORS.pillRadius,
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
  busNumberPill: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  busNumberText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate700,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BENTO_COLORS.pillRadius,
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
    fontWeight: "800",
  },
  statusTextNext: {
    color: colors.semantic.emerald.darkText,
  },
  statusTextUpcoming: {
    color: colors.semantic.sky.deep,
  },
  statusTextDeparted: {
    color: colors.slate500,
  },
  statusTextMuted: {
    color: colors.semantic.amber.darkText,
  },
  pinButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.slate50,
  },
  pinButtonActive: {
    backgroundColor: colors.semantic.amber.tint,
  },
  mainHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  routeTitleCol: {
    flex: 1,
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
    fontWeight: "800",
    color: colors.navyDeep,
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
    fontWeight: "700",
    color: colors.slate500,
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
  timelineContainer: {
    paddingLeft: 4,
    paddingRight: 2,
  },
  timelineRow: {
    flexDirection: "row",
    minHeight: 36,
  },
  timelineGraphicCol: {
    width: 22,
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
    zIndex: 1,
  },
  timelineDotStart: {
    backgroundColor: colors.semantic.emerald.solid,
  },
  timelineDotEnd: {
    backgroundColor: colors.navyDeep,
  },
  timelineDotTransit: {
    backgroundColor: colors.semantic.blue.solid,
  },
  timelineVerticalLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.slate200,
    marginTop: -2,
    marginBottom: -2,
  },
  stopContentRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 8,
    borderRadius: 10,
  },
  stopContentRowMatched: {
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  stopContentRowLast: {
    marginBottom: 2,
  },
  stopNameText: {
    fontFamily,
    fontSize: 13,
    color: colors.slate600,
    flex: 1,
    marginRight: 8,
  },
  stopNameTextPrimary: {
    fontWeight: "700",
    color: colors.onSurface,
  },
  stopRoleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stopRolePillMatch: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: colors.semantic.amber.darkText,
    backgroundColor: colors.semantic.amber.soft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    letterSpacing: 0.4,
  },
  stopRolePillStart: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    backgroundColor: colors.semantic.emerald.soft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    letterSpacing: 0.4,
  },
  stopRolePillEnd: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: colors.navyDeep,
    backgroundColor: colors.slate100,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    letterSpacing: 0.4,
  },
  directRouteNotice: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    fontStyle: "italic",
    marginBottom: 4,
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
  driverBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    padding: 10,
    marginTop: 12,
    gap: 10,
  },
  driverInfoCol: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
  },
  driverAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.coolTint,
    alignItems: "center",
    justifyContent: "center",
  },
  driverTextCol: {
    flex: 1,
  },
  driverName: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.onSurface,
  },
  driverPhone: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 1,
  },
  driverActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  driverActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.semantic.emerald.soft,
    paddingHorizontal: 10,
    minHeight: 38,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  driverCallText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
  },
  driverActionBtnSecondary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 10,
    minHeight: 38,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  driverCopyText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate700,
  },
});
