import React, { createElement } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  MAX_HUB_ROOM_LENGTH,
  MAX_HUB_SCHEDULE_SLOTS,
} from "@/features/hubs/hub-core-logic";
import { formatDateTo12hTime } from "@/screens/schedule/schedule-logic";
import { BENTO_THEME } from "@/screens/hubs/components/create-hub";
import { colors } from "@/theme/colors";
import { editHubStyles as s } from "../styles";
import type { ScheduleBlock, DateTimePickerTarget } from "../types";
import { toHHMM } from "../utils";

type UpdateScheduleFieldFn = <K extends keyof ScheduleBlock>(
  id: string,
  field: K,
  value: ScheduleBlock[K],
) => void;

interface Props {
  schedules: ScheduleBlock[];
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onAddSchedule: () => void;
  onRemoveSchedule: (id: string) => void;
  onUpdateField: UpdateScheduleFieldFn;
  onOpenDayPicker: (id: string) => void;
  onOpenTimePicker: (cfg: DateTimePickerTarget) => void;
}

export function ScheduleSection({
  schedules,
  isExpanded,
  onToggleExpanded,
  onAddSchedule,
  onRemoveSchedule,
  onUpdateField,
  onOpenDayPicker,
  onOpenTimePicker,
}: Props) {
  const { width } = useWindowDimensions();
  const isCompact = width < 380;
  const isWeb = Platform.OS === "web";
  const canAddMore = schedules.length < MAX_HUB_SCHEDULE_SLOTS;
  const collapsedSummary =
    schedules.length > 0
      ? schedules
          .map((item) => `${item.day.slice(0, 3)} ${formatDateTo12hTime(item.startTime)}`)
          .join(" • ")
      : "No classes added — tap to expand";

  return (
    <View style={[s.bentoCard, s.amberBentoCard]}>
      <Pressable
        onPress={onToggleExpanded}
        android_ripple={
          !isWeb
            ? { color: colors.semantic.amber.brownAlpha14, borderless: false }
            : undefined
        }
        style={({ pressed }) => [
          s.cardHeaderRow,
          s.cardHeaderPressable,
          !isExpanded && s.cardHeaderRowCollapsed,
          pressed && s.pressedOpacity,
        ]}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Weekly Class Schedule"
        accessibilityHint={
          isExpanded
            ? "Collapse weekly class schedule"
            : "Expand weekly class schedule"
        }
        accessibilityState={{ expanded: isExpanded }}
      >
        <View style={[s.cardHeaderIcon, { backgroundColor: BENTO_THEME.amberHeaderBg }]}>
          <Feather
            name="clock"
            size={16}
            color={BENTO_THEME.amberIcon}
            importantForAccessibility="no"
          />
        </View>
        <View style={s.cardHeaderTextGroup}>
          <Text style={s.cardHeaderTitle} accessibilityRole="header">
            Weekly Class Schedule
          </Text>
          <Text
            style={[s.cardHeaderSub, { color: BENTO_THEME.amberSub }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {isExpanded ? "Routine times, days & room numbers" : collapsedSummary}
          </Text>
        </View>
        <View style={s.cardHeaderRight}>
          <View style={[s.statusBadge, { backgroundColor: BENTO_THEME.amberHeaderBg }]}>
            <Text style={[s.statusBadgeText, { color: BENTO_THEME.amberIcon }]}>
              {schedules.length} CLASS{schedules.length === 1 ? "" : "ES"}
            </Text>
          </View>
          <View style={[s.collapseChevronWrap, { backgroundColor: BENTO_THEME.amberHeaderBg }]}>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={16}
              color={BENTO_THEME.amberIcon}
              importantForAccessibility="no"
            />
          </View>
        </View>
      </Pressable>

      {isExpanded ? (
        <>
          {schedules.map((schedule, index) => (
            <ScheduleItemCard
              key={schedule.id}
              schedule={schedule}
              index={index}
              isCompact={isCompact}
              onRemove={onRemoveSchedule}
              onUpdateField={onUpdateField}
              onOpenDayPicker={onOpenDayPicker}
              onOpenTimePicker={onOpenTimePicker}
            />
          ))}

          {canAddMore && (
            <TouchableOpacity
              style={s.addScheduleBtn}
              onPress={onAddSchedule}
              activeOpacity={0.75}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Add another class time"
            >
              <Feather
                name="plus"
                size={15}
                color={BENTO_THEME.amberIcon}
                importantForAccessibility="no"
              />
              <Text style={s.addScheduleBtnText}>Add Another Class Time</Text>
            </TouchableOpacity>
          )}
        </>
      ) : null}
    </View>
  );
}

interface ItemProps {
  schedule: ScheduleBlock;
  index: number;
  isCompact: boolean;
  onRemove: (id: string) => void;
  onUpdateField: UpdateScheduleFieldFn;
  onOpenDayPicker: (id: string) => void;
  onOpenTimePicker: (cfg: DateTimePickerTarget) => void;
}

function ScheduleItemCard({
  schedule,
  index,
  isCompact,
  onRemove,
  onUpdateField,
  onOpenDayPicker,
  onOpenTimePicker,
}: ItemProps) {
  return (
    <View style={s.scheduleItemCard}>
      <View style={s.scheduleItemHeader}>
        <View style={s.scheduleBadge}>
          <Text style={s.scheduleBadgeText}>CLASS #{index + 1}</Text>
        </View>
        <TouchableOpacity
          onPress={() => onRemove(schedule.id)}
          style={s.deleteBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`Delete class session ${index + 1}`}
        >
          <Feather name="trash-2" size={15} color={BENTO_THEME.roseIcon} />
        </TouchableOpacity>
      </View>

      <View style={s.inputGroup}>
        <Text style={[s.inputLabel, { color: BENTO_THEME.amberLabel }]}>DAY OF WEEK</Text>
        <TouchableOpacity
          style={[s.inputRow, s.amberInputRow]}
          onPress={() => onOpenDayPicker(schedule.id)}
          activeOpacity={0.7}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`Select day for class ${index + 1}`}
        >
          <Feather name="calendar" size={15} color={BENTO_THEME.amberIcon} style={s.leadingIcon} />
          <Text style={s.pickerText}>{schedule.day}</Text>
          <Feather name="chevron-down" size={18} color={BENTO_THEME.amberIcon} />
        </TouchableOpacity>
      </View>

      <View style={[s.grid, isCompact && s.gridStacked]}>
        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.amberLabel }]}>START TIME</Text>
          <TimePickerTrigger
            value={schedule.startTime}
            color={BENTO_THEME.amberIcon}
            inputStyle={s.amberInputRow}
            accessibilityLabel={`Class ${index + 1} start time`}
            onPress={() =>
              onOpenTimePicker({ target: "schedule", id: schedule.id, type: "start" })
            }
            onWebChange={(d) => onUpdateField(schedule.id, "startTime", d)}
          />
        </View>

        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.amberLabel }]}>END TIME</Text>
          <TimePickerTrigger
            value={schedule.endTime}
            color={BENTO_THEME.amberIcon}
            inputStyle={s.amberInputRow}
            accessibilityLabel={`Class ${index + 1} end time`}
            onPress={() =>
              onOpenTimePicker({ target: "schedule", id: schedule.id, type: "end" })
            }
            onWebChange={(d) => onUpdateField(schedule.id, "endTime", d)}
          />
        </View>
      </View>

      <View style={[s.inputGroup, { marginBottom: 0 }]}>
        <Text style={[s.inputLabel, { color: BENTO_THEME.amberLabel }]}>ROOM / LAB NUMBER</Text>
        <View style={[s.inputRow, s.amberInputRow]}>
          <Feather name="map-pin" size={15} color={BENTO_THEME.amberIcon} style={s.leadingIcon} />
          <TextInput
            style={s.textInput}
            value={schedule.room}
            onChangeText={(t) => onUpdateField(schedule.id, "room", t)}
            maxLength={MAX_HUB_ROOM_LENGTH}
            autoCapitalize="words"
            placeholder="e.g. Room 402 / Lab 3"
            placeholderTextColor={BENTO_THEME.slateMuted}
            accessible
            accessibilityLabel={`Class ${index + 1} room or lab`}
          />
        </View>
      </View>
    </View>
  );
}

interface TimePickerTriggerProps {
  value: Date;
  color: string;
  inputStyle: object;
  accessibilityLabel: string;
  onPress: () => void;
  onWebChange: (d: Date) => void;
}

function TimePickerTrigger({
  value,
  color,
  inputStyle,
  accessibilityLabel,
  onPress,
  onWebChange,
}: TimePickerTriggerProps) {
  const isWeb = Platform.OS === "web";

  return (
    <TouchableOpacity
      style={[s.inputRow, inputStyle]}
      onPress={!isWeb ? onPress : undefined}
      activeOpacity={isWeb ? 1 : 0.7}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Feather
        name="clock"
        size={15}
        color={color}
        style={s.leadingIcon}
        importantForAccessibility="no"
      />
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={1.2}
        style={s.pickerText}
      >
        {formatDateTo12hTime(value)}
      </Text>

      {isWeb &&
        createElement("input", {
          type: "time",
          value: toHHMM(value),
          onChange: (e: { target?: { value?: string } }) => {
            if (!e?.target?.value) return;
            const [h, m] = e.target.value.split(":").map(Number);
            const d = new Date(value);
            d.setHours(h, m, 0, 0);
            onWebChange(d);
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
  );
}
