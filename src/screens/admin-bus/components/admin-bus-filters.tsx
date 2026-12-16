import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import type {
  AdminBusFleetStats,
  AdminBusStatusFilter,
} from "@/features/bus/bus-admin-logic";
import { fontFamily } from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { BusDirectionFilter } from "@/features/bus/types";

interface AdminBusFiltersProps {
  statusFilter: AdminBusStatusFilter;
  onSelectStatus: (filter: AdminBusStatusFilter) => void;
  directionFilter: BusDirectionFilter;
  onSelectDirection: (filter: BusDirectionFilter) => void;
  stats: AdminBusFleetStats;
}

const TAB_HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 } as const;

export const AdminBusFilters = React.memo(function AdminBusFilters({
  statusFilter,
  onSelectStatus,
  directionFilter,
  onSelectDirection,
  stats,
}: AdminBusFiltersProps) {
  const statusTabs = [
    {
      key: "ALL" as const,
      label: "All",
      count: stats.total,
    },
    {
      key: "ACTIVE" as const,
      label: "Active",
      count: stats.active,
    },
    {
      key: "PAUSED" as const,
      label: "Paused",
      count: stats.paused,
    },
  ];

  const directionTabs = [
    {
      key: "ALL" as const,
      label: "All",
      a11yLabel: "All Directions",
      count: stats.total,
      flexStyle: styles.tabDirAll,
    },
    {
      key: "TO_CAMPUS" as const,
      label: "To Campus",
      a11yLabel: "To Campus",
      count: stats.toCampus,
      flexStyle: styles.tabDirToCampus,
    },
    {
      key: "FROM_CAMPUS" as const,
      label: "From Campus",
      a11yLabel: "From Campus",
      count: stats.fromCampus,
      flexStyle: styles.tabDirFromCampus,
    },
  ];

  return (
    <View style={styles.filterGroup}>
      <View style={styles.segmentedBar} accessibilityRole="tablist">
        {statusTabs.map((tab) => {
          const isActive = statusFilter === tab.key;
          return (
            <BusPressable
              key={tab.key}
              containerStyle={[
                styles.tabClip,
                styles.tabStatusEqual,
                isActive && styles.tabClipActive,
              ]}
              style={styles.tab}
              onPress={() => onSelectStatus(tab.key)}
              hitSlop={TAB_HIT_SLOP}
              rippleColor={isActive ? colors.whiteAlpha20 : colors.navyAlpha08}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${tab.label} routes, ${tab.count} routes`}
            >
              <Text
                style={[styles.tabText, isActive && styles.tabTextActive]}
                numberOfLines={1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={1.15}
              >
                {tab.label} ({tab.count})
              </Text>
            </BusPressable>
          );
        })}
      </View>

      <View style={styles.segmentedBar} accessibilityRole="tablist">
        {directionTabs.map((tab) => {
          const isActive = directionFilter === tab.key;
          return (
            <BusPressable
              key={tab.key}
              containerStyle={[
                styles.tabClip,
                tab.flexStyle,
                isActive && styles.tabClipActive,
              ]}
              style={styles.tab}
              onPress={() => onSelectDirection(tab.key)}
              hitSlop={TAB_HIT_SLOP}
              rippleColor={isActive ? colors.whiteAlpha20 : colors.navyAlpha08}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${tab.a11yLabel}, ${tab.count} routes`}
            >
              <Text
                style={[styles.tabText, isActive && styles.tabTextActive]}
                numberOfLines={1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={1.15}
              >
                {tab.label} ({tab.count})
              </Text>
            </BusPressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  filterGroup: {
    gap: 8,
    marginBottom: 14,
  },
  segmentedBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: 4,
  },
  tabClip: {
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  tabClipActive: {
    backgroundColor: colors.navyDeep,
  },
  tabStatusEqual: {
    flex: 1,
  },
  tabDirAll: {
    flex: 0.78,
  },
  tabDirToCampus: {
    flex: 1.08,
  },
  tabDirFromCampus: {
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
