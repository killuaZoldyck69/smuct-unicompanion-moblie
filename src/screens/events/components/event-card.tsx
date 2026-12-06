import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { CampusEventItem } from "@/services/event-service";
import { classifyEventStatusInDhaka } from "@/features/events/event-logic";
import { BENTO_COLORS, fontFamily, getCategoryConfig } from "../constants";
import { formatEventTime, getEventDateComponents } from "../utils";

export interface EventCardProps {
  item: CampusEventItem;
  index?: number;
  onPress: (item: CampusEventItem) => void;
  isAdmin?: boolean;
  onEdit?: (item: CampusEventItem) => void;
  onDelete?: (item: CampusEventItem) => void;
}

const THEME_PALETTES = [
  {
    bg: BENTO_COLORS.tealTint,
    monthColor: BENTO_COLORS.tealSolid,
  },
  {
    bg: BENTO_COLORS.blueTint,
    monthColor: BENTO_COLORS.blueAccent,
  },
  {
    bg: BENTO_COLORS.violetTint,
    monthColor: BENTO_COLORS.violetAccent,
  },
];

export const EventCard = React.memo(function EventCard({
  item,
  index = 0,
  onPress,
  isAdmin = false,
  onEdit,
  onDelete,
}: EventCardProps) {
  const eventDateStr = item.eventDate || item.createdAt;
  const { isToday, isPast } = classifyEventStatusInDhaka(eventDateStr);

  const { month, dayNumber, weekday } = getEventDateComponents(eventDateStr);
  const formattedTime = formatEventTime(eventDateStr);
  const categoryConfig = getCategoryConfig(item.category);

  const palette = isPast
    ? {
        bg: BENTO_COLORS.slate100,
        monthColor: BENTO_COLORS.subtleText,
      }
    : isToday
      ? {
          bg: BENTO_COLORS.emeraldTint,
          monthColor: BENTO_COLORS.emeraldDarkText,
        }
      : THEME_PALETTES[index % THEME_PALETTES.length];

  return (
    <TouchableOpacity
      style={[styles.card, isPast && styles.cardPast]}
      onPress={() => onPress(item)}
      activeOpacity={0.8}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Event: ${item.title}. Date: ${month} ${dayNumber}, ${weekday} at ${formattedTime}. Venue: ${
        item.location || "Campus"
      }. Tap to view details.`}
    >
      {/* Left Column: Date Block + Admin Edit/Delete Options Underneath */}
      <View style={styles.leftCol}>
        <View style={[styles.dateBlock, { backgroundColor: palette.bg }]}>
          <Text
            style={[styles.dateMonth, { color: palette.monthColor }]}
            maxFontSizeMultiplier={1.2}
          >
            {month}
          </Text>
          <Text style={styles.dateNumber} maxFontSizeMultiplier={1.2}>
            {dayNumber}
          </Text>
          <Text style={styles.dateWeekday} maxFontSizeMultiplier={1.2}>
            {weekday}
          </Text>
        </View>

        {isAdmin && (
          <View style={styles.leftAdminRow}>
            <TouchableOpacity
              onPress={() => onEdit?.(item)}
              style={[styles.adminBtnCircle, styles.adminEditBtn]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Edit event ${item.title}`}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Feather
                name="edit-2"
                size={14}
                color={BENTO_COLORS.blueAccent}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onDelete?.(item)}
              style={[styles.adminBtnCircle, styles.adminDeleteBtn]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Delete event ${item.title}`}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Feather
                name="trash-2"
                size={14}
                color={BENTO_COLORS.redAccent}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Right Content Column */}
      <View style={styles.contentCol}>
        <Text style={styles.titleText} maxFontSizeMultiplier={1.35}>
          {item.title}
        </Text>

        <View style={styles.bottomRow}>
          <View style={styles.metaGroup}>
            <View style={styles.metaItem}>
              <Feather name="clock" size={13} color={BENTO_COLORS.subtleText} />
              <Text style={styles.metaText} maxFontSizeMultiplier={1.25}>
                {formattedTime}
              </Text>
            </View>

            {item.location ? (
              <View style={styles.metaItem}>
                <Feather
                  name="map-pin"
                  size={13}
                  color={BENTO_COLORS.subtleText}
                />
                <Text
                  style={styles.metaText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.25}
                >
                  {item.location}
                </Text>
              </View>
            ) : null}

            {item.category && item.category !== "GENERAL" ? (
              <View style={styles.metaItem}>
                <Feather
                  name={categoryConfig.icon}
                  size={12}
                  color={categoryConfig.badgeText}
                />
                <Text
                  style={[
                    styles.metaText,
                    styles.categoryMetaText,
                    { color: categoryConfig.badgeText },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  {categoryConfig.label}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.arrowCircle}>
            <Feather
              name="chevron-right"
              size={17}
              color={BENTO_COLORS.subtleText}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BENTO_COLORS.subtleBorder,
    flexDirection: "row",
    alignItems: "flex-start",
    ...Platform.select({
      ios: {
        shadowColor: BENTO_COLORS.ink,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardPast: {
    opacity: 0.72,
  },
  leftCol: {
    alignItems: "center",
  },
  dateBlock: {
    width: 60,
    minHeight: 68,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  dateMonth: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  dateNumber: {
    fontFamily,
    fontSize: 22,
    fontWeight: "900",
    color: BENTO_COLORS.ink,
    lineHeight: 25,
  },
  dateWeekday: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: BENTO_COLORS.subtleText,
    marginTop: 1,
  },
  leftAdminRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    gap: 4,
    minWidth: 68,
  },
  adminBtnCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  adminEditBtn: {
    backgroundColor: BENTO_COLORS.blueTint,
    borderWidth: 1,
    borderColor: BENTO_COLORS.blueAlpha15,
  },
  adminDeleteBtn: {
    backgroundColor: BENTO_COLORS.redTint,
    borderWidth: 1,
    borderColor: BENTO_COLORS.redBorder,
  },
  contentCol: {
    flex: 1,
    marginLeft: 14,
  },
  titleText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO_COLORS.ink,
    lineHeight: 22,
    width: "100%",
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 8,
  },
  metaGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 4,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  metaText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: BENTO_COLORS.subtleText,
    marginLeft: 4,
  },
  categoryMetaText: {
    fontWeight: "600",
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
});
