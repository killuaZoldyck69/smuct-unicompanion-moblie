import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type {
  BusScheduleCounts,
  NextBusDepartureInfo,
} from "@/features/bus/types";

interface BusHeroCardProps {
  counts: BusScheduleCounts;
  nextDeparture: NextBusDepartureInfo | null;
  operatingDaysLabel: string;
  onOpenTransportNotices: () => void;
  onManageFleet?: () => void;
}

const NOTICES_HIT_SLOP = { top: 8, bottom: 8, left: 6, right: 6 } as const;

export const BusHeroCard = React.memo(function BusHeroCard({
  counts,
  nextDeparture,
  operatingDaysLabel,
  onOpenTransportNotices,
  onManageFleet,
}: BusHeroCardProps) {
  const isTodayNext = nextDeparture?.isToday ?? false;
  const countdownBadgeText = nextDeparture
    ? isTodayNext
      ? nextDeparture.label
      : nextDeparture.dayLabel
    : "";

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        {nextDeparture ? (
          <View
            style={[
              styles.statusPill,
              isTodayNext ? styles.statusPillToday : styles.statusPillScheduled,
            ]}
          >
            <View
              style={[
                styles.pulseDot,
                isTodayNext ? styles.pulseDotToday : styles.pulseDotScheduled,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                isTodayNext
                  ? styles.statusTextToday
                  : styles.statusTextScheduled,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              {isTodayNext ? "NEXT DEPARTURE" : "NEXT SCHEDULED"}
            </Text>
          </View>
        ) : (
          <View style={styles.tagPill}>
            <Text
              style={styles.tagText}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              CAMPUS TRANSPORT
            </Text>
          </View>
        )}

        <View style={styles.topActionsRow}>
          {onManageFleet ? (
            <BusPressable
              containerStyle={styles.manageChipClip}
              style={styles.manageChip}
              onPress={onManageFleet}
              hitSlop={NOTICES_HIT_SLOP}
              rippleColor={colors.whiteAlpha20}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Manage bus routes"
            >
              <Feather name="edit-2" size={13} color={colors.whiteAlpha92} />
            </BusPressable>
          ) : null}

          <BusPressable
            containerStyle={styles.noticesChipClip}
            style={styles.noticesChip}
            onPress={onOpenTransportNotices}
            hitSlop={NOTICES_HIT_SLOP}
            rippleColor={colors.whiteAlpha20}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="View transport notices"
          >
            <Feather name="bell" size={12} color={colors.whiteAlpha92} />
            <Text style={styles.noticesText} maxFontSizeMultiplier={1.2}>
              Notices
            </Text>
            <Feather name="chevron-right" size={13} color={colors.slate300} />
          </BusPressable>
        </View>
      </View>

      {nextDeparture ? (
        <View style={styles.calloutRow}>
          <View style={styles.calloutLeft}>
            <Text
              style={styles.nextRouteTitle}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {nextDeparture.route.route}
            </Text>
            <View style={styles.nextMetaRow}>
              <Feather
                name="clock"
                size={11}
                color={colors.slate300}
                style={styles.metaIcon}
              />
              <Text style={styles.nextMetaText}>
                {nextDeparture.route.departureTime}
              </Text>
              <Text style={styles.nextMetaDot}>•</Text>
              <Text style={styles.nextMetaText} numberOfLines={1}>
                {nextDeparture.route.busNumber}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.countdownPill,
              isTodayNext
                ? styles.countdownPillToday
                : styles.countdownPillScheduled,
            ]}
          >
            <Text
              style={[
                styles.countdownText,
                isTodayNext
                  ? styles.countdownTextToday
                  : styles.countdownTextScheduled,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              {countdownBadgeText}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyCallout}>
          <Text style={styles.emptyTitle} numberOfLines={1}>
            University Bus Network
          </Text>
          <Text style={styles.emptySubtitle} numberOfLines={1}>
            Live Dhaka timings & campus shuttle stops
          </Text>
        </View>
      )}

      <View style={styles.metricsStrip}>
        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`${counts.total} active routes`}
        >
          <Text style={styles.metricText} maxFontSizeMultiplier={1.2}>
            <Text style={styles.metricValue}>{counts.total}</Text>{" "}
            <Text style={styles.metricLabel}>
              {counts.total === 1 ? "Route" : "Routes"}
            </Text>
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`${counts.totalStops} unique stops`}
        >
          <Text style={styles.metricText} maxFontSizeMultiplier={1.2}>
            <Text style={styles.metricValue}>{counts.totalStops}</Text>{" "}
            <Text style={styles.metricLabel}>
              {counts.totalStops === 1 ? "Stop" : "Stops"}
            </Text>
          </Text>
        </View>

        <View style={styles.metricDivider} />

        <View
          style={styles.metricCell}
          accessible={true}
          accessibilityLabel={`Service days ${operatingDaysLabel}`}
        >
          <Text
            style={styles.metricDays}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.2}
          >
            {operatingDaysLabel}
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
  tagPill: {
    flexShrink: 1,
    backgroundColor: colors.whiteAlpha15,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
  },
  tagText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.7,
    includeFontPadding: false,
  },
  statusPill: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
    gap: 5,
  },
  statusPillToday: {
    backgroundColor: colors.semantic.emerald.alpha15,
  },
  statusPillScheduled: {
    backgroundColor: colors.semantic.blue.alpha20,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pulseDotToday: {
    backgroundColor: colors.semantic.emerald.light,
  },
  pulseDotScheduled: {
    backgroundColor: colors.semantic.sky.light,
  },
  statusText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  statusTextToday: {
    color: colors.semantic.emerald.light,
  },
  statusTextScheduled: {
    color: colors.semantic.sky.light,
  },
  topActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  manageChipClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.whiteAlpha12,
    borderWidth: 1,
    borderColor: colors.whiteAlpha18,
  },
  manageChip: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  noticesChipClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.whiteAlpha12,
    borderWidth: 1,
    borderColor: colors.whiteAlpha18,
  },
  noticesChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 32,
  },
  noticesText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.whiteAlpha92,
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
  nextRouteTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.2,
    lineHeight: 22,
    marginBottom: 3,
  },
  nextMetaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaIcon: {
    marginRight: 5,
  },
  nextMetaText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: colors.slate300,
    fontVariant: ["tabular-nums"],
  },
  nextMetaDot: {
    fontFamily,
    fontSize: 12,
    color: colors.slate400,
    marginHorizontal: 6,
  },
  countdownPill: {
    flexShrink: 0,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  countdownPillToday: {
    backgroundColor: colors.semantic.emerald.alpha15,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.light,
  },
  countdownPillScheduled: {
    backgroundColor: colors.whiteAlpha12,
    borderWidth: 1,
    borderColor: colors.whiteAlpha20,
  },
  countdownText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  countdownTextToday: {
    color: colors.semantic.emerald.light,
  },
  countdownTextScheduled: {
    color: colors.white,
  },
  emptyCallout: {
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    color: colors.slate300,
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
  metricLabel: {
    fontWeight: "600",
    color: colors.slate300,
  },
  metricDays: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.whiteAlpha92,
    includeFontPadding: false,
    textAlign: "center",
  },
  metricDivider: {
    width: 1,
    height: 14,
    backgroundColor: colors.whiteAlpha15,
  },
});
