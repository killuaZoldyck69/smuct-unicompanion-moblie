import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { BUS_UI_THEME, fontFamily } from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type {
  BusDirectionFilter,
  BusScheduleCounts,
} from "@/features/bus/types";

interface BusFilterPillsProps {
  directionFilter: BusDirectionFilter;
  onSelectDirection: (filter: BusDirectionFilter) => void;
  counts: BusScheduleCounts;
}

const PILL_HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 } as const;

export const BusFilterPills = React.memo(function BusFilterPills({
  directionFilter,
  onSelectDirection,
  counts,
}: BusFilterPillsProps) {
  const filters: { key: DirectionFilter; label: string; count: number }[] = [
    { key: "ALL", label: "All Routes", count: counts.total },
    { key: "TO_CAMPUS", label: "To Campus", count: counts.toCampus },
    { key: "FROM_CAMPUS", label: "From Campus", count: counts.fromCampus },
  ];

  return (
    <View style={styles.container} accessibilityRole="tablist">
      {filters.map((f) => {
        const isActive = directionFilter === f.key;
        return (
          <BusPressable
            key={f.key}
            containerStyle={[styles.pillClip, isActive && styles.pillClipActive]}
            style={styles.pill}
            onPress={() => onSelectDirection(f.key)}
            hitSlop={PILL_HIT_SLOP}
            rippleColor={isActive ? colors.whiteAlpha20 : colors.navyAlpha08}
            accessible={true}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${f.label}, ${f.count} routes available`}
          >
            <Text
              style={[styles.pillText, isActive && styles.pillTextActive]}
              maxFontSizeMultiplier={1.25}
            >
              {f.label} ({f.count})
            </Text>
          </BusPressable>
        );
      })}
    </View>
  );
});

type DirectionFilter = BusDirectionFilter;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  pillClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  pillClipActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  pillText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  pillTextActive: {
    color: colors.white,
  },
});
