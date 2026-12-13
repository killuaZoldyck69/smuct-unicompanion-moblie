import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type {
  BusScheduleCounts,
  NextBusDepartureInfo,
} from "@/features/bus/types";
import { BENTO_COLORS, fontFamily, titleFontFamily } from "../constants";

interface BusHeroCardProps {
  counts: BusScheduleCounts;
  nextDeparture: NextBusDepartureInfo | null;
  operatingDaysLabel: string;
  onOpenTransportNotices: () => void;
}

export const BusHeroCard = React.memo(function BusHeroCard({
  counts,
  nextDeparture,
  operatingDaysLabel,
  onOpenTransportNotices,
}: BusHeroCardProps) {
  const isTodayNext = nextDeparture?.isToday ?? false;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.tagPill}>
          <Text style={styles.tagText} maxFontSizeMultiplier={1.35}>
            CAMPUS TRANSPORT
          </Text>
        </View>

        {nextDeparture ? (
          <View
            style={[
              styles.nextBadgePill,
              isTodayNext ? styles.nextBadgeToday : styles.nextBadgeScheduled,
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
                styles.nextBadgeText,
                isTodayNext
                  ? styles.nextBadgeTextToday
                  : styles.nextBadgeTextScheduled,
              ]}
              maxFontSizeMultiplier={1.35}
            >
              {isTodayNext ? "NEXT DEPARTURE" : "NEXT SCHEDULED"}
            </Text>
          </View>
        ) : null}
      </View>

      {nextDeparture ? (
        <View style={styles.nextCalloutBox}>
          <View style={styles.nextCalloutLeft}>
            <Text style={styles.nextRouteTitle} numberOfLines={2}>
              {nextDeparture.route.route}
            </Text>
            <View style={styles.nextMetaRow}>
              <Feather
                name="clock"
                size={12}
                color={colors.slate300}
                style={styles.metaIcon}
              />
              <Text style={styles.nextMetaText}>
                {nextDeparture.route.departureTime}
              </Text>
              <Text style={styles.nextMetaDot}>•</Text>
              <Text style={styles.nextMetaText}>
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
              maxFontSizeMultiplier={1.35}
            >
              {nextDeparture.label}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyCalloutBox}>
          <Text style={styles.title}>University Bus Network</Text>
          <Text style={styles.subtitle}>
            Check routes, live Dhaka departure timings, and campus shuttle stops below.
          </Text>
        </View>
      )}

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue} maxFontSizeMultiplier={1.35}>
            {counts.total}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Active Routes
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue} maxFontSizeMultiplier={1.35}>
            {counts.totalStops}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Unique Stops
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text
            style={styles.statValueCompact}
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
          >
            {operatingDaysLabel}
          </Text>
          <Text style={styles.statLabel} maxFontSizeMultiplier={1.35}>
            Service Days
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.noticesButton}
        onPress={onOpenTransportNotices}
        activeOpacity={0.8}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="View transport notices"
      >
        <View style={styles.noticesLeft}>
          <Feather name="bell" size={14} color={colors.whiteAlpha92} />
          <Text style={styles.noticesText} maxFontSizeMultiplier={1.35}>
            Transport Notices
          </Text>
        </View>
        <Feather name="chevron-right" size={15} color={colors.slate300} />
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
    ...BENTO_COLORS.heroShadow,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    gap: 8,
  },
  tagPill: {
    backgroundColor: colors.whiteAlpha15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  tagText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.8,
  },
  nextBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BENTO_COLORS.pillRadius,
    gap: 5,
  },
  nextBadgeToday: {
    backgroundColor: colors.semantic.emerald.alpha15,
  },
  nextBadgeScheduled: {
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
  nextBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  nextBadgeTextToday: {
    color: colors.semantic.emerald.light,
  },
  nextBadgeTextScheduled: {
    color: colors.semantic.sky.light,
  },
  nextCalloutBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  nextCalloutLeft: {
    flex: 1,
  },
  nextRouteTitle: {
    fontFamily: titleFontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.3,
    lineHeight: 26,
    marginBottom: 5,
  },
  nextMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  metaIcon: {
    marginRight: 5,
  },
  nextMetaText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate300,
  },
  nextMetaDot: {
    fontFamily,
    fontSize: 12,
    color: colors.slate400,
    marginHorizontal: 6,
  },
  countdownPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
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
    fontSize: 12,
    fontWeight: "800",
  },
  countdownTextToday: {
    color: colors.semantic.emerald.light,
  },
  countdownTextScheduled: {
    color: colors.white,
  },
  emptyCalloutBox: {
    marginBottom: 16,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 22,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate300,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.whiteAlpha10,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 4,
  },
  statValue: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.white,
  },
  statValueCompact: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.white,
    lineHeight: 22,
  },
  statLabel: {
    fontFamily,
    fontSize: 10,
    color: colors.slate300,
    marginTop: 2,
    fontWeight: "600",
    textAlign: "center",
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.whiteAlpha15,
  },
  noticesButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.whiteAlpha12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 42,
  },
  noticesLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  noticesText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.whiteAlpha92,
  },
});
