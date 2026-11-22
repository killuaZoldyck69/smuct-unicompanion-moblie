import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Platform } from "react-native";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

export interface CalendarFilterItem {
  key: string;
  label: string;
  count: number;
}

interface CalendarFilterPillsProps {
  filters: CalendarFilterItem[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export const CalendarFilterPills = React.memo(function CalendarFilterPills({
  filters,
  selectedCategory,
  onSelectCategory,
}: CalendarFilterPillsProps) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        {filters.map((cat) => {
          const isSelected = selectedCategory === cat.key;
          if (cat.key !== "ALL" && cat.count === 0) return null;

          return (
            <Pressable
              key={cat.key}
              style={({ pressed }) => [
                styles.pill,
                isSelected && styles.pillActive,
                pressed && styles.pillPressed,
              ]}
              android_ripple={{
                color: isSelected ? "rgba(255, 255, 255, 0.18)" : "rgba(15, 23, 42, 0.08)",
              }}
              hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
              onPress={() => onSelectCategory(cat.key)}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${cat.label}, ${cat.count} events`}
            >
              <Text
                style={[
                  styles.pillLabel,
                  isSelected && styles.pillLabelActive,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {cat.label}
              </Text>
              <View
                style={[
                  styles.pillCount,
                  isSelected && styles.pillCountActive,
                ]}
              >
                <Text
                  style={[
                    styles.pillCountText,
                    isSelected && styles.pillCountTextActive,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {cat.count}
                </Text>
              </View>
            </Pressable>
          );
        })}
        {/* Trailing Spacer to fix Android horizontal scroll padding clipping */}
        <View style={styles.scrollEndSpacer} />
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 6,
    overflow: "visible",
  },
  scrollView: {
    overflow: "visible",
  },
  content: {
    paddingLeft: 20,
    paddingRight: 20,
    paddingTop: 3,
    paddingBottom: 8,
    gap: 8,
  },
  scrollEndSpacer: {
    width: 12,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    backgroundColor: BENTO_COLORS.white,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 9,
    borderRadius: BENTO_COLORS.pillRadius,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: colors.navyInk,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  pillPressed: {
    opacity: 0.88,
  },
  pillActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
    ...Platform.select({
      ios: {
        shadowColor: BENTO_COLORS.deepNavy,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.22,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  pillLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BENTO_COLORS.neutralText,
    includeFontPadding: false,
  },
  pillLabelActive: {
    color: colors.white,
  },
  pillCount: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  pillCountActive: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  pillCountText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  pillCountTextActive: {
    color: colors.white,
  },
});
