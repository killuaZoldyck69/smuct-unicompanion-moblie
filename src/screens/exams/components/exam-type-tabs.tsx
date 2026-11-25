import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";
import { ExamTabType } from "../types";
import { ExamTheme, fontFamily } from "../theme";

interface TabsProps {
  selectedTab: ExamTabType;
  onSelectTab: (tab: ExamTabType) => void;
  midtermCount: number;
  finalCount: number;
  theme: ExamTheme;
}

export const ExamTypeTabs = React.memo(function ExamTypeTabs({
  selectedTab,
  onSelectTab,
  midtermCount,
  finalCount,
  theme,
}: TabsProps) {
  const tabs: Array<{ key: ExamTabType; count: number }> = [
    { key: "Midterms", count: midtermCount },
    { key: "Finals", count: finalCount },
  ];

  return (
    <View
      style={[styles.container, { backgroundColor: theme.tabBarBg }]}
      accessibilityRole="tablist"
    >
      {tabs.map(({ key, count }) => {
        const isSelected = selectedTab === key;
        return (
          <Pressable
            key={key}
            style={({ pressed }) => [
              styles.tab,
              isSelected && [
                styles.tabActive,
                { backgroundColor: theme.tabActiveBg },
              ],
              pressed && !isSelected && { opacity: 0.78 },
            ]}
            android_ripple={{
              color: isSelected ? colors.whiteAlpha18 : colors.navyAlpha08,
              borderless: false,
            }}
            onPress={() => onSelectTab(key)}
            accessible
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${key} tab, ${count} ${count === 1 ? "exam" : "exams"}`}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
              style={[
                styles.tabText,
                {
                  color: isSelected ? theme.tabActiveText : theme.tabInactiveText,
                },
              ]}
            >
              {key}
              {count > 0 ? ` (${count})` : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  tabActive: {
    elevation: 1,
  },
  tabText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "700",
    letterSpacing: -0.2,
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
});
