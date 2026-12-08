import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getScheduleDateBounds } from "@/features/field-booking/field-logic";
import { FIELD_THEME } from "../constants";
import {
  type CalendarStripDay,
  getScheduleWeekDates,
  toISODateString,
} from "../utils";

interface ScheduleDateStripProps {
  scheduledDatesSet: Set<string>;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  selectedDayBookingsCount?: number;
  todayDateKey?: string;
}

const CARD_WIDTH = 58;
const CARD_GAP = 9;
const CARD_SPACING = CARD_WIDTH + CARD_GAP;

export const ScheduleDateStrip = React.memo(function ScheduleDateStrip({
  scheduledDatesSet,
  selectedDate,
  onSelectDate,
  selectedDayBookingsCount,
  todayDateKey,
}: ScheduleDateStripProps) {
  const scrollRef = useRef<ScrollView>(null);
  const bounds = useMemo(() => {
    if (todayDateKey && /^\d{4}-\d{2}-\d{2}$/.test(todayDateKey)) {
      const [y, m, d] = todayDateKey.split("-").map(Number);
      return getScheduleDateBounds(new Date(Date.UTC(y, m - 1, d, 6, 0, 0)));
    }
    return getScheduleDateBounds();
  }, [todayDateKey]);

  const [baseDate, setBaseDate] = useState<Date>(
    () => new Date(bounds.minWeekStart),
  );

  useEffect(() => {
    setBaseDate((prev) => {
      if (
        prev.getTime() < bounds.minWeekStart.getTime() ||
        prev.getTime() > bounds.maxDate.getTime()
      ) {
        return new Date(bounds.minWeekStart);
      }
      return prev;
    });
  }, [bounds]);

  const days: CalendarStripDay[] = useMemo(
    () => getScheduleWeekDates(baseDate, 14, bounds.todayDateKey),
    [baseDate, bounds.todayDateKey],
  );

  const canGoPrevWeek = baseDate.getTime() > bounds.minWeekStart.getTime();
  const canGoNextWeek = useMemo(() => {
    const nextStart = new Date(baseDate);
    nextStart.setDate(nextStart.getDate() + 7);
    return nextStart.getTime() <= bounds.maxDate.getTime();
  }, [baseDate, bounds.maxDate]);

  useEffect(() => {
    if (!selectedDate) return;
    const idx = days.findIndex((d) => d.dateString === selectedDate);
    if (idx < 0) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        x: Math.max(0, idx * CARD_SPACING - 20),
        animated: true,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedDate, days]);

  const monthYearHeading = useMemo(() => {
    const selectedItem = days.find((d) => d.dateString === selectedDate);
    const d = selectedItem?.date ?? days[3]?.date ?? baseDate;
    return d.toLocaleString("en-US", { month: "long", year: "numeric" });
  }, [days, selectedDate, baseDate]);

  const clampSelectedDate = useCallback(
    (candidate: Date) => {
      const dateStr = toISODateString(candidate);
      if (dateStr < bounds.todayDateKey) {
        return bounds.todayDateKey;
      }
      if (dateStr > bounds.maxDateKey) {
        return bounds.maxDateKey;
      }
      return dateStr;
    },
    [bounds.todayDateKey, bounds.maxDateKey],
  );

  const handlePrevWeek = useCallback(() => {
    if (!canGoPrevWeek) return;
    setBaseDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() - 7);
      return next.getTime() < bounds.minWeekStart.getTime()
        ? new Date(bounds.minWeekStart)
        : next;
    });
    if (selectedDate) {
      const [y, m, d] = selectedDate.split("-").map(Number);
      const curr = new Date(y, m - 1, d);
      curr.setDate(curr.getDate() - 7);
      onSelectDate(clampSelectedDate(curr));
    }
  }, [canGoPrevWeek, bounds.minWeekStart, selectedDate, onSelectDate, clampSelectedDate]);

  const handleNextWeek = useCallback(() => {
    if (!canGoNextWeek) return;
    setBaseDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + 7);
      return next.getTime() > bounds.maxDate.getTime() ? prev : next;
    });
    if (selectedDate) {
      const [y, m, d] = selectedDate.split("-").map(Number);
      const curr = new Date(y, m - 1, d);
      curr.setDate(curr.getDate() + 7);
      onSelectDate(clampSelectedDate(curr));
    }
  }, [canGoNextWeek, bounds.maxDate, selectedDate, onSelectDate, clampSelectedDate]);

  const handleJumpToToday = useCallback(() => {
    setBaseDate(new Date(bounds.minWeekStart));
    onSelectDate(bounds.todayDateKey);
  }, [bounds.minWeekStart, bounds.todayDateKey, onSelectDate]);

  const isViewingCurrentWeek = useMemo(() => {
    return days.some((d) => d.dateString === bounds.todayDateKey);
  }, [days, bounds.todayDateKey]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.monthBox}>
          <Feather
            name="calendar"
            size={14.5}
            color={FIELD_THEME.navy}
            style={styles.calIcon}
          />
          <Text style={styles.monthText}>{monthYearHeading}</Text>

          {typeof selectedDayBookingsCount === "number" && (
            <View
              style={[
                styles.bookedBadge,
                selectedDayBookingsCount > 0
                  ? styles.bookedBadgeActive
                  : styles.bookedBadgeOpen,
              ]}
            >
              <Text
                style={[
                  styles.bookedBadgeText,
                  selectedDayBookingsCount > 0
                    ? styles.bookedBadgeTextActive
                    : styles.bookedBadgeTextOpen,
                ]}
              >
                {selectedDayBookingsCount > 0
                  ? `${selectedDayBookingsCount} Booked`
                  : "Open"}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.navControls}>
          {!isViewingCurrentWeek && (
            <TouchableOpacity
              onPress={handleJumpToToday}
              style={styles.todayBtn}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
            >
              <Text style={styles.todayBtnText}>Today</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handlePrevWeek}
            disabled={!canGoPrevWeek}
            style={[styles.arrowBtn, !canGoPrevWeek && styles.arrowBtnDisabled]}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Previous week"
            accessibilityState={{ disabled: !canGoPrevWeek }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="chevron-left"
              size={17}
              color={canGoPrevWeek ? FIELD_THEME.navy : FIELD_THEME.slateLight}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleNextWeek}
            disabled={!canGoNextWeek}
            style={[styles.arrowBtn, !canGoNextWeek && styles.arrowBtnDisabled]}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Next week"
            accessibilityState={{ disabled: !canGoNextWeek }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="chevron-right"
              size={17}
              color={canGoNextWeek ? FIELD_THEME.navy : FIELD_THEME.slateLight}
            />
          </TouchableOpacity>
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
          const hasBookings = scheduledDatesSet.has(item.dateString);
          const isOutOfRange =
            item.dateString < bounds.todayDateKey ||
            item.dateString > bounds.maxDateKey;

          return (
            <TouchableOpacity
              key={item.dateString}
              disabled={isOutOfRange}
              style={[
                styles.dayCard,
                item.isToday && styles.dayCardToday,
                isSelected && styles.dayCardSelected,
                item.isToday && isSelected && styles.dayCardTodaySelected,
                isOutOfRange && styles.dayCardDisabled,
              ]}
              onPress={() => onSelectDate(item.dateString)}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{
                disabled: isOutOfRange,
                selected: isSelected,
              }}
              accessibilityLabel={`${item.isToday ? "Today, " : ""}${item.dayName}, ${item.dayNumber}${hasBookings ? ", has reservations" : ""}${isSelected ? ", selected" : ""}${isOutOfRange ? ", unavailable" : ""}`}
            >
              {item.isToday ? (
                <View
                  style={[
                    styles.todayPill,
                    isSelected && styles.todayPillSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.todayPillText,
                      isSelected && styles.todayPillTextSelected,
                    ]}
                  >
                    TODAY
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.dayName,
                    isSelected && styles.dayNameSelected,
                  ]}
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
              >
                {item.dayNumber}
              </Text>

              <View style={styles.dotSlot}>
                {hasBookings ? (
                  <View
                    style={[
                      styles.dot,
                      isSelected && styles.dotSelected,
                    ]}
                  />
                ) : (
                  <View style={styles.dotSpacer} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={styles.scrollEndSpacer} />
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: FIELD_THEME.canvas,
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  monthBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  calIcon: {
    marginRight: 6,
  },
  monthText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    letterSpacing: -0.2,
  },
  bookedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 8,
  },
  bookedBadgeActive: {
    backgroundColor: FIELD_THEME.emeraldBg,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  bookedBadgeOpen: {
    backgroundColor: FIELD_THEME.indigoBg,
    borderColor: FIELD_THEME.indigoBorder,
  },
  bookedBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  bookedBadgeTextActive: {
    color: FIELD_THEME.emerald,
  },
  bookedBadgeTextOpen: {
    color: FIELD_THEME.indigo,
  },
  navControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  todayBtn: {
    backgroundColor: FIELD_THEME.indigoBg,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FIELD_THEME.indigoBorder,
  },
  todayBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.indigo,
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: FIELD_THEME.card,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowBtnDisabled: {
    opacity: 0.45,
  },
  stripContent: {
    paddingHorizontal: 20,
    gap: CARD_GAP,
    paddingBottom: 6,
  },
  dayCard: {
    width: CARD_WIDTH,
    height: 78,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 7,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  dayCardDisabled: {
    opacity: 0.4,
  },
  dayCardToday: {
    borderColor: FIELD_THEME.navy,
  },
  dayCardSelected: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  dayCardTodaySelected: {
    backgroundColor: FIELD_THEME.navy,
  },
  dayName: {
    fontSize: 11,
    fontWeight: "700",
    color: FIELD_THEME.slate,
    letterSpacing: 0.2,
  },
  dayNameSelected: {
    color: FIELD_THEME.slateLight,
  },
  todayPill: {
    backgroundColor: FIELD_THEME.indigoBg,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  todayPillSelected: {
    backgroundColor: FIELD_THEME.whiteAlpha20,
  },
  todayPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: FIELD_THEME.indigo,
    letterSpacing: 0.3,
  },
  todayPillTextSelected: {
    color: FIELD_THEME.white,
  },
  dayNumber: {
    fontSize: 19,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    letterSpacing: -0.5,
  },
  dayNumberToday: {
    color: FIELD_THEME.navy,
  },
  dayNumberSelected: {
    color: FIELD_THEME.white,
  },
  dotSlot: {
    height: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: FIELD_THEME.emerald,
  },
  dotSelected: {
    backgroundColor: FIELD_THEME.dotSelected,
  },
  dotSpacer: {
    width: 5.5,
    height: 5.5,
  },
  scrollEndSpacer: {
    width: 6,
  },
});
