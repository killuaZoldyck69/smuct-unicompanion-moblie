import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicEventItem } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { getDateBlockInfo } from "@/utils/calendar-date";
import { fontFamily } from "../constants";

export { getDateBlockInfo };

interface NestedTimelineEventRowProps {
  event: AcademicEventItem;
  isLast?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

function getVisualTheme(category: string, isHoliday: boolean, title: string) {
  const t = title.toLowerCase();

  // 1. High-priority functional categories
  // Check for Next Semester Commencement / Future Term Milestone
  if (
    t.includes("commencement") ||
    t.includes("next sem") ||
    t.includes("next semester")
  ) {
    return {
      dateBg: colors.semantic.indigo.border,
      dateColor: colors.semantic.indigo.deep,
      pillBg: colors.semantic.violet.tint,
      pillColor: colors.semantic.violet.deep,
      pillLabel: "Next Term",
      subTag: t.includes("tentative") ? "Tentative" : null,
    };
  }

  if (category === "DEADLINE") {
    const isStrict = t.includes("drop") || t.includes("retake") || t.includes("registration");
    const isFee = t.includes("tuition") || t.includes("fee") || t.includes("payment");
    return {
      dateBg: colors.semantic.rose.softBorder,
      dateColor: colors.semantic.rose.deep,
      pillBg: colors.semantic.rose.tint,
      pillColor: colors.semantic.rose.deep,
      pillLabel: isFee ? "Fee Deadline" : "Deadline",
      subTag: isStrict ? "STRICT" : null,
    };
  }

  if (category === "EXAM") {
    return {
      dateBg: colors.semantic.amber.soft,
      dateColor: colors.semantic.amber.deep,
      pillBg: colors.semantic.amber.tint,
      pillColor: colors.semantic.amber.darkText,
      pillLabel: "Examination",
      subTag: t.includes("prep") ? "Prep Leave" : null,
    };
  }

  if (category === "ACADEMIC") {
    const isPrep = t.includes("prep") || t.includes("leave");
    const isModeration = t.includes("moderation") || t.includes("question");
    return {
      dateBg: isPrep ? colors.semantic.amber.soft : colors.semantic.indigo.border,
      dateColor: isPrep ? colors.semantic.amber.deep : colors.semantic.indigo.deep,
      pillBg: isPrep ? colors.semantic.amber.tint : colors.semantic.indigo.tint,
      pillColor: isPrep ? colors.semantic.amber.darkText : colors.semantic.indigo.solid,
      pillLabel: isPrep ? "Prep Leave" : isModeration ? "Moderation" : "Academic",
      subTag: null,
    };
  }

  if (category === "REGISTRATION") {
    return {
      dateBg: "#ede9fe",
      dateColor: colors.semantic.violet.deep,
      pillBg: colors.semantic.violet.tint,
      pillColor: colors.semantic.violet.deep,
      pillLabel: "Registration",
      subTag: null,
    };
  }

  if (category === "MAKEUP_CLASS") {
    return {
      dateBg: "#cffafe",
      dateColor: "#0e7490",
      pillBg: "#ecfeff",
      pillColor: "#0e7490",
      pillLabel: "Makeup",
      subTag: null,
    };
  }

  if (category === "RESULT") {
    return {
      dateBg: "#ede9fe",
      dateColor: colors.semantic.violet.deep,
      pillBg: colors.semantic.violet.tint,
      pillColor: colors.semantic.violet.deep,
      pillLabel: "Result",
      subTag: null,
    };
  }

  // 2. Pure holiday category or marked holiday (when not covered by above specific categories)
  if (category === "HOLIDAY" || isHoliday) {
    return {
      dateBg: colors.semantic.emerald.border,
      dateColor: colors.semantic.emerald.darker,
      pillBg: colors.semantic.emerald.tint,
      pillColor: colors.semantic.emerald.darkText,
      pillLabel: "Holiday",
      subTag: null,
    };
  }

  // 3. CLASS default
  return {
    dateBg: colors.semantic.sky.soft,
    dateColor: colors.semantic.sky.deep,
    pillBg: colors.semantic.sky.tint,
    pillColor: colors.semantic.sky.deep,
    pillLabel: "Class",
    subTag: t.includes("start") ? "Saturday Session" : null,
  };
}

export const NestedTimelineEventRow = React.memo(
  function NestedTimelineEventRow({
    event,
    isLast,
    onEdit,
    onDelete,
  }: NestedTimelineEventRowProps) {
    const dateInfo = getDateBlockInfo(event.startDate, event.endDate);
    const theme = getVisualTheme(event.category, event.isHoliday, event.title);

    // Dropdown state & positioning
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [menuCoords, setMenuCoords] = useState<{ top: number; right: number }>({
      top: 0,
      right: 16,
    });
    const moreBtnRef = useRef<View>(null);

    const handleOpenMenu = () => {
      if (moreBtnRef.current) {
        moreBtnRef.current.measureInWindow((x, y, width, height) => {
          const windowWidth = Dimensions.get("window").width;
          const windowHeight = Dimensions.get("window").height;
          const menuHeight = 95;

          if (typeof y === "number" && !isNaN(y) && y > 0) {
            let top = y + height + 4;
            let right = Math.max(16, windowWidth - (x + width));
            if (top + menuHeight > windowHeight - 20) {
              top = Math.max(20, y - menuHeight - 4);
            }
            setMenuCoords({ top, right });
          } else {
            setMenuCoords({ top: 120, right: 16 });
          }
          setIsMenuOpen(true);
        });
      } else {
        setMenuCoords({ top: 120, right: 16 });
        setIsMenuOpen(true);
      }
    };

    return (
      <View style={[styles.container, !isLast && styles.bottomBorder]}>
        {/* Left Date Circle / Capsule */}
        <View style={styles.leftCol}>
          <View
            style={[
              dateInfo.isSpan ? styles.dateCapsule : styles.dateCircle,
              { backgroundColor: theme.dateBg },
            ]}
          >
            <Text
              style={[styles.dateMonth, { color: theme.dateColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {dateInfo.month}
            </Text>
            <Text
              style={[styles.dateDay, { color: theme.dateColor }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {dateInfo.dayText}
            </Text>
          </View>
        </View>

        {/* Center Event Content (Full Title & Full Remarks) */}
        <View style={styles.centerCol}>
          {/* Category Pill & Optional Sub-tag */}
          <View style={styles.tagRow}>
            <View
              style={[styles.categoryPill, { backgroundColor: theme.pillBg }]}
            >
              <Text
                style={[styles.categoryPillText, { color: theme.pillColor }]}
                maxFontSizeMultiplier={1.2}
              >
                {theme.pillLabel}
              </Text>
            </View>

            {theme.subTag && (
              <View
                style={[
                  styles.subTagPill,
                  theme.subTag === "STRICT" && styles.strictPill,
                ]}
              >
                <Text
                  style={[
                    styles.subTagText,
                    theme.subTag === "STRICT" && styles.strictText,
                  ]}
                  maxFontSizeMultiplier={1.15}
                >
                  {theme.subTag}
                </Text>
              </View>
            )}
          </View>

          {/* Full Title (No Ellipsis) */}
          <Text style={styles.title}>
            {event.title}
          </Text>

          {/* Full Remark / Description (No Ellipsis) */}
          {event.remarks ? (
            <Text style={styles.subtitle}>{event.remarks}</Text>
          ) : event.description ? (
            <Text style={styles.subtitle}>{event.description}</Text>
          ) : null}
        </View>

        {/* Right WhatsApp-Style 3-Dots Button */}
        <View style={styles.rightCol}>
          <Pressable
            ref={moreBtnRef}
            style={({ pressed }) => [styles.moreBtn, pressed && styles.moreBtnPressed]}
            android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
            onPress={handleOpenMenu}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Options for ${event.title}`}
          >
            <Feather name="more-vertical" size={18} color={colors.slate600} />
          </Pressable>
        </View>

        {/* WhatsApp-Style Floating Dropdown Popover (mounted lazily when opened) */}
        {isMenuOpen && (
          <Modal
            visible={true}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setIsMenuOpen(false)}
            statusBarTranslucent={true}
          >
            <Pressable
              style={styles.menuBackdrop}
              onPress={() => setIsMenuOpen(false)}
            >
              <View
                style={[
                  styles.dropdownMenu,
                  {
                    top: menuCoords.top,
                    right: menuCoords.right,
                  },
                ]}
                onStartShouldSetResponder={() => true}
              >
                {/* Edit Event */}
                <Pressable
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    pressed && styles.dropdownItemPressed,
                  ]}
                  android_ripple={{ color: "rgba(3, 105, 161, 0.08)" }}
                  onPress={() => {
                    setIsMenuOpen(false);
                    onEdit();
                  }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${event.title}`}
                >
                  <View
                    style={[styles.dropdownIconBox, styles.dropdownIconBoxEdit]}
                  >
                    <Feather name="edit-2" size={13} color={colors.semantic.sky.deep} />
                  </View>
                  <Text style={styles.dropdownItemText} maxFontSizeMultiplier={1.2}>
                    Edit Event
                  </Text>
                </Pressable>

                <View style={styles.dropdownDivider} />

                {/* Delete Event */}
                <Pressable
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    pressed && styles.dropdownItemPressed,
                  ]}
                  android_ripple={{ color: "rgba(190, 18, 60, 0.08)" }}
                  onPress={() => {
                    setIsMenuOpen(false);
                    onDelete();
                  }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${event.title}`}
                >
                  <View
                    style={[styles.dropdownIconBox, styles.dropdownIconBoxDelete]}
                  >
                    <Feather name="trash-2" size={13} color={colors.semantic.rose.deep} />
                  </View>
                  <Text
                    style={[
                      styles.dropdownItemText,
                      styles.dropdownItemTextDelete,
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    Delete Event
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Modal>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 12,
  },
  bottomBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  leftCol: {
    marginRight: 12,
    paddingTop: 1,
  },
  dateCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  dateCapsule: {
    paddingHorizontal: 10,
    height: 48,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    minWidth: 54,
  },
  dateMonth: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    includeFontPadding: false,
  },
  dateDay: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 18,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  centerCol: {
    flex: 1,
    marginRight: 8,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 4,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  categoryPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    includeFontPadding: false,
  },
  subTagPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.slate100,
  },
  strictPill: {
    backgroundColor: colors.semantic.red.accent,
  },
  subTagText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  strictText: {
    color: colors.white,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  title: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "700",
    color: colors.navyInk,
    lineHeight: 20,
    marginBottom: 3,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 17,
  },
  rightCol: {
    paddingTop: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  moreBtnPressed: {
    opacity: 0.75,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.15)",
  },
  dropdownMenu: {
    position: "absolute",
    minWidth: 162,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderWidth: 1,
    borderColor: colors.slate200,
    elevation: 4,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 42,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 9,
  },
  dropdownItemPressed: {
    backgroundColor: colors.adminBackground,
  },
  dropdownIconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },
  dropdownIconBoxEdit: {
    backgroundColor: colors.semantic.sky.soft,
  },
  dropdownIconBoxDelete: {
    backgroundColor: colors.semantic.rose.tint,
  },
  dropdownItemText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: colors.navyInk,
    includeFontPadding: false,
  },
  dropdownItemTextDelete: {
    color: colors.semantic.rose.deep,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: colors.slate100,
    marginVertical: 3,
    marginHorizontal: 4,
  },
});
