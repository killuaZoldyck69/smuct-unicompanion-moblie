import React, { createElement, memo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { isValidCalendarYmd } from "@/features/field-booking/field-logic";
import { FIELD_THEME } from "../../constants";
import { formatFullHeaderDate } from "../../utils";

interface DateSectionProps {
  selectedDateStr: string;
  minDateStr: string;
  maxDateStr: string;
  shortcutDateKeys: {
    today: string;
    tomorrow: string;
    saturday: string;
    sunday: string;
  };
  onDateChange: (date: Date) => void;
  onOpenNativePicker: () => void;
  applyDateOffset: (days: number) => void;
  applyUpcomingWeekend: (targetDay: 0 | 6) => void;
}

interface WebInputChangeEvent {
  target?: { value?: string };
}

export const DateSection = memo(function DateSection({
  selectedDateStr,
  minDateStr,
  maxDateStr,
  shortcutDateKeys,
  onDateChange,
  onOpenNativePicker,
  applyDateOffset,
  applyUpcomingWeekend,
}: DateSectionProps) {
  const formattedDisplay =
    formatFullHeaderDate(selectedDateStr) || selectedDateStr;

  const isTodaySelected = selectedDateStr === shortcutDateKeys.today;
  const isTomorrowSelected = selectedDateStr === shortcutDateKeys.tomorrow;
  const isSaturdaySelected = selectedDateStr === shortcutDateKeys.saturday;
  const isSundaySelected = selectedDateStr === shortcutDateKeys.sunday;

  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionLabel}>MATCH / EVENT DATE</Text>

      <TouchableOpacity
        style={styles.dateSelectorCard}
        activeOpacity={Platform.OS === "web" ? 1 : 0.7}
        onPress={() => {
          if (Platform.OS !== "web") {
            onOpenNativePicker();
          }
        }}
        accessible={Platform.OS !== "web"}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityLabel={`Selected date: ${formattedDisplay}. Tap to choose another date.`}
      >
        <View style={styles.selectorCardIcon}>
          <Feather name="calendar" size={18} color={FIELD_THEME.navy} />
        </View>

        <View style={styles.valueContainer}>
          <Text style={styles.selectorCardValue}>{formattedDisplay}</Text>
          <Text style={styles.selectorCardHelper}>
            Tap to choose another date
          </Text>
        </View>

        <Feather name="edit-2" size={15} color={FIELD_THEME.slate} />

        {Platform.OS === "web" &&
          createElement("input", {
            type: "date",
            "aria-label": "Choose match or event date",
            value: selectedDateStr,
            min: minDateStr,
            max: maxDateStr,
            onChange: (e: WebInputChangeEvent) => {
              const val = e?.target?.value;
              if (val && isValidCalendarYmd(val)) {
                const [y, m, d] = val.split("-").map(Number);
                onDateChange(new Date(y, m - 1, d));
              }
            },
            style: {
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              opacity: 0,
              cursor: "pointer",
              zIndex: 10,
            },
          })}
      </TouchableOpacity>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dateShortcutsRow}
        style={styles.shortcutsScroll}
      >
        <TouchableOpacity
          style={[
            styles.dateShortcutPill,
            isTodaySelected && styles.dateShortcutPillActive,
          ]}
          onPress={() => applyDateOffset(0)}
          activeOpacity={0.7}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isTodaySelected }}
          accessibilityLabel="Select today"
        >
          <Text
            style={[
              styles.dateShortcutText,
              isTodaySelected && styles.dateShortcutTextActive,
            ]}
            numberOfLines={1}
          >
            Today
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateShortcutPill,
            isTomorrowSelected && styles.dateShortcutPillActive,
          ]}
          onPress={() => applyDateOffset(1)}
          activeOpacity={0.7}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isTomorrowSelected }}
          accessibilityLabel="Select tomorrow"
        >
          <Text
            style={[
              styles.dateShortcutText,
              isTomorrowSelected && styles.dateShortcutTextActive,
            ]}
            numberOfLines={1}
          >
            Tomorrow
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateShortcutPill,
            isSaturdaySelected && styles.dateShortcutPillActive,
          ]}
          onPress={() => applyUpcomingWeekend(6)}
          activeOpacity={0.7}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isSaturdaySelected }}
          accessibilityLabel="Select upcoming Saturday"
        >
          <Text
            style={[
              styles.dateShortcutText,
              isSaturdaySelected && styles.dateShortcutTextActive,
            ]}
            numberOfLines={1}
          >
            Saturday
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.dateShortcutPill,
            isSundaySelected && styles.dateShortcutPillActive,
          ]}
          onPress={() => applyUpcomingWeekend(0)}
          activeOpacity={0.7}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isSundaySelected }}
          accessibilityLabel="Select upcoming Sunday"
        >
          <Text
            style={[
              styles.dateShortcutText,
              isSundaySelected && styles.dateShortcutTextActive,
            ]}
            numberOfLines={1}
          >
            Sunday
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  formSection: {
    marginBottom: 22,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  dateSelectorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    position: "relative",
  },
  selectorCardIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  valueContainer: {
    flex: 1,
  },
  selectorCardValue: {
    fontSize: 14,
    fontWeight: "800",
    color: FIELD_THEME.navy,
  },
  selectorCardHelper: {
    fontSize: 11,
    color: FIELD_THEME.slate,
    marginTop: 2,
  },
  shortcutsScroll: {
    marginTop: 6,
  },
  dateShortcutsRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
  },
  dateShortcutPill: {
    minHeight: 38,
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  dateShortcutPillActive: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
  },
  dateShortcutText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.navySecondary,
  },
  dateShortcutTextActive: {
    color: FIELD_THEME.white,
  },
});
