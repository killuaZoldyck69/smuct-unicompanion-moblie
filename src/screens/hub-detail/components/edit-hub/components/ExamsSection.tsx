import React, { createElement, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { editHubStyles as s } from "../styles";
import type { ExamState, DateTimePickerTarget } from "../types";
import {
  EXAM_ROOM_MAX_LENGTH,
  formatShortExamDate,
  normalizeExamTime12h,
  toHHMMFrom12h,
} from "@/utils/exam-schedule";

interface WebInputChangeEvent {
  target?: { value?: string };
}

interface ExamCardProps {
  label: "MIDTERM EXAM" | "FINAL EXAM";
  iconName: "edit-3" | "award";
  exam: ExamState;
  pickerTarget: "midterm" | "final";
  isCompact: boolean;
  roomInputRef?: React.RefObject<TextInput | null>;
  returnKeyType: "next" | "done";
  blurOnSubmit: boolean;
  onSubmitRoom?: () => void;
  onClear: () => void;
  onRoomChange: (room: string) => void;
  onOpenPicker: (cfg: DateTimePickerTarget) => void;
  onWebDateChange: (ymd: string) => void;
  onWebTimeChange: (hhmm: string) => void;
  accessibilityPrefix: string;
}

function ExamCard({
  label,
  iconName,
  exam,
  pickerTarget,
  isCompact,
  roomInputRef,
  returnKeyType,
  blurOnSubmit,
  onSubmitRoom,
  onClear,
  onRoomChange,
  onOpenPicker,
  onWebDateChange,
  onWebTimeChange,
  accessibilityPrefix,
}: ExamCardProps) {
  const isWeb = Platform.OS === "web";
  const hasSomething = !!exam.date || !!exam.time || !!exam.room.trim();
  const formattedDate = formatShortExamDate(exam.date);
  const formattedTime = exam.time ?? "Set Time";

  return (
    <View style={s.examCard}>
      <View style={s.examCardHeader}>
        <View style={s.examBadge}>
          <Feather
            name={iconName}
            size={13}
            color={colors.semantic.rose.darkText}
            style={s.examBadgeIcon}
            importantForAccessibility="no"
          />
          <Text maxFontSizeMultiplier={1.2} style={s.examBadgeText}>
            {label}
          </Text>
        </View>
        {hasSomething && (
          <Pressable
            onPress={onClear}
            style={({ pressed }) => [
              s.clearExamBtn,
              pressed && s.pressedOpacity,
            ]}
            android_ripple={
              !isWeb
                ? { color: colors.semantic.rose.alpha14, borderless: false }
                : undefined
            }
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessible
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()}`}
          >
            <Text maxFontSizeMultiplier={1.2} style={s.clearExamText}>
              Clear
            </Text>
          </Pressable>
        )}
      </View>

      <View style={[s.grid, isCompact && s.gridStacked]}>
        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[s.inputLabel, s.roseInputLabel]}
          >
            EXAM DATE
          </Text>
          <Pressable
            style={({ pressed }) => [
              s.inputRow,
              s.roseInputRow,
              pressed && !isWeb && s.pressedOpacity,
            ]}
            android_ripple={
              !isWeb
                ? { color: colors.semantic.rose.alpha14, borderless: false }
                : undefined
            }
            onPress={
              !isWeb
                ? () => onOpenPicker({ target: pickerTarget, mode: "date" })
                : undefined
            }
            accessible
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityPrefix} exam date, ${formattedDate}`}
          >
            <Feather
              name="calendar"
              size={16}
              color={colors.semantic.rose.darkText}
              style={s.leadingIcon}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.2}
              style={s.pickerText}
            >
              {formattedDate}
            </Text>
            {isWeb &&
              createElement("input", {
                type: "date",
                value: exam.date ?? "",
                onChange: (e: WebInputChangeEvent) => {
                  const val = e?.target?.value;
                  if (val) onWebDateChange(val);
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
          </Pressable>
        </View>

        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[s.inputLabel, s.roseInputLabel]}
          >
            START TIME
          </Text>
          <Pressable
            style={({ pressed }) => [
              s.inputRow,
              s.roseInputRow,
              pressed && !isWeb && s.pressedOpacity,
            ]}
            android_ripple={
              !isWeb
                ? { color: colors.semantic.rose.alpha14, borderless: false }
                : undefined
            }
            onPress={
              !isWeb
                ? () => onOpenPicker({ target: pickerTarget, mode: "time" })
                : undefined
            }
            accessible
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityPrefix} exam time, ${formattedTime}`}
          >
            <Feather
              name="clock"
              size={16}
              color={colors.semantic.rose.darkText}
              style={s.leadingIcon}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.2}
              style={s.pickerText}
            >
              {formattedTime}
            </Text>
            {isWeb &&
              createElement("input", {
                type: "time",
                value: toHHMMFrom12h(exam.time),
                onChange: (e: WebInputChangeEvent) => {
                  const val = e?.target?.value;
                  if (val) onWebTimeChange(val);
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
          </Pressable>
        </View>
      </View>

      <View style={s.roomFieldWrap}>
        <Text
          maxFontSizeMultiplier={1.2}
          style={[s.inputLabel, s.roseInputLabel]}
        >
          EXAM ROOM / HALL
        </Text>
        <View style={[s.inputRow, s.roseInputRow]}>
          <Feather
            name="map-pin"
            size={16}
            color={colors.semantic.rose.darkText}
            style={s.leadingIcon}
            importantForAccessibility="no"
          />
          <TextInput
            ref={roomInputRef}
            style={s.textInput}
            value={exam.room}
            onChangeText={onRoomChange}
            maxLength={EXAM_ROOM_MAX_LENGTH}
            placeholder="e.g. Exam Hall A, Room 402"
            placeholderTextColor={colors.slate500}
            autoCapitalize="words"
            returnKeyType={returnKeyType}
            blurOnSubmit={blurOnSubmit}
            onSubmitEditing={onSubmitRoom}
            accessible
            accessibilityLabel={`${accessibilityPrefix} exam room or hall`}
          />
        </View>
      </View>
    </View>
  );
}

interface Props {
  midterm: ExamState;
  final: ExamState;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onMidtermChange: (updated: Partial<ExamState>) => void;
  onFinalChange: (updated: Partial<ExamState>) => void;
  onOpenPicker: (cfg: DateTimePickerTarget) => void;
}

function hasExamDraft(exam: ExamState): boolean {
  return Boolean(exam.date || exam.time || exam.room.trim());
}

export function ExamsSection({
  midterm,
  final,
  isExpanded,
  onToggleExpanded,
  onMidtermChange,
  onFinalChange,
  onOpenPicker,
}: Props) {
  const { width } = useWindowDimensions();
  const isCompact = width < 380;
  const isWeb = Platform.OS === "web";
  const finalRoomRef = useRef<TextInput>(null);

  const hasMidterm = hasExamDraft(midterm);
  const hasFinal = hasExamDraft(final);
  const configuredCount = (hasMidterm ? 1 : 0) + (hasFinal ? 1 : 0);

  const summaryParts: string[] = [];
  if (hasMidterm) {
    summaryParts.push(
      `Midterm: ${midterm.date ? formatShortExamDate(midterm.date) : "Draft"}`,
    );
  }
  if (hasFinal) {
    summaryParts.push(
      `Final: ${final.date ? formatShortExamDate(final.date) : "Draft"}`,
    );
  }
  const collapsedSummary =
    summaryParts.length > 0
      ? summaryParts.join(" • ")
      : "Not scheduled yet — tap to expand";

  return (
    <View style={[s.bentoCard, s.roseBentoCard]}>
      <Pressable
        onPress={onToggleExpanded}
        android_ripple={
          !isWeb
            ? { color: colors.semantic.rose.alpha14, borderless: false }
            : undefined
        }
        style={({ pressed }) => [
          s.cardHeaderRow,
          s.cardHeaderPressable,
          !isExpanded && s.cardHeaderRowCollapsed,
          pressed && !isWeb && s.pressedOpacity,
        ]}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Term Examinations"
        accessibilityHint={
          isExpanded
            ? "Collapse term examinations"
            : "Expand term examinations"
        }
        accessibilityState={{ expanded: isExpanded }}
      >
        <View
          style={[
            s.cardHeaderIcon,
            { backgroundColor: colors.semantic.red.softBorder },
          ]}
        >
          <Feather
            name="award"
            size={16}
            color={colors.semantic.rose.darkText}
            importantForAccessibility="no"
          />
        </View>
        <View style={s.cardHeaderTextGroup}>
          <Text style={s.cardHeaderTitle} accessibilityRole="header">
            Term Examinations
          </Text>
          <Text
            style={[s.cardHeaderSub, { color: colors.semantic.rose.darkText }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {isExpanded ? "Midterm & Final exam routine" : collapsedSummary}
          </Text>
        </View>
        <View style={s.cardHeaderRight}>
          <View
            style={[
              s.statusBadge,
              { backgroundColor: colors.semantic.red.softBorder },
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={[s.statusBadgeText, { color: colors.semantic.rose.darkText }]}
            >
              {configuredCount > 0 ? `${configuredCount}/2 SET` : "EXAMS"}
            </Text>
          </View>
          <View
            style={[
              s.collapseChevronWrap,
              { backgroundColor: colors.semantic.red.softBorder },
            ]}
          >
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color={colors.semantic.rose.darkText}
              importantForAccessibility="no"
            />
          </View>
        </View>
      </Pressable>

      {isExpanded ? (
        <>
          <ExamCard
            label="MIDTERM EXAM"
            iconName="edit-3"
            exam={midterm}
            pickerTarget="midterm"
            isCompact={isCompact}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitRoom={() => finalRoomRef.current?.focus()}
            accessibilityPrefix="Midterm"
            onClear={() => onMidtermChange({ date: null, time: null, room: "" })}
            onRoomChange={(room) => onMidtermChange({ room })}
            onOpenPicker={onOpenPicker}
            onWebDateChange={(ymd) => onMidtermChange({ date: ymd })}
            onWebTimeChange={(hhmm) => {
              const normalized = normalizeExamTime12h(hhmm);
              if (normalized) onMidtermChange({ time: normalized });
            }}
          />

          <ExamCard
            label="FINAL EXAM"
            iconName="award"
            exam={final}
            pickerTarget="final"
            isCompact={isCompact}
            roomInputRef={finalRoomRef}
            returnKeyType="done"
            blurOnSubmit={true}
            accessibilityPrefix="Final"
            onClear={() => onFinalChange({ date: null, time: null, room: "" })}
            onRoomChange={(room) => onFinalChange({ room })}
            onOpenPicker={onOpenPicker}
            onWebDateChange={(ymd) => onFinalChange({ date: ymd })}
            onWebTimeChange={(hhmm) => {
              const normalized = normalizeExamTime12h(hhmm);
              if (normalized) onFinalChange({ time: normalized });
            }}
          />
        </>
      ) : null}
    </View>
  );
}
