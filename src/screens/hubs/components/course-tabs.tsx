import React from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

export type HubTab = "ACTIVE" | "ARCHIVED";

interface CourseTabsProps {
  activeTab: HubTab;
  activeCount: number;
  archivedCount: number;
  onSelectTab: (tab: HubTab) => void;
}

export const CourseTabs = React.memo(function CourseTabs({
  activeTab,
  activeCount,
  archivedCount,
  onSelectTab,
}: CourseTabsProps) {
  const tabs: { key: HubTab; label: string; count: number }[] = [
    { key: "ACTIVE", label: "Active Classes", count: activeCount },
    { key: "ARCHIVED", label: "Archived", count: archivedCount },
  ];

  return (
    <View style={styles.wrapper}>
      <View style={styles.container} accessibilityRole="tablist">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [
                styles.tabButton,
                isActive && styles.tabButtonActive,
                pressed && Platform.OS === "ios" && { opacity: 0.8 },
              ]}
              android_ripple={{ color: colors.navyAlpha08, borderless: false }}
              onPress={() => onSelectTab(tab.key)}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${tab.label} tab, ${tab.count} classes`}
            >
              <Text
                style={[styles.tabText, isActive && styles.tabTextActive]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {tab.label}
              </Text>
              <View style={[styles.badge, isActive && styles.badgeActive]}>
                <Text
                  style={[styles.badgeText, isActive && styles.badgeTextActive]}
                  maxFontSizeMultiplier={1.2}
                >
                  {tab.count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
    marginBottom: 14,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  container: {
    flexDirection: "row",
    backgroundColor: colors.softNeutralSurface,
    borderRadius: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 8,
    overflow: "hidden",
  },
  tabButtonActive: {
    backgroundColor: colors.white,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  tabText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.slate600,
    includeFontPadding: false,
  },
  tabTextActive: {
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
  },
  badge: {
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    borderRadius: BENTO_COLORS.pillRadius,
    backgroundColor: colors.navyAlpha08,
    minWidth: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
  },
  badgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  badgeTextActive: {
    color: colors.white,
  },
});
