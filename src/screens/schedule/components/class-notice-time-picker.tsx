import React, { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";
import { parseTimeToMinutes } from "../utils";
import { dateToMinutesOfDay, minutesToTodayDate } from "./class-notice-logic";

interface ClassNoticeTimePickerProps {
  activePicker: "start" | "end" | null;
  startMinutes: number;
  endMinutes: number;
  onSelectMinutes: (target: "start" | "end", nextMinutes: number) => void;
  onClose: () => void;
}

const formatMinutes24h = (minutes: number): string => {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export function ClassNoticeTimePicker({
  activePicker,
  startMinutes,
  endMinutes,
  onSelectMinutes,
  onClose,
}: ClassNoticeTimePickerProps) {
  const targetMinutes = activePicker === "end" ? endMinutes : startMinutes;
  const [webText, setWebText] = useState<string>(() =>
    formatMinutes24h(targetMinutes),
  );
  const [webError, setWebError] = useState<string | null>(null);

  useEffect(() => {
    if (activePicker) {
      setWebText(formatMinutes24h(targetMinutes));
      setWebError(null);
    }
  }, [activePicker, targetMinutes]);

  if (!activePicker) return null;

  if (Platform.OS === "android") {
    return (
      <DateTimePicker
        value={minutesToTodayDate(targetMinutes)}
        mode="time"
        is24Hour={false}
        display="default"
        onValueChange={(_event, selectedDate) => {
          const target = activePicker;
          onClose();
          if (!selectedDate) return;
          onSelectMinutes(target, dateToMinutesOfDay(selectedDate));
        }}
        onDismiss={onClose}
      />
    );
  }

  if (Platform.OS === "ios") {
    return (
      <View style={styles.inlinePickerBackdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        <View style={styles.inlinePickerContent}>
          <View style={styles.inlinePickerHeader}>
            <Text style={styles.inlinePickerTitle}>
              {activePicker === "start"
                ? "Select Start Time"
                : "Select End Time"}
            </Text>
            <Pressable
              onPress={onClose}
              style={styles.inlinePickerDoneBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Done selecting time"
            >
              <Text style={styles.inlinePickerDoneText}>Done</Text>
            </Pressable>
          </View>
          <DateTimePicker
            value={minutesToTodayDate(targetMinutes)}
            mode="time"
            display="spinner"
            is24Hour={false}
            onValueChange={(_event, selectedDate) => {
              if (!selectedDate) return;
              onSelectMinutes(activePicker, dateToMinutesOfDay(selectedDate));
            }}
            onDismiss={onClose}
          />
        </View>
      </View>
    );
  }

  const handleWebApply = () => {
    const parsed = parseTimeToMinutes(webText);
    if (parsed === null) {
      setWebError("Enter time like 10:30 AM or 14:30");
      return;
    }
    onSelectMinutes(activePicker, parsed);
    onClose();
  };

  return (
    <View style={styles.webPickerOverlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessible={false}
      />
      <View style={styles.webPickerCard}>
        <Text style={styles.inlinePickerTitle}>
          {activePicker === "start" ? "Start Time" : "End Time"}
        </Text>
        <Text style={styles.webHint}>Use 24h (14:30) or 12h (02:30 PM)</Text>
        <TextInput
          style={styles.webInput}
          value={webText}
          onChangeText={(val) => {
            setWebText(val);
            setWebError(null);
          }}
          placeholder="09:00 AM"
          placeholderTextColor={colors.slate400}
          autoFocus
        />
        {webError && <Text style={styles.webError}>{webError}</Text>}
        <View style={styles.webActions}>
          <Pressable
            onPress={onClose}
            style={styles.webCancelBtn}
            accessibilityRole="button"
          >
            <Text style={styles.webCancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleWebApply}
            style={styles.webApplyBtn}
            accessibilityRole="button"
          >
            <Text style={styles.inlinePickerDoneText}>Apply</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inlinePickerBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.blackAlpha40,
    justifyContent: "flex-end",
    zIndex: 90,
  },
  inlinePickerContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 24,
  },
  inlinePickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  inlinePickerTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
    includeFontPadding: false,
  },
  inlinePickerDoneBtn: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 14,
    backgroundColor: colors.semantic.violet.accent,
    borderRadius: 8,
  },
  inlinePickerDoneText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  webPickerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    zIndex: 90,
  },
  webPickerCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 18,
  },
  webHint: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    marginTop: 4,
    marginBottom: 10,
  },
  webInput: {
    fontFamily,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: BENTO_COLORS.deepNavy,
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
    gap: 8,
    marginTop: 14,
  },
  webCancelBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: colors.slate100,
  },
  webCancelText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
  },
  webApplyBtn: {
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: colors.semantic.violet.accent,
  },
});
