import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { colors } from "@/theme/colors";
import {
  BENTO_COLORS,
  BusScheduleCounts,
  DirectionFilter,
  fontFamily,
} from "../constants";

interface BusFilterPillsProps {
  directionFilter: DirectionFilter;
  onSelectDirection: (filter: DirectionFilter) => void;
  counts: BusScheduleCounts;
}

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
          <TouchableOpacity
            key={f.key}
            style={[styles.pill, isActive && styles.pillActive]}
            onPress={() => onSelectDirection(f.key)}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${f.label}, ${f.count} routes available`}
          >
            <Text
              style={[styles.pillText, isActive && styles.pillTextActive]}
              maxFontSizeMultiplier={1.35}
            >
              {f.label} ({f.count})
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  pill: {
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: "center",
    borderRadius: BENTO_COLORS.pillRadius,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...BENTO_COLORS.shadow,
  },
  pillActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  pillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate600,
  },
  pillTextActive: {
    color: colors.white,
  },
});
