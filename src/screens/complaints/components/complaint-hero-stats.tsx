import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintStats } from "@/services/complaint-service";
import { COMPLAINT_THEME } from "../constants";

export type ComplaintFilter =
  | "ALL"
  | "PENDING"
  | "ACCEPTED"
  | "RESOLVED"
  | "REJECTED";

interface ComplaintHeroStatsProps {
  stats: ComplaintStats;
  activeFilter: ComplaintFilter;
  onSelectFilter: (filter: ComplaintFilter) => void;
  horizontalScroll?: boolean;
}

interface StatTabConfig {
  key: ComplaintFilter;
  label: string;
  countKey: keyof ComplaintStats;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bgColor: string;
  borderColor: string;
}

const STAT_TABS: StatTabConfig[] = [
  {
    key: "ALL",
    label: "All",
    countKey: "all",
    icon: "layers",
    color: COMPLAINT_THEME.statusAll.color,
    bgColor: COMPLAINT_THEME.statusAll.bg,
    borderColor: COMPLAINT_THEME.statusAll.border,
  },
  {
    key: "PENDING",
    label: "Pending",
    countKey: "pending",
    icon: "clock",
    color: COMPLAINT_THEME.statusPending.color,
    bgColor: COMPLAINT_THEME.statusPending.surface,
    borderColor: COMPLAINT_THEME.statusPending.border,
  },
  {
    key: "ACCEPTED",
    label: "Accepted",
    countKey: "accepted",
    icon: "check",
    color: COMPLAINT_THEME.statusAccepted.color,
    bgColor: COMPLAINT_THEME.statusAccepted.surface,
    borderColor: COMPLAINT_THEME.statusAccepted.border,
  },
  {
    key: "RESOLVED",
    label: "Resolved",
    countKey: "resolved",
    icon: "check-circle",
    color: COMPLAINT_THEME.statusResolved.color,
    bgColor: COMPLAINT_THEME.statusResolved.surface,
    borderColor: COMPLAINT_THEME.statusResolved.border,
  },
  {
    key: "REJECTED",
    label: "Rejected",
    countKey: "rejected",
    icon: "x-circle",
    color: COMPLAINT_THEME.statusRejected.color,
    bgColor: COMPLAINT_THEME.statusRejected.surface,
    borderColor: COMPLAINT_THEME.statusRejected.border,
  },
];

export const ComplaintHeroStats = React.memo(function ComplaintHeroStats({
  stats,
  activeFilter,
  onSelectFilter,
  horizontalScroll = true,
}: ComplaintHeroStatsProps) {
  const content = (
    <View style={styles.tabsRow} accessibilityRole="tablist">
      {STAT_TABS.map((tab) => {
        const isActive = activeFilter === tab.key;
        const count = stats[tab.countKey] || 0;

        return (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabCard,
              isActive && {
                backgroundColor: tab.bgColor,
                borderColor: tab.color,
                borderWidth: 1.5,
                ...COMPLAINT_THEME.shadow,
              },
            ]}
            onPress={() => onSelectFilter(tab.key)}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${tab.label} complaints: ${count}`}
          >
            <View style={styles.tabTopRow}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: isActive
                      ? COMPLAINT_THEME.white
                      : tab.bgColor,
                  },
                ]}
              >
                <Feather name={tab.icon} size={14} color={tab.color} />
              </View>
              <Text
                style={[
                  styles.countText,
                  { color: isActive ? tab.color : COMPLAINT_THEME.textPrimary },
                ]}
              >
                {count}
              </Text>
            </View>

            <Text
              style={[
                styles.labelText,
                isActive && { color: tab.color, fontWeight: "800" },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>

            {isActive && (
              <View
                style={[styles.activeIndicator, { backgroundColor: tab.color }]}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.container}>
      {horizontalScroll ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 8,
  },
  tabCard: {
    minWidth: 84,
    flex: 1,
    backgroundColor: COMPLAINT_THEME.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
    position: "relative",
    overflow: "hidden",
  },
  tabTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    gap: 6,
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  labelText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: COMPLAINT_THEME.textMuted,
  },
  activeIndicator: {
    position: "absolute",
    bottom: 0,
    left: 8,
    right: 8,
    height: 3,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
});
