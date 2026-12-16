import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/features/bus/bus-theme";

interface BusStopTimelineProps {
  routeId: string;
  stops: readonly string[];
}

export const BusStopTimeline = React.memo(function BusStopTimeline({
  routeId,
  stops,
}: BusStopTimelineProps) {
  if (stops.length === 0) {
    return (
      <Text style={styles.directRouteNotice}>
        Direct express route — no intermediate stops listed.
      </Text>
    );
  }

  return (
    <View style={styles.timelineContainer}>
      {stops.map((stop, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === stops.length - 1;

        return (
          <View key={`${routeId}-stop-${idx}`} style={styles.timelineRow}>
            <View
              style={styles.timelineGraphicCol}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
            >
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
                isLast && styles.stopContentRowLast,
              ]}
            >
              <Text
                style={[
                  styles.stopNameText,
                  (isFirst || isLast) && styles.stopNameTextPrimary,
                ]}
              >
                {stop}
              </Text>

              <View style={styles.stopRoleRow}>
                {isFirst ? (
                  <Text
                    style={[styles.rolePill, styles.rolePillStart]}
                    maxFontSizeMultiplier={1.2}
                  >
                    START
                  </Text>
                ) : null}
                {isLast && stops.length > 1 ? (
                  <Text
                    style={[styles.rolePill, styles.rolePillEnd]}
                    maxFontSizeMultiplier={1.2}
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
  );
});

const styles = StyleSheet.create({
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
  rolePill: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    includeFontPadding: false,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    letterSpacing: 0.4,
  },
  rolePillStart: {
    color: colors.semantic.emerald.darker,
    backgroundColor: colors.semantic.emerald.soft,
  },
  rolePillEnd: {
    color: colors.navyDeep,
    backgroundColor: colors.slate100,
  },
  directRouteNotice: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    fontStyle: "italic",
    marginBottom: 4,
  },
});
