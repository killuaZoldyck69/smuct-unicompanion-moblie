import React from "react";
import { Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import {
  BUS_DAY_SHORT_LABELS,
  BUS_OPERATING_DAYS,
  BUS_QUICK_TIME_PRESETS,
  DEFAULT_BUS_OPERATING_DAYS,
  toggleOperatingDayInList,
} from "@/features/bus/bus-admin-logic";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { BusDirection, BusOperatingDay } from "@/features/bus/types";
import { colors } from "@/theme/colors";
import { busFormModalStyles as styles } from "./bus-form-modal-styles";

interface BusScheduleTimingSectionProps {
  direction: BusDirection;
  departureTime: string;
  departureTimeError?: string;
  operatingDays: readonly BusOperatingDay[];
  operatingDaysError?: string;
  onSelectDirection: (direction: BusDirection) => void;
  onOpenTimePicker: () => void;
  onSelectTimePreset: (preset: string) => void;
  onSetOperatingDays: (days: BusOperatingDay[]) => void;
}

const CHIP_HIT_SLOP = { top: 6, bottom: 6, left: 4, right: 4 } as const;

export const BusScheduleTimingSection = React.memo(
  function BusScheduleTimingSection({
    direction,
    departureTime,
    departureTimeError,
    operatingDays,
    operatingDaysError,
    onSelectDirection,
    onOpenTimePicker,
    onSelectTimePreset,
    onSetOperatingDays,
  }: BusScheduleTimingSectionProps) {
    return (
      <>
        <View style={styles.sectionBlock}>
          <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
            Travel Direction
          </Text>
          <View style={styles.segmentRow} accessibilityRole="tablist">
            <BusPressable
              containerStyle={[
                styles.segmentClip,
                direction === "TO_CAMPUS" && styles.segmentBtnActiveTo,
              ]}
              style={styles.segmentBtn}
              onPress={() => onSelectDirection("TO_CAMPUS")}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: direction === "TO_CAMPUS" }}
              accessibilityLabel="To Campus direction"
            >
              <Feather
                name="arrow-up-right"
                size={14}
                color={
                  direction === "TO_CAMPUS"
                    ? colors.semantic.emerald.darker
                    : colors.slate500
                }
              />
              <Text
                style={[
                  styles.segmentText,
                  direction === "TO_CAMPUS" && styles.segmentTextTo,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                To Campus
              </Text>
            </BusPressable>

            <BusPressable
              containerStyle={[
                styles.segmentClip,
                direction === "FROM_CAMPUS" && styles.segmentBtnActiveFrom,
              ]}
              style={styles.segmentBtn}
              onPress={() => onSelectDirection("FROM_CAMPUS")}
              accessible={true}
              accessibilityRole="tab"
              accessibilityState={{ selected: direction === "FROM_CAMPUS" }}
              accessibilityLabel="From Campus direction"
            >
              <Feather
                name="arrow-down-left"
                size={14}
                color={
                  direction === "FROM_CAMPUS"
                    ? colors.semantic.blue.darker
                    : colors.slate500
                }
              />
              <Text
                style={[
                  styles.segmentText,
                  direction === "FROM_CAMPUS" && styles.segmentTextFrom,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                From Campus
              </Text>
            </BusPressable>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
            Departure Time *
          </Text>
          <BusPressable
            containerStyle={[
              styles.timePickerClip,
              departureTimeError && styles.inputErrorBorder,
            ]}
            style={styles.timePickerButton}
            onPress={onOpenTimePicker}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Select departure time, current ${departureTime}`}
          >
            <View style={styles.timePickerLeft}>
              <Feather name="clock" size={16} color={colors.navyDeep} />
              <Text style={styles.timePickerValue} maxFontSizeMultiplier={1.25}>
                {departureTime}
              </Text>
            </View>
            <Text style={styles.timePickerAction} maxFontSizeMultiplier={1.25}>
              Change Time
            </Text>
          </BusPressable>
          {departureTimeError ? (
            <Text
              style={styles.errorText}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {departureTimeError}
            </Text>
          ) : null}

          <View style={styles.presetRow}>
            {BUS_QUICK_TIME_PRESETS.map((preset) => {
              const isSelected = departureTime === preset;
              return (
                <BusPressable
                  key={preset}
                  containerStyle={[
                    styles.presetChipClip,
                    isSelected && styles.presetChipActive,
                  ]}
                  style={styles.presetChip}
                  onPress={() => onSelectTimePreset(preset)}
                  hitSlop={CHIP_HIT_SLOP}
                  rippleColor={
                    isSelected ? colors.whiteAlpha20 : colors.navyAlpha08
                  }
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Set time to ${preset}`}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      isSelected && styles.presetChipTextActive,
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {preset}
                  </Text>
                </BusPressable>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <View style={styles.labelWithActions}>
            <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
              Operating Days *
            </Text>
            <View style={styles.dayPresetsRow}>
              <BusPressable
                containerStyle={styles.miniPresetClip}
                style={styles.miniPresetBtn}
                onPress={() => onSetOperatingDays([...DEFAULT_BUS_OPERATING_DAYS])}
                hitSlop={CHIP_HIT_SLOP}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Select Sunday through Thursday"
              >
                <Text style={styles.miniPresetText} maxFontSizeMultiplier={1.2}>
                  Sun–Thu
                </Text>
              </BusPressable>
              <BusPressable
                containerStyle={styles.miniPresetClip}
                style={styles.miniPresetBtn}
                onPress={() => onSetOperatingDays([...BUS_OPERATING_DAYS])}
                hitSlop={CHIP_HIT_SLOP}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Select all days daily"
              >
                <Text style={styles.miniPresetText} maxFontSizeMultiplier={1.2}>
                  Daily
                </Text>
              </BusPressable>
            </View>
          </View>

          <View style={styles.daysGrid}>
            {BUS_OPERATING_DAYS.map((day) => {
              const selected = operatingDays.includes(day);
              return (
                <BusPressable
                  key={day}
                  containerStyle={[
                    styles.dayChipClip,
                    selected && styles.dayChipActive,
                  ]}
                  style={styles.dayChip}
                  onPress={() =>
                    onSetOperatingDays(
                      toggleOperatingDayInList(operatingDays, day),
                    )
                  }
                  rippleColor={
                    selected ? colors.whiteAlpha20 : colors.navyAlpha08
                  }
                  accessible={true}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={BUS_DAY_SHORT_LABELS[day]}
                >
                  <Text
                    style={[
                      styles.dayChipText,
                      selected && styles.dayChipTextActive,
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {BUS_DAY_SHORT_LABELS[day]}
                  </Text>
                </BusPressable>
              );
            })}
          </View>
          {operatingDaysError ? (
            <Text
              style={styles.errorText}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {operatingDaysError}
            </Text>
          ) : null}
        </View>
      </>
    );
  },
);
