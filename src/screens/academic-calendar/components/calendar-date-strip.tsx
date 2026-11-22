import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicEventItem } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";
import { CalendarDayItem, getWeekDates, toISODateString, isEventOnDate } from "../utils";

interface CalendarDateStripProps {
  events: AcademicEventItem[];
  selectedDate: string | null;
  onSelectDate: (dateStr: string | null) => void;
}

interface DotRule {
  color: string;
  match: (e: AcademicEventItem) => boolean;
}

const DOT_RULES: DotRule[] = [
  { color: colors.semantic.emerald.darker, match: (e) => e.isHoliday || e.category === "HOLIDAY" },
  { color: colors.semantic.amber.deep, match: (e) => e.category === "EXAM" },
  { color: colors.semantic.rose.deep, match: (e) => e.category === "DEADLINE" },
  { color: colors.semantic.violet.deep, match: (e) => e.category === "REGISTRATION" || e.category === "RESULT" },
  { color: "#0e7490", match: (e) => e.category === "MAKEUP_CLASS" },
  { color: colors.semantic.sky.deep, match: (e) => e.category === "CLASS" },
  { color: colors.slate600, match: (e) => e.category === "ACADEMIC" },
];

const FALLBACK_DOT = colors.semantic.sky.deep;
const CARD_WIDTH = 60;
const CARD_GAP = 8;
const CARD_SPACING = CARD_WIDTH + CARD_GAP;

const getWeekStart = (): Date => {
  const d = new Date();
  return new Date(d.setDate(d.getDate() - d.getDay()));
};

export const CalendarDateStrip: React.FC<CalendarDateStripProps> = React.memo(
  ({ events, selectedDate, onSelectDate }) => {
    const scrollRef = useRef<ScrollView>(null);
    const [baseDate, setBaseDate] = useState<Date>(getWeekStart);

    const days: CalendarDayItem[] = useMemo(() => getWeekDates(baseDate, 14), [baseDate]);

    const dotsByDate = useMemo(() => {
      const map = new Map<string, string[]>();
      days.forEach((day) => {
        const dayEvents = events.filter((ev) => isEventOnDate(ev, day.dateString));
        if (!dayEvents.length) {
          map.set(day.dateString, []);
          return;
        }
        const colors = new Set<string>();
        for (const rule of DOT_RULES) {
          if (dayEvents.some(rule.match)) {
            colors.add(rule.color);
            if (colors.size >= 3) break;
          }
        }
        if (!colors.size) colors.add(FALLBACK_DOT);
        map.set(day.dateString, Array.from(colors));
      });
      return map;
    }, [days, events]);

    useEffect(() => {
      if (!selectedDate) return;
      const idx = days.findIndex((d) => d.dateString === selectedDate);
      if (idx < 0) return;
      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({ x: Math.max(0, idx * CARD_SPACING - 20), animated: true });
      }, 150);
      return () => clearTimeout(timer);
    }, [selectedDate, days]);

    const monthYearHeading = useMemo(() => {
      const d = days[3]?.date ?? baseDate;
      return d.toLocaleString("en-US", { month: "long", year: "numeric" });
    }, [days, baseDate]);

    const handlePrevWeek = useCallback(() => {
      setBaseDate((prev) => {
        const next = new Date(prev);
        next.setDate(next.getDate() - 7);
        return next;
      });
    }, []);

    const handleNextWeek = useCallback(() => {
      setBaseDate((prev) => {
        const next = new Date(prev);
        next.setDate(next.getDate() + 7);
        return next;
      });
    }, []);

    const handleJumpToToday = useCallback(() => {
      setBaseDate(getWeekStart());
      onSelectDate(toISODateString(new Date()));
    }, [onSelectDate]);

    const isViewingCurrentWeek = useMemo(() => {
      const todayStr = toISODateString(new Date());
      return days.some((d) => d.dateString === todayStr);
    }, [days]);

    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <View style={styles.monthBox}>
            <Feather name="calendar" size={15} color={BENTO_COLORS.deepNavy} style={styles.calIcon} />
            <Text style={styles.monthText} maxFontSizeMultiplier={1.2}>
              {monthYearHeading}
            </Text>
          </View>

          <View style={styles.navControls}>
            {!isViewingCurrentWeek && (
              <Pressable
                onPress={handleJumpToToday}
                style={({ pressed }) => [styles.todayBtn, pressed && styles.navBtnPressed]}
                android_ripple={{ color: "rgba(15, 23, 42, 0.08)" }}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Jump to today"
              >
                <Text style={styles.todayBtnText} maxFontSizeMultiplier={1.2}>
                  Today
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={handlePrevWeek}
              style={({ pressed }) => [styles.arrowBtn, pressed && styles.navBtnPressed]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.08)", borderless: true }}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Previous week"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-left" size={17} color={BENTO_COLORS.deepNavy} />
            </Pressable>
            <Pressable
              onPress={handleNextWeek}
              style={({ pressed }) => [styles.arrowBtn, pressed && styles.navBtnPressed]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.08)", borderless: true }}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Next week"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-right" size={17} color={BENTO_COLORS.deepNavy} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stripContent}
          decelerationRate="fast"
        >
          {days.map((item) => {
            const isSelected = selectedDate === item.dateString;
            const dayDots = dotsByDate.get(item.dateString) ?? [];

            return (
              <Pressable
                key={item.dateString}
                style={({ pressed }) => [
                  styles.dayCard,
                  item.isToday && styles.dayCardToday,
                  isSelected && styles.dayCardSelected,
                  item.isToday && isSelected && styles.dayCardTodaySelected,
                  pressed && styles.dayCardPressed,
                ]}
                android_ripple={{ color: "rgba(2, 132, 199, 0.12)" }}
                onPress={() => onSelectDate(item.dateString)}
                accessible
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${item.isToday ? "Today, " : ""}${item.dayName}, ${item.dayNumber}${dayDots.length > 0 ? `, ${dayDots.length} events` : ""}${isSelected ? ", selected" : ""}`}
              >
                {item.isToday ? (
                  <View style={[styles.todayPill, isSelected && styles.todayPillSelected]}>
                    <Text
                      style={[styles.todayPillText, isSelected && styles.todayPillTextSelected]}
                      numberOfLines={1}
                      ellipsizeMode="clip"
                      maxFontSizeMultiplier={1.15}
                    >
                      TODAY
                    </Text>
                  </View>
                ) : (
                  <Text
                    style={[styles.dayName, isSelected && styles.dayNameSelected]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                  >
                    {item.dayName}
                  </Text>
                )}

                <Text
                  style={[
                    styles.dayNumber,
                    item.isToday && styles.dayNumberToday,
                    isSelected && styles.dayNumberSelected,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {item.dayNumber}
                </Text>

                <View style={styles.dotSlot}>
                  {dayDots.length > 0 ? (
                    <View style={styles.dotsRow}>
                      {dayDots.map((color, i) => (
                        <View
                          key={i}
                          style={[
                            styles.dot,
                            { backgroundColor: color },
                            dayDots.length > 1 && styles.dotMulti,
                            isSelected && styles.dotOnSelected,
                          ]}
                        />
                      ))}
                    </View>
                  ) : (
                    <View style={styles.dotSpacer} />
                  )}
                </View>
              </Pressable>
            );
          })}
          <View style={styles.scrollEndSpacer} />
        </ScrollView>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  monthBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  calIcon: {
    marginRight: 6,
  },
  monthText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  navControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  todayBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginRight: 2,
  },
  todayBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
    includeFontPadding: false,
  },
  navBtnPressed: {
    opacity: 0.8,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    elevation: 1,
  },
  stripContent: {
    paddingLeft: 20,
    paddingRight: 20,
    gap: CARD_GAP,
    paddingVertical: 4,
  },
  scrollEndSpacer: {
    width: 12,
  },
  dayCard: {
    width: CARD_WIDTH,
    height: 82,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 9,
    paddingHorizontal: 4,
    overflow: "hidden",
    elevation: 1,
  },
  dayCardPressed: {
    opacity: 0.88,
  },
  dayCardToday: {
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 2,
    borderColor: colors.semantic.sky.accent,
    elevation: 1,
  },
  dayCardSelected: {
    backgroundColor: colors.semantic.blue.soft,
    borderWidth: 2,
    borderColor: colors.semantic.blue.accent,
    elevation: 1,
  },
  dayCardTodaySelected: {
    backgroundColor: colors.semantic.blue.soft,
    borderWidth: 2,
    borderColor: colors.semantic.sky.deep,
    elevation: 1,
  },
  todayPill: {
    backgroundColor: colors.semantic.sky.soft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    alignItems: "center",
    justifyContent: "center",
  },
  todayPillSelected: {
    backgroundColor: colors.semantic.sky.deep,
    borderColor: colors.semantic.sky.deep,
  },
  todayPillText: {
    fontFamily,
    fontSize: 8,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.3,
    textAlign: "center",
    includeFontPadding: false,
  },
  todayPillTextSelected: {
    color: colors.white,
  },
  dayName: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    letterSpacing: 0.3,
    textAlign: "center",
    includeFontPadding: false,
  },
  dayNameSelected: {
    color: colors.semantic.blue.deep,
    fontWeight: "800",
  },
  dayNumber: {
    fontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: colors.slate800,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  dayNumberToday: {
    color: colors.semantic.sky.deep,
    fontWeight: "900",
  },
  dayNumberSelected: {
    color: colors.navyInk,
    fontWeight: "900",
    fontSize: 21,
  },
  dotSlot: {
    height: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  dot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  dotMulti: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  dotOnSelected: {
    borderWidth: 0.5,
    borderColor: "rgba(255, 255, 255, 0.9)",
  },
  dotSpacer: {
    height: 8,
  },
});
