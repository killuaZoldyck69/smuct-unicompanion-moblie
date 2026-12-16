import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/features/bus/bus-theme";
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

const TAB_HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 } as const;

export const BusFilterPills = React.memo(function BusFilterPills({
  directionFilter,
  onSelectDirection,
  counts,
}: BusFilterPillsProps) {
  const filters = [
    {
      key: "ALL" as const,
      label: "All",
      a11yLabel: "All Routes",
      count: counts.total,
      flexStyle: styles.tabAll,
    },
    {
      key: "TO_CAMPUS" as const,
      label: "To Campus",
      a11yLabel: "To Campus",
      count: counts.toCampus,
      flexStyle: styles.tabToCampus,
    },
    {
      key: "FROM_CAMPUS" as const,
      label: "From Campus",
      a11yLabel: "From Campus",
      count: counts.fromCampus,
      flexStyle: styles.tabFromCampus,
    },
  ];

  return (
    <View style={styles.container} accessibilityRole="tablist">
      {filters.map((f) => {
        const isActive = directionFilter === f.key;
        return (
          <BusPressable
            key={f.key}
            containerStyle={[
              styles.tabClip,
              f.flexStyle,
              isActive && styles.tabClipActive,
            ]}
            style={styles.tab}
            onPress={() => onSelectDirection(f.key)}
            hitSlop={TAB_HIT_SLOP}
            rippleColor={isActive ? colors.whiteAlpha20 : colors.navyAlpha08}
            accessible={true}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${f.a11yLabel}, ${f.count} routes available`}
          >
            <Text
              style={[styles.tabText, isActive && styles.tabTextActive]}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.15}
            >
              {f.label} ({f.count})
            </Text>
          </BusPressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: 14,
    gap: 4,
  },
  tabClip: {
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  tabClipActive: {
    backgroundColor: colors.navyDeep,
  },
  tabAll: {
    flex: 0.78,
  },
  tabToCampus: {
    flex: 1.08,
  },
  tabFromCampus: {
    flex: 1.14,
  },
  tab: {
    minHeight: 40,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: {
    fontFamily,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
    textAlign: "center",
  },
  tabTextActive: {
    color: colors.white,
  },
});
