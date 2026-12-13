import React, { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { colors } from "@/theme/colors";
import {
  minutesToFormattedDepartureTime,
  parseAndNormalizeDepartureTime,
} from "@/features/bus/bus-admin-logic";
import { ADMIN_BUS_THEME, fontFamily } from "../constants";

interface BusTimePickerProps {
  visible: boolean;
  value: string;
  onSelect: (formattedTime: string) => void;
  onClose: () => void;
}

function buildPickerDate(rawTime: string): Date {
  const parsed = parseAndNormalizeDepartureTime(rawTime);
  const minutes = parsed ? parsed.minutes : 7 * 60 + 30;
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return new Date(2026, 0, 1, hour, minute, 0, 0);
}

export const BusTimePicker = React.memo(function BusTimePicker({
  visible,
  value,
  onSelect,
  onClose,
}: BusTimePickerProps) {
  const [webText, setWebText] = useState(value);
  const [webError, setWebError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setWebText(value);
      setWebError(null);
    }
  }, [visible, value]);

  if (!visible) {
    return null;
  }

  const pickerDate = buildPickerDate(value);

  if (Platform.OS === "android") {
    return (
      <DateTimePicker
        value={pickerDate}
        mode="time"
        is24Hour={false}
        display="default"
        onValueChange={(_event, selectedDate) => {
          onClose();
          if (!selectedDate) {
            return;
          }
          const nextMinutes =
            selectedDate.getHours() * 60 + selectedDate.getMinutes();
          onSelect(minutesToFormattedDepartureTime(nextMinutes));
        }}
        onDismiss={onClose}
      />
    );
  }

  if (Platform.OS === "ios") {
    return (
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        <View style={styles.iosSheet}>
          <View style={styles.iosHeader}>
            <Text style={styles.sheetTitle}>Select Departure Time</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.doneBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Done selecting departure time"
            >
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={pickerDate}
            mode="time"
            display="spinner"
            is24Hour={false}
            onValueChange={(_event, selectedDate) => {
              if (!selectedDate) {
                return;
              }
              const nextMinutes =
                selectedDate.getHours() * 60 + selectedDate.getMinutes();
              onSelect(minutesToFormattedDepartureTime(nextMinutes));
            }}
            onDismiss={onClose}
          />
        </View>
      </View>
    );
  }

  const handleApplyWeb = () => {
    const parsed = parseAndNormalizeDepartureTime(webText);
    if (!parsed) {
      setWebError("Enter time like 07:30 AM or 14:30");
      return;
    }
    onSelect(parsed.formatted);
    onClose();
  };

  return (
    <View style={styles.overlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessible={false}
      />
      <View style={styles.webCard}>
        <Text style={styles.sheetTitle}>Set Departure Time</Text>
        <Text style={styles.webHint}>
          Enter 12-hour (07:30 AM) or 24-hour (14:30) time
        </Text>
        <TextInput
          style={styles.webInput}
          value={webText}
          onChangeText={(next) => {
            setWebText(next);
            if (webError) {
              setWebError(null);
            }
          }}
          placeholder="07:30 AM"
          placeholderTextColor={colors.slate400}
          accessible={true}
          accessibilityLabel="Departure time text input"
        />
        {webError ? <Text style={styles.webError}>{webError}</Text> : null}
        <View style={styles.webActions}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.cancelBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Cancel time selection"
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleApplyWeb}
            style={styles.applyBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Apply departure time"
          >
            <Text style={styles.applyBtnText}>Apply</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
    zIndex: 50,
  },
  iosSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  iosHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.dividerSubtle,
  },
  sheetTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.onSurface,
  },
  doneBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    backgroundColor: colors.navyDeep,
  },
  doneBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
  webCard: {
    margin: 20,
    alignSelf: "center",
    width: "90%",
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
  },
  webHint: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    marginTop: 4,
    marginBottom: 12,
  },
  webInput: {
    fontFamily,
    fontSize: 15,
    color: colors.onSurface,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
  },
  webError: {
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.accent,
    marginTop: 6,
  },
  webActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    minHeight: 40,
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.slate100,
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate700,
  },
  applyBtn: {
    paddingHorizontal: 18,
    minHeight: 40,
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.navyDeep,
  },
  applyBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
