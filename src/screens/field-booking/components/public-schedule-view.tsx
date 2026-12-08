import React, { useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  FIELD_LIMITS,
  formatDhakaDateKey,
  getScheduleDateBounds,
} from "@/features/field-booking/field-logic";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../constants";
import { formatFullHeaderDate, getBookingDateKey } from "../utils";
import { ScheduleDateStrip } from "./schedule-date-strip";
import { ScheduleTimelineCard } from "./schedule-timeline-card";

interface PublicScheduleViewProps {
  schedule: FieldBookingItem[];
  isRefreshing: boolean;
  onRefresh: () => void;
  onBookField: (dateKey?: string) => void;
  onPressReserver: (booking: FieldBookingItem) => void;
  canBook: boolean;
  contentBottomPadding: number;
  todayDateKey?: string;
  maxBookableDateKey?: string;
  isScheduleTruncated?: boolean;
}

export const PublicScheduleView = React.memo(function PublicScheduleView({
  schedule,
  isRefreshing,
  onRefresh,
  onBookField,
  onPressReserver,
  canBook,
  contentBottomPadding,
  todayDateKey: propTodayDateKey,
  maxBookableDateKey: propMaxBookableDateKey,
  isScheduleTruncated = false,
}: PublicScheduleViewProps) {
  const defaultBounds = useMemo(() => getScheduleDateBounds(), []);
  const todayDateKey = propTodayDateKey || defaultBounds.todayDateKey || formatDhakaDateKey(new Date());
  const maxBookableDateKey =
    propMaxBookableDateKey || defaultBounds.maxBookableDateKey;

  const [selectedDate, setSelectedDate] = useState<string>(() => todayDateKey);

  useEffect(() => {
    if (todayDateKey && selectedDate < todayDateKey) {
      setSelectedDate(todayDateKey);
    }
  }, [todayDateKey, selectedDate]);

  const scheduledDatesSet = useMemo(() => {
    const set = new Set<string>();
    schedule.forEach((item) => {
      const dateKey = getBookingDateKey(item);
      if (dateKey) {
        set.add(dateKey);
      }
    });
    return set;
  }, [schedule]);

  const daySchedules = useMemo(() => {
    return schedule
      .filter((item) => getBookingDateKey(item) === selectedDate)
      .sort((a, b) => {
        const msA = Date.parse(a.startTime || "");
        const msB = Date.parse(b.startTime || "");
        if (Number.isFinite(msA) && Number.isFinite(msB) && msA !== msB) {
          return msA - msB;
        }
        return (a.startTime || "").localeCompare(b.startTime || "");
      });
  }, [schedule, selectedDate]);

  const formattedHeaderDate = useMemo(() => {
    return formatFullHeaderDate(selectedDate);
  }, [selectedDate]);

  const isSelectedDateBookable =
    selectedDate >= todayDateKey && selectedDate <= maxBookableDateKey;

  return (
    <View style={styles.container}>
      <ScheduleDateStrip
        scheduledDatesSet={scheduledDatesSet}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        selectedDayBookingsCount={daySchedules.length}
        todayDateKey={todayDateKey}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: contentBottomPadding },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[FIELD_THEME.navy]}
            tintColor={FIELD_THEME.navy}
          />
        }
      >
        {daySchedules.length > 0 ? (
          <View style={styles.timelineContainer}>
            {daySchedules.map((item, index) => (
              <ScheduleTimelineCard
                key={item.id}
                item={item}
                isFirst={index === 0}
                isLast={index === daySchedules.length - 1}
                onPressReserver={onPressReserver}
              />
            ))}
          </View>
        ) : (
          <View style={styles.freeDayCard}>
            <View style={styles.freeDayIconCircle}>
              <Feather name="shield" size={24} color={FIELD_THEME.emerald} />
            </View>
            <Text style={styles.freeDayTitle}>Field is Free All Day</Text>
            <Text style={styles.freeDaySubtitle}>
              No university matches or approved reservations scheduled for{" "}
              <Text style={styles.freeDayHighlight}>{formattedHeaderDate}</Text>
              . The field is clear and open!
            </Text>

            {canBook && isSelectedDateBookable && (
              <TouchableOpacity
                style={styles.bookThisDayBtn}
                onPress={() => onBookField(selectedDate)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Book field"
              >
                <Feather
                  name="calendar"
                  size={14}
                  color={FIELD_THEME.white}
                  style={styles.bookThisDayIcon}
                />
                <Text style={styles.bookThisDayBtnText}>Book This Date</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {isScheduleTruncated && (
          <View style={styles.truncationBanner}>
            <Feather name="info" size={13} color={FIELD_THEME.slate} />
            <Text style={styles.truncationText}>
              Showing the first {FIELD_LIMITS.scheduleMaxLimit} upcoming
              approved reservations.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FIELD_THEME.canvas,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  timelineContainer: {
    paddingTop: 6,
  },
  freeDayCard: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    marginTop: 8,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  freeDayIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: FIELD_THEME.emeraldBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  freeDayTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  freeDaySubtitle: {
    fontSize: 13,
    color: FIELD_THEME.slate,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 290,
  },
  freeDayHighlight: {
    fontWeight: "700",
    color: FIELD_THEME.navySecondary,
  },
  bookThisDayBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    backgroundColor: FIELD_THEME.navy,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  bookThisDayIcon: {
    marginRight: 6,
  },
  bookThisDayBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
  truncationBanner: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: FIELD_THEME.slateSubtle,
  },
  truncationText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
});
