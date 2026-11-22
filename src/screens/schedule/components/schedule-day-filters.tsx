import React, { useEffect, useMemo, useRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";
import { getCurrentWeekDays } from "../utils";

interface ScheduleDayFiltersProps {
  selectedDay: string;
  onSelectDay: (day: string) => void;
  daysWithClasses: Set<string>;
  todayWeekday: string;
  classesCountByDay?: Map<string, number>;
  now?: Date;
  isLoading?: boolean;
}

const CARD_WIDTH = 56;
const CARD_GAP = 8;
const CARD_STEP = CARD_WIDTH + CARD_GAP;
const EMPTY_CLASSES_COUNT = new Map<string, number>();

export const ScheduleDayFilters = React.memo(function ScheduleDayFilters({
  selectedDay,
  onSelectDay,
  daysWithClasses,
  todayWeekday,
  classesCountByDay = EMPTY_CLASSES_COUNT,
  now,
  isLoading = false,
}: ScheduleDayFiltersProps) {
  const scrollRef = useRef<ScrollView>(null);

  const weekDays = useMemo(
    () => getCurrentWeekDays(classesCountByDay, now),
    [classesCountByDay, now],
  );

  useEffect(() => {
    if (selectedDay === "ALL") {
      scrollRef.current?.scrollTo({ x: 0, animated: true });
      return;
    }
    const idx = weekDays.findIndex((d) => d.dayName === selectedDay);
    if (idx >= 0) {
      const targetX = Math.max(0, (idx + 1) * CARD_STEP - 60);
      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({ x: targetX, animated: true });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedDay, weekDays]);

  return (
    <View style={styles.wrapper} accessibilityRole="tablist">
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
      >
        <Pressable
          onPress={() => onSelectDay("ALL")}
          android_ripple={{ color: colors.slate200 }}
          style={({ pressed }) => [
            styles.dateCard,
            selectedDay === "ALL" && styles.dateCardActive,
            pressed && styles.dateCardPressed,
          ]}
          accessible={true}
          accessibilityRole="tab"
          accessibilityState={{ selected: selectedDay === "ALL" }}
          accessibilityLabel="Show entire week schedule"
        >
          <Feather
            name="grid"
            size={14}
            color={
              selectedDay === "ALL" ? colors.white : BENTO_COLORS.subtleText
            }
            style={styles.allIcon}
          />
          <Text
            style={[
              styles.allText,
              selectedDay === "ALL" && styles.textWhite,
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.15}
          >
            ALL
          </Text>
          <View style={styles.dotPlaceholder} />
        </Pressable>

        {weekDays.map((item) => {
          const isSelected = selectedDay === item.dayName;
          const hasClasses = daysWithClasses.has(item.dayName);
          const isToday = item.dayName === todayWeekday;
          const isEmpty = !hasClasses && !isSelected && !isLoading;

          return (
            <Pressable
              key={item.dayName}
              onPress={() => onSelectDay(item.dayName)}
              android_ripple={{ color: colors.slate200 }}
              style={({ pressed }) => [
                styles.dateCard,
                isToday && styles.dateCardToday,
                isSelected && styles.dateCardActive,
                isEmpty && styles.dateCardEmpty,
                pressed && styles.dateCardPressed,
              ]}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${item.dayName}, ${item.dateFormatted}. ${
                isLoading
                  ? "loading schedule"
                  : hasClasses
                    ? `${item.classCount} classes`
                    : "no classes"
              }${isToday ? ", today" : ""}${isSelected ? ", selected" : ""}`}
            >
              {isToday ? (
                <View
                  style={[
                    styles.todayBadge,
                    isSelected && styles.todayBadgeActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.todayBadgeText,
                      isSelected && styles.todayBadgeTextActive,
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                  >
                    TODAY
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.dayAbbrev,
                    isSelected && styles.textWhiteMuted,
                    isEmpty && styles.textMuted,
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.abbrev}
                </Text>
              )}

              <Text
                style={[
                  styles.dateNumber,
                  isSelected && styles.textWhite,
                  isEmpty && styles.textMuted,
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {item.dateNumber}
              </Text>

              {hasClasses ? (
                <View
                  style={[
                    styles.classDot,
                    isSelected && styles.classDotActive,
                  ]}
                />
              ) : (
                <View style={styles.dotPlaceholder} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 8,
    marginHorizontal: -20,
    overflow: "visible",
  },
  scrollView: {
    overflow: "visible",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 10,
    gap: CARD_GAP,
    alignItems: "center",
  },
  dateCard: {
    width: CARD_WIDTH,
    minHeight: 72,
    borderRadius: 16,
    backgroundColor: BENTO_COLORS.white,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: BENTO_COLORS.subtleBorder,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  dateCardToday: {
    borderColor: colors.semantic.emerald.accent,
    borderWidth: 1.5,
  },
  dateCardActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
    ...Platform.select({
      ios: {
        shadowColor: BENTO_COLORS.deepNavy,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  dateCardEmpty: {
    backgroundColor: colors.slate50,
    borderColor: colors.slate200,
    ...Platform.select({
      ios: {
        shadowOpacity: 0,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  dateCardPressed: {
    transform: [{ scale: 0.96 }],
  },
  allIcon: {
    marginTop: 2,
  },
  allText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "800",
    color: BENTO_COLORS.neutralText,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  dayAbbrev: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: BENTO_COLORS.subtleText,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  todayBadge: {
    backgroundColor: colors.semantic.emerald.tint,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  todayBadgeActive: {
    backgroundColor: colors.whiteAlpha20,
  },
  todayBadgeText: {
    fontFamily,
    fontSize: 8.5,
    lineHeight: 11,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  todayBadgeTextActive: {
    color: colors.semantic.emerald.light,
  },
  dateNumber: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    lineHeight: 20,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  classDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.semantic.sky.accent,
  },
  classDotActive: {
    backgroundColor: colors.semantic.sky.light,
  },
  dotPlaceholder: {
    width: 5,
    height: 5,
  },
  textWhite: {
    color: colors.white,
  },
  textWhiteMuted: {
    color: colors.slate300,
  },
  textMuted: {
    color: colors.slate600,
  },
});
