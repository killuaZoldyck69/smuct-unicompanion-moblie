import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { BUS_ADMIN_LIMITS } from "@/features/bus/bus-admin-logic";
import { fontFamily } from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import { colors } from "@/theme/colors";

interface BusStopsBuilderProps {
  stops: readonly string[];
  stopInput: string;
  error?: string;
  onChangeStopInput: (value: string) => void;
  onAddStops: () => void;
  onMoveStop: (fromIndex: number, toIndex: number) => void;
  onRemoveStop: (index: number) => void;
}

const STOP_BTN_HIT_SLOP = { top: 4, bottom: 4, left: 2, right: 2 } as const;

export const BusStopsBuilder = React.memo(function BusStopsBuilder({
  stops,
  stopInput,
  error,
  onChangeStopInput,
  onAddStops,
  onMoveStop,
  onRemoveStop,
}: BusStopsBuilderProps) {
  const canAddStop = stopInput.trim().length > 0;

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.labelWithActions}>
        <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
          Route Stops *
        </Text>
        <Text
          style={styles.counterText}
          maxFontSizeMultiplier={1.25}
          accessibilityLabel={`${stops.length} of ${BUS_ADMIN_LIMITS.maxStopsCount} stops added`}
        >
          {stops.length} / {BUS_ADMIN_LIMITS.maxStopsCount}
        </Text>
      </View>

      <View style={styles.stopAddRow}>
        <TextInput
          style={[styles.stopInput, error ? styles.inputErrorBorder : null]}
          value={stopInput}
          onChangeText={onChangeStopInput}
          onSubmitEditing={onAddStops}
          returnKeyType="done"
          autoCapitalize="words"
          maxLength={BUS_ADMIN_LIMITS.maxStopLength * 4}
          placeholder="Add stop or paste comma-separated..."
          placeholderTextColor={colors.slate500}
          accessible={true}
          accessibilityLabel="Add route stop input"
        />
        <BusPressable
          containerStyle={[
            styles.addStopClip,
            !canAddStop && styles.addStopBtnDisabled,
          ]}
          style={styles.addStopBtn}
          onPress={onAddStops}
          disabled={!canAddStop}
          rippleColor={colors.whiteAlpha20}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canAddStop }}
          accessibilityLabel="Add stop to route"
        >
          <Feather name="plus" size={16} color={colors.white} />
          <Text style={styles.addStopBtnText} maxFontSizeMultiplier={1.2}>
            Add
          </Text>
        </BusPressable>
      </View>

      {error ? (
        <Text
          style={styles.errorText}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}

      {stops.length > 0 ? (
        <View style={styles.stopsListBox}>
          {stops.map((stop, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === stops.length - 1;

            return (
              <View
                key={`${stop}-${idx}`}
                style={[styles.stopRow, idx > 0 && styles.stopRowDivider]}
              >
                <View style={styles.stopIndexPill} accessible={false}>
                  <Text
                    style={styles.stopIndexText}
                    maxFontSizeMultiplier={1.2}
                  >
                    {idx + 1}
                  </Text>
                </View>

                <Text
                  style={styles.stopNameText}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {stop}
                </Text>

                <View style={styles.stopControls}>
                  <BusPressable
                    containerStyle={[
                      styles.controlClip,
                      styles.stopControlBg,
                      isFirst && styles.stopControlDisabled,
                    ]}
                    style={styles.stopControlBtn}
                    onPress={() => onMoveStop(idx, idx - 1)}
                    disabled={isFirst}
                    hitSlop={STOP_BTN_HIT_SLOP}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isFirst }}
                    accessibilityLabel={`Move ${stop} up`}
                  >
                    <Feather
                      name="chevron-up"
                      size={16}
                      color={colors.slate700}
                    />
                  </BusPressable>

                  <BusPressable
                    containerStyle={[
                      styles.controlClip,
                      styles.stopControlBg,
                      isLast && styles.stopControlDisabled,
                    ]}
                    style={styles.stopControlBtn}
                    onPress={() => onMoveStop(idx, idx + 1)}
                    disabled={isLast}
                    hitSlop={STOP_BTN_HIT_SLOP}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isLast }}
                    accessibilityLabel={`Move ${stop} down`}
                  >
                    <Feather
                      name="chevron-down"
                      size={16}
                      color={colors.slate700}
                    />
                  </BusPressable>

                  <View style={styles.controlsDivider} />

                  <BusPressable
                    containerStyle={[styles.controlClip, styles.stopRemoveBg]}
                    style={styles.stopControlBtn}
                    onPress={() => onRemoveStop(idx)}
                    hitSlop={STOP_BTN_HIT_SLOP}
                    rippleColor={colors.semantic.red.border}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove stop ${stop}`}
                  >
                    <Feather
                      name="x"
                      size={16}
                      color={colors.semantic.red.deep}
                    />
                  </BusPressable>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={styles.helperText}>
          Tip: You can paste multiple stops separated by commas.
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  sectionBlock: {
    marginBottom: 16,
  },
  labelWithActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.slate700,
    includeFontPadding: false,
  },
  counterText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  stopAddRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stopInput: {
    flex: 1,
    minWidth: 0,
    fontFamily,
    fontSize: 14,
    color: colors.onSurface,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  inputErrorBorder: {
    borderColor: colors.semantic.red.accent,
  },
  addStopClip: {
    borderRadius: 14,
    backgroundColor: colors.navyDeep,
  },
  addStopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  addStopBtnDisabled: {
    opacity: 0.45,
  },
  addStopBtnText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  errorText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: colors.semantic.red.deep,
    marginTop: 6,
  },
  helperText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    color: colors.slate500,
    marginTop: 6,
  },
  stopsListBox: {
    marginTop: 10,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  stopRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.dividerSubtle,
  },
  stopIndexPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  stopIndexText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.navyDeep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  stopNameText: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.onSurface,
  },
  stopControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  controlsDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.slate200,
    marginHorizontal: 2,
  },
  controlClip: {
    borderRadius: 10,
  },
  stopControlBg: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  stopRemoveBg: {
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.softBorder,
  },
  stopControlBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  stopControlDisabled: {
    opacity: 0.35,
  },
});
