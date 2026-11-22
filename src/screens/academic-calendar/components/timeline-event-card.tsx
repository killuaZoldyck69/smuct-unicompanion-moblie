import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicEventItem } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { formatEventMonthYear, formatShortMonthDay } from "@/utils/calendar-date";
import { BENTO_COLORS, CATEGORY_CONFIG, fontFamily } from "../constants";
import { calculateDurationDays } from "../utils";

interface TimelineEventCardProps {
  event: AcademicEventItem;
  isLast?: boolean;
  highlight?: boolean;
}

const CARD_ACCENT_STYLES: Partial<Record<string, object>> = {
  EXAM: { borderRightWidth: 3.5, borderRightColor: colors.semantic.amber.solid },
  REGISTRATION: { borderLeftWidth: 3.5, borderLeftColor: colors.semantic.violet.solid },
  HOLIDAY: { borderLeftWidth: 3.5, borderLeftColor: colors.semantic.emerald.accent },
  DEADLINE: { borderRightWidth: 3.5, borderRightColor: colors.semantic.rose.solid },
  MAKEUP_CLASS: { borderRightWidth: 3.5, borderRightColor: "#0e7490" },
};

const DEFAULT_CARD_ACCENT = { borderLeftWidth: 3.5, borderLeftColor: colors.semantic.sky.solid };

export const TimelineEventCard: React.FC<TimelineEventCardProps> = React.memo(
  ({ event, isLast, highlight }) => {
    const catConfig = CATEGORY_CONFIG[event.category] ?? CATEGORY_CONFIG.ACADEMIC;
    const totalDays = calculateDurationDays(event.startDate, event.endDate);
    const isMultiDay =
      Boolean(event.endDate) &&
      event.startDate.substring(0, 10) !== event.endDate?.substring(0, 10);

    const cardAccentStyle =
      CARD_ACCENT_STYLES[event.category] ?? DEFAULT_CARD_ACCENT;

    return (
      <View style={styles.row}>
        <View style={styles.track}>
          <View style={[styles.line, isLast && styles.lineLast]} />
          <View style={[styles.nodeHalo, { backgroundColor: catConfig.bg }]}>
            <View style={[styles.nodeDot, { backgroundColor: catConfig.pillText }]} />
          </View>
        </View>

        <View style={styles.content}>
          {event.category === "MAKEUP_CLASS" ? (
            <View style={styles.makeupPill}>
              <Feather name="clock" size={11} color={colors.white} style={styles.pillIcon} />
              <Text style={styles.makeupPillText} maxFontSizeMultiplier={1.2}>
                MAKEUP CLASS
              </Text>
            </View>
          ) : event.isHoliday ? (
            <View style={styles.holidayPill}>
              <Feather name="sun" size={11} color={colors.semantic.emerald.darker} style={styles.pillIcon} />
              <Text style={styles.holidayPillText} maxFontSizeMultiplier={1.2}>
                UNIVERSITY HOLIDAY
              </Text>
            </View>
          ) : null}

          <View
            style={[styles.card, cardAccentStyle, highlight && styles.cardHighlight]}
            accessible
            accessibilityRole="summary"
            accessibilityLabel={`${event.title}, ${catConfig.label}, ${totalDays} ${totalDays === 1 ? "day" : "days"}.`}
          >
            <View style={styles.cardHeader}>
              <View style={styles.headerLeft}>
                <Text style={styles.monthYear} maxFontSizeMultiplier={1.2}>
                  {formatEventMonthYear(event.startDate)}
                </Text>
                <View style={styles.durationBadge}>
                  <Feather name="clock" size={10} color={colors.slate600} style={styles.pillIcon} />
                  <Text style={styles.durationText} maxFontSizeMultiplier={1.2}>
                    {totalDays} {totalDays === 1 ? "Day" : "Days"}
                  </Text>
                </View>
              </View>
              <View style={[styles.iconCircle, { backgroundColor: catConfig.pillBg }]}>
                <Feather name={catConfig.icon} size={14} color={catConfig.pillText} />
              </View>
            </View>

            <Text style={styles.title}>{event.title}</Text>
            {event.description ? (
              <Text style={styles.desc} numberOfLines={2}>
                {event.description}
              </Text>
            ) : null}

            {isMultiDay ? (
              <View style={styles.rangeFooter}>
                <View style={styles.rangeCol}>
                  <Text style={styles.rangeLabel} maxFontSizeMultiplier={1.2}>
                    Starts
                  </Text>
                  <Text style={styles.rangeDate} maxFontSizeMultiplier={1.25}>
                    {formatShortMonthDay(event.startDate)}
                  </Text>
                </View>
                <View style={styles.rangeCenter}>
                  <View style={styles.rangeLine} />
                  <View style={styles.rangeBadge}>
                    <Text style={styles.rangeBadgeText} maxFontSizeMultiplier={1.2}>
                      {totalDays} Days Total
                    </Text>
                  </View>
                  <View style={styles.rangeLine} />
                </View>
                <View style={styles.rangeCol}>
                  <Text style={styles.rangeLabel} maxFontSizeMultiplier={1.2}>
                    Ends
                  </Text>
                  <Text style={styles.rangeDate} maxFontSizeMultiplier={1.25}>
                    {formatShortMonthDay(event.endDate)}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.singleFooter}>
                <View style={[styles.singleDot, { backgroundColor: catConfig.pillText }]} />
                <Text style={styles.singleText} numberOfLines={1} maxFontSizeMultiplier={1.25}>
                  {formatShortMonthDay(event.startDate)} — {catConfig.label}
                </Text>
                <View style={styles.singleBadge}>
                  <Text style={styles.singleBadgeText} maxFontSizeMultiplier={1.2}>
                    1 Day
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginBottom: 16,
  },
  track: {
    width: 44,
    alignItems: "center",
    position: "relative",
  },
  line: {
    position: "absolute",
    top: 0,
    bottom: -16,
    width: 2,
    backgroundColor: colors.slate200,
  },
  lineLast: {
    bottom: "50%",
  },
  nodeHalo: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
    zIndex: 2,
  },
  nodeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  content: {
    flex: 1,
    paddingLeft: 8,
    paddingRight: 4,
  },
  pillIcon: {
    marginRight: 5,
  },
  makeupPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#0e7490",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BENTO_COLORS.pillRadius,
    marginBottom: 8,
    elevation: 1,
  },
  makeupPillText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "900",
    color: colors.white,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  holidayPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.semantic.emerald.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BENTO_COLORS.pillRadius,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  holidayPillText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    elevation: 1,
  },
  cardHighlight: {
    borderColor: colors.semantic.sky.accent,
    backgroundColor: colors.adminBackground,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthYear: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.8,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate100,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  durationText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily,
    fontSize: 15.5,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  desc: {
    fontFamily,
    fontSize: 12.5,
    color: colors.slate600,
    lineHeight: 18,
    marginBottom: 12,
  },
  rangeFooter: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.adminBackground,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  rangeCol: {
    alignItems: "flex-start",
  },
  rangeLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate600,
    marginBottom: 2,
    includeFontPadding: false,
  },
  rangeDate: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  rangeCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 8,
  },
  rangeLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: colors.slate300,
  },
  rangeBadge: {
    backgroundColor: colors.semantic.sky.soft,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    marginHorizontal: 6,
  },
  rangeBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.3,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  singleFooter: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: colors.slate100,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BENTO_COLORS.pillRadius,
    marginTop: 4,
    gap: 6,
  },
  singleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  singleText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.slate700,
    flex: 1,
    flexShrink: 1,
  },
  singleBadge: {
    backgroundColor: colors.white,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  singleBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
