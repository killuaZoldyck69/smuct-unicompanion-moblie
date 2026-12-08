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
import { normalizeHHmmTime } from "@/features/field-booking/field-logic";
import { FIELD_THEME, TIME_SLOT_PRESETS } from "../../constants";
import { formatTime12h } from "../../utils";
import type { DurationInfo } from "../../types";

interface TimeSectionProps {
  startTime: string;
  endTime: string;
  durationInfo: DurationInfo;
  onSelectPreset?: (start: string, end: string) => void;
  onChangeStartTime: (val: string) => void;
  onChangeEndTime: (val: string) => void;
  onOpenNativePicker: (mode: "start" | "end") => void;
}

interface WebTimeChangeEvent {
  target?: { value?: string };
}

export const TimeSection = memo(function TimeSection({
  startTime,
  endTime,
  durationInfo,
  onSelectPreset,
  onChangeStartTime,
  onChangeEndTime,
  onOpenNativePicker,
}: TimeSectionProps) {
  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionLabel}>TIME SLOT (12-HR, DHAKA TIME)</Text>

      <View style={styles.customTimeRow}>
        <TouchableOpacity
          style={styles.timeCardHalf}
          activeOpacity={Platform.OS === "web" ? 1 : 0.7}
          onPress={() => {
            if (Platform.OS !== "web") {
              onOpenNativePicker("start");
            }
          }}
          accessible={Platform.OS !== "web"}
          accessibilityRole={Platform.OS === "web" ? undefined : "button"}
          accessibilityLabel={`Start time: ${formatTime12h(startTime)}`}
        >
          <Text style={styles.timeCardSubLabel}>START TIME</Text>
          <View style={styles.timeCardValRow}>
            <Feather
              name="clock"
              size={15}
              color={FIELD_THEME.indigo}
              style={styles.timeIcon}
            />
            <Text style={styles.timeCardValText}>
              {formatTime12h(startTime)}
            </Text>
          </View>

          {Platform.OS === "web" &&
            createElement("input", {
              type: "time",
              "aria-label": "Choose start time",
              value: startTime,
              onChange: (e: WebTimeChangeEvent) => {
                const normalized = normalizeHHmmTime(e?.target?.value ?? "");
                if (normalized) {
                  onChangeStartTime(normalized);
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

        <TouchableOpacity
          style={styles.timeCardHalf}
          activeOpacity={Platform.OS === "web" ? 1 : 0.7}
          onPress={() => {
            if (Platform.OS !== "web") {
              onOpenNativePicker("end");
            }
          }}
          accessible={Platform.OS !== "web"}
          accessibilityRole={Platform.OS === "web" ? undefined : "button"}
          accessibilityLabel={`End time: ${formatTime12h(endTime)}`}
        >
          <Text style={styles.timeCardSubLabel}>END TIME</Text>
          <View style={styles.timeCardValRow}>
            <Feather
              name="clock"
              size={15}
              color={FIELD_THEME.indigo}
              style={styles.timeIcon}
            />
            <Text style={styles.timeCardValText}>{formatTime12h(endTime)}</Text>
          </View>

          {Platform.OS === "web" &&
            createElement("input", {
              type: "time",
              "aria-label": "Choose end time",
              value: endTime,
              onChange: (e: WebTimeChangeEvent) => {
                const normalized = normalizeHHmmTime(e?.target?.value ?? "");
                if (normalized) {
                  onChangeEndTime(normalized);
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
      </View>

      {onSelectPreset ? (
        <View style={styles.presetRowWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetScrollRow}
          >
            {TIME_SLOT_PRESETS.map((preset) => {
              const isSelected =
                startTime === preset.start && endTime === preset.end;
              return (
                <TouchableOpacity
                  key={preset.label}
                  onPress={() => onSelectPreset(preset.start, preset.end)}
                  style={[
                    styles.presetChip,
                    isSelected && styles.presetChipActive,
                  ]}
                  activeOpacity={0.75}
                  hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${preset.label} slot, ${formatTime12h(preset.start)} to ${formatTime12h(preset.end)}`}
                >
                  <Feather
                    name={preset.icon}
                    size={12}
                    color={isSelected ? FIELD_THEME.white : FIELD_THEME.navy}
                    style={styles.presetIcon}
                  />
                  <Text
                    style={[
                      styles.presetChipText,
                      isSelected && styles.presetChipTextActive,
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View
        accessibilityLiveRegion="polite"
        accessibilityRole={durationInfo.isValid ? undefined : "alert"}
        style={[
          styles.durationPillContainer,
          !durationInfo.isValid && styles.durationPillError,
        ]}
      >
        <Feather
          name={durationInfo.isValid ? "check" : "alert-triangle"}
          size={14}
          color={durationInfo.isValid ? FIELD_THEME.emerald : FIELD_THEME.rose}
          style={styles.durationIcon}
        />
        <Text
          style={[
            styles.durationPillText,
            !durationInfo.isValid && styles.durationPillTextError,
          ]}
        >
          {durationInfo.isValid
            ? `Calculated Duration: ${durationInfo.durationText}`
            : durationInfo.durationText}
        </Text>
      </View>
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
  customTimeRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  timeCardHalf: {
    flex: 1,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    position: "relative",
  },
  timeCardSubLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    marginBottom: 6,
  },
  timeCardValRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeIcon: {
    marginRight: 6,
  },
  timeCardValText: {
    fontSize: 15,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  presetRowWrap: {
    marginBottom: 10,
  },
  presetScrollRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 4,
  },
  presetChip: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  presetChipActive: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
  },
  presetIcon: {
    marginRight: 5,
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.navySecondary,
  },
  presetChipTextActive: {
    color: FIELD_THEME.white,
  },
  durationPillContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.emeraldBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  durationPillError: {
    backgroundColor: FIELD_THEME.roseBg,
    borderColor: FIELD_THEME.roseBorder,
  },
  durationIcon: {
    marginRight: 6,
  },
  durationPillText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: FIELD_THEME.emerald,
  },
  durationPillTextError: {
    color: FIELD_THEME.rose,
  },
});
