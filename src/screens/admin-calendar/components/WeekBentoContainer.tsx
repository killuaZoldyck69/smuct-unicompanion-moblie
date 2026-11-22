import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicEventItem } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { WeekGroup } from "../utils/grouping";
import { BENTO_COLORS, fontFamily } from "../constants";
import { NestedTimelineEventRow } from "./NestedTimelineEventRow";

interface WeekBentoContainerProps {
  group: WeekGroup;
  onAddEventToWeek: (weekNumber?: number | null) => void;
  onEditEvent: (event: AcademicEventItem) => void;
  onDeleteEvent: (event: AcademicEventItem) => void;
}

export const WeekBentoContainer = React.memo(function WeekBentoContainer({
  group,
  onAddEventToWeek,
  onEditEvent,
  onDeleteEvent,
}: WeekBentoContainerProps) {
  const isPhase = group.type === "PHASE";

  const daysBadgeText = React.useMemo(() => {
    if (!isPhase) {
      if (group.classDaysSummary) {
        return group.classDaysSummary;
      }
      const s = new Date(group.startDate).getTime();
      const e = new Date(group.endDate).getTime();
      if (!isNaN(s) && !isNaN(e) && e >= s) {
        const totalSpan = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
        const holidaysInWeek = group.events.filter(
          (ev) => ev.isHoliday || ev.category === "HOLIDAY",
        ).length;
        const workingDays = Math.max(
          1,
          totalSpan - (holidaysInWeek > 0 ? holidaysInWeek : 1),
        );
        return `${String(workingDays).padStart(2, "0")} Class Days`;
      }
      return "06 Class Days";
    }

    const isTentative = group.events.some(
      (ev) =>
        (ev.remarks || "").toLowerCase().includes("tentative") ||
        ev.title.toLowerCase().includes("commencement") ||
        ev.title.toLowerCase().includes("next sem"),
    );
    if (isTentative) {
      return "Tentative Date";
    }

    const examEvent = group.events.find((ev) => ev.category === "EXAM");
    if (examEvent) {
      const match = (examEvent.remarks || "").match(/(\d{1,2})\s*days/i);
      if (match) {
        const count = parseInt(match[1], 10);
        return `${String(count).padStart(2, "0")} Exam Days`;
      }

      const s = new Date(examEvent.startDate).getTime();
      const e = new Date(examEvent.endDate || examEvent.startDate).getTime();
      if (!isNaN(s) && !isNaN(e) && e >= s) {
        const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
        return `${String(diff).padStart(2, "0")} Exam Days`;
      }
    }

    const holidayEvent = group.events.find(
      (ev) => ev.category === "HOLIDAY" || ev.isHoliday,
    );
    if (holidayEvent) {
      const match = (holidayEvent.remarks || "").match(/(\d{1,2})\s*days/i);
      if (match) {
        const count = parseInt(match[1], 10);
        return `${String(count).padStart(2, "0")} Days Break`;
      }
      const s = new Date(group.startDate).getTime();
      const e = new Date(group.endDate).getTime();
      if (!isNaN(s) && !isNaN(e) && e >= s) {
        const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
        return `${String(diff).padStart(2, "0")} Days Break`;
      }
    }

    const s = new Date(group.startDate).getTime();
    const e = new Date(group.endDate).getTime();
    if (!isNaN(s) && !isNaN(e) && e >= s) {
      const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
      if (diff === 1) return "1 Day";
      return `${String(diff).padStart(2, "0")} Days`;
    }
    return "Event";
  }, [group.classDaysSummary, isPhase, group.events, group.startDate, group.endDate]);

  // Dynamic Phase Title derived directly from event data with category-appropriate icon
  const phasePillTitle = React.useMemo(() => {
    if (!isPhase) return group.title;

    const hasExam = group.events.some((ev) => ev.category === "EXAM");
    const hasHoliday = group.events.some(
      (ev) => ev.category === "HOLIDAY" || ev.isHoliday,
    );
    const hasRegistration = group.events.some(
      (ev) => ev.category === "REGISTRATION",
    );
    const hasDeadline = group.events.some((ev) => ev.category === "DEADLINE");
    const isCommencement = group.events.some((ev) => {
      const t = (ev.title || "").toLowerCase();
      return (
        t.includes("commencement") ||
        t.includes("next sem") ||
        t.includes("next semester")
      );
    });

    let icon = "⚡";
    if (isCommencement) icon = "🚀";
    else if (hasExam) icon = "⚡";
    else if (hasHoliday) icon = "🏖️";
    else if (hasRegistration) icon = "📋";
    else if (hasDeadline) icon = "📌";
    else icon = "📅";

    const title = (group.title || "Academic Milestone").trim();
    return `${icon} ${title.toUpperCase()}`;
  }, [isPhase, group.title, group.events]);

  return (
    <View
      style={[
        styles.card,
        isPhase ? styles.phaseCard : styles.weekCard,
      ]}
    >
      {/* Bento Header */}
      <View style={[styles.header, isPhase && styles.phaseHeader]}>
        <View style={styles.headerLeft}>
          {/* Week or Phase Pill Badge */}
          <View
            style={[
              styles.badge,
              isPhase ? styles.phaseBadge : styles.weekBadge,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isPhase ? styles.phaseBadgeText : styles.weekBadgeText,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              {isPhase ? phasePillTitle : group.title}
            </Text>
          </View>

          {/* Date Range String */}
          <Text style={styles.dateRangeText} maxFontSizeMultiplier={1.2}>
            {group.dateRangeLabel}
          </Text>

          {/* Days summary outline pill */}
          <View style={styles.daysBadge}>
            <Text style={styles.daysBadgeText} maxFontSizeMultiplier={1.2}>
              {daysBadgeText}
            </Text>
          </View>
        </View>

        {/* Circular + Button */}
        <Pressable
          style={({ pressed }) => [styles.plusBtn, pressed && styles.plusBtnPressed]}
          android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
          onPress={() => onAddEventToWeek(group.weekNumber)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Add event to ${group.title}`}
        >
          <Feather name="plus" size={15} color={colors.slate600} />
        </Pressable>
      </View>

      {/* Events Timeline Container */}
      <View style={styles.eventsContainer}>
        {group.events.map((ev, index) => (
          <NestedTimelineEventRow
            key={ev.id || `${group.id}-event-${index}`}
            event={ev}
            isLast={index === group.events.length - 1}
            onEdit={() => onEditEvent(ev)}
            onDelete={() => onDeleteEvent(ev)}
          />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: BENTO_COLORS.cardRadius,
    borderWidth: 1,
    marginBottom: 16,
    overflow: "hidden",
    elevation: 1,
  },
  weekCard: {
    backgroundColor: colors.white,
    borderColor: colors.slate200,
  },
  phaseCard: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  phaseHeader: {
    borderBottomColor: colors.semantic.amber.border,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 8,
    flexShrink: 1,
  },
  weekBadge: {
    backgroundColor: colors.semantic.indigo.solid,
  },
  phaseBadge: {
    backgroundColor: "#b45309",
  },
  badgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  weekBadgeText: {
    color: colors.white,
  },
  phaseBadgeText: {
    color: colors.white,
  },
  dateRangeText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.navyInk,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  daysBadge: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  daysBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  plusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  plusBtnPressed: {
    opacity: 0.78,
  },
  eventsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
});
