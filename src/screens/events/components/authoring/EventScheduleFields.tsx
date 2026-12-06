import React, { createElement } from "react";
import { View, Text, TouchableOpacity, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from "@react-native-community/datetimepicker";

import {
  toWebDateInputValue,
  toWebTimeInputValue,
} from "@/features/events/event-logic";
import { colors } from "@/theme/colors";
import { BENTO_COLORS } from "../../constants";
import { formatEventDate, formatEventTime } from "../../utils";
import { createEventStyles as styles } from "./create-event-styles";

const WEB_PICKER_OVERLAY_STYLE = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  opacity: 0,
  cursor: "pointer" as const,
  zIndex: 10,
};

interface WebPickerChangeEvent {
  target?: {
    value?: string;
  };
}

export function EventSectionHeader({
  icon,
  title,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Feather
        name={icon}
        size={14}
        color={BENTO_COLORS.deepNavy}
        style={styles.sectionIcon}
      />
      <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.2}>
        {title}
      </Text>
    </View>
  );
}

export function EventFieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorRow}>
      <Feather
        name="alert-circle"
        size={12}
        color={colors.semantic.red.solid}
        style={styles.errorIcon}
      />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export interface EventScheduleFieldsProps {
  eventDate: Date;
  error?: string;
  isPending: boolean;
  showDatePicker: boolean;
  showTimePicker: boolean;
  onOpenDatePicker: () => void;
  onOpenTimePicker: () => void;
  onDismissDatePicker: () => void;
  onDismissTimePicker: () => void;
  onDateValueChange: (
    event: DateTimePickerChangeEvent,
    selectedDate?: Date,
  ) => void;
  onTimeValueChange: (
    event: DateTimePickerChangeEvent,
    selectedDate?: Date,
  ) => void;
  onWebDateChange: (rawValue: string) => void;
  onWebTimeChange: (rawValue: string) => void;
}

export const EventScheduleFields = React.memo(function EventScheduleFields({
  eventDate,
  error,
  isPending,
  showDatePicker,
  showTimePicker,
  onOpenDatePicker,
  onOpenTimePicker,
  onDismissDatePicker,
  onDismissTimePicker,
  onDateValueChange,
  onTimeValueChange,
  onWebDateChange,
  onWebTimeChange,
}: EventScheduleFieldsProps) {
  const eventIsoString = eventDate.toISOString();

  return (
    <>
      <EventSectionHeader icon="calendar" title="SCHEDULE & TIMING" />

      <View style={styles.dateTimeRow}>
        <View style={styles.dateTimeCol}>
          <Text style={styles.label}>
            Date <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity
            style={[styles.pickerButton, error ? styles.inputError : null]}
            onPress={() => {
              if (Platform.OS !== "web" && !isPending) {
                onOpenDatePicker();
              }
            }}
            disabled={isPending}
            activeOpacity={Platform.OS === "web" ? 1 : 0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Select event date"
            accessibilityState={{ disabled: isPending }}
          >
            <View style={[styles.pickerIconBox, styles.blueIconBox]}>
              <Feather
                name="calendar"
                size={14}
                color={BENTO_COLORS.blueAccent}
              />
            </View>
            <Text style={styles.pickerButtonText} maxFontSizeMultiplier={1.2}>
              {formatEventDate(eventIsoString)}
            </Text>
            {Platform.OS === "web" &&
              !isPending &&
              createElement("input", {
                type: "date",
                value: toWebDateInputValue(eventDate),
                onChange: (e: WebPickerChangeEvent) =>
                  onWebDateChange(e?.target?.value ?? ""),
                style: WEB_PICKER_OVERLAY_STYLE,
              })}
          </TouchableOpacity>
        </View>

        <View style={styles.dateTimeCol}>
          <Text style={styles.label}>
            Time <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity
            style={[styles.pickerButton, error ? styles.inputError : null]}
            onPress={() => {
              if (Platform.OS !== "web" && !isPending) {
                onOpenTimePicker();
              }
            }}
            disabled={isPending}
            activeOpacity={Platform.OS === "web" ? 1 : 0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Select event time"
            accessibilityState={{ disabled: isPending }}
          >
            <View style={[styles.pickerIconBox, styles.blueIconBox]}>
              <Feather
                name="clock"
                size={14}
                color={BENTO_COLORS.blueAccent}
              />
            </View>
            <Text style={styles.pickerButtonText} maxFontSizeMultiplier={1.2}>
              {formatEventTime(eventIsoString)}
            </Text>
            {Platform.OS === "web" &&
              !isPending &&
              createElement("input", {
                type: "time",
                value: toWebTimeInputValue(eventDate),
                onChange: (e: WebPickerChangeEvent) =>
                  onWebTimeChange(e?.target?.value ?? ""),
                style: WEB_PICKER_OVERLAY_STYLE,
              })}
          </TouchableOpacity>
        </View>
      </View>

      <EventFieldError message={error} />

      {Platform.OS !== "web" && !isPending && showDatePicker && (
        <DateTimePicker
          value={eventDate}
          mode="date"
          timeZoneName="Asia/Dhaka"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onValueChange={onDateValueChange}
          onDismiss={onDismissDatePicker}
        />
      )}
      {Platform.OS !== "web" && !isPending && showTimePicker && (
        <DateTimePicker
          value={eventDate}
          mode="time"
          timeZoneName="Asia/Dhaka"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onValueChange={onTimeValueChange}
          onDismiss={onDismissTimePicker}
        />
      )}
    </>
  );
});
