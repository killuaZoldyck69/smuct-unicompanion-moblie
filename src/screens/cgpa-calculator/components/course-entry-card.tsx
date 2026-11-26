import React, { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  CGPA_THEME,
  CGPA_TONE_STYLES,
  fontFamily,
} from "../constants";
import {
  COURSE_CODE_MAX_LENGTH,
  COURSE_TITLE_MAX_LENGTH,
  CourseEntry,
  CREDIT_LIMITS,
  formatCreditValue,
  GRADE_ENTRY_MAP,
  parseValidCredit,
  stepCourseCredit,
} from "../utils";

interface CourseEntryCardProps {
  course: CourseEntry;
  index: number;
  canDelete: boolean;
  onUpdate: (id: string, field: keyof CourseEntry, value: string) => void;
  onRemove: (id: string) => void;
  onOpenGradePicker: (id: string) => void;
}

export const CourseEntryCard = React.memo(function CourseEntryCard({
  course,
  index,
  canDelete,
  onUpdate,
  onRemove,
  onOpenGradePicker,
}: CourseEntryCardProps) {
  const titleInputRef = useRef<TextInput>(null);

  const numericCredit =
    parseValidCredit(course.credit) ?? CREDIT_LIMITS.defaultValue;
  const canDecrement = numericCredit > CREDIT_LIMITS.min;
  const canIncrement = numericCredit < CREDIT_LIMITS.max;

  const selectedGradeEntry = GRADE_ENTRY_MAP[course.grade];
  const selectedTone = selectedGradeEntry
    ? CGPA_TONE_STYLES[selectedGradeEntry.tone]
    : null;

  const handleDecrement = () => {
    if (!canDecrement) return;
    onUpdate(course.id, "credit", stepCourseCredit(course.credit, "decrement"));
  };

  const handleIncrement = () => {
    if (!canIncrement) return;
    onUpdate(course.id, "credit", stepCourseCredit(course.credit, "increment"));
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.indexCircle}>
          <Text maxFontSizeMultiplier={1.2} style={styles.indexNumber}>
            {index + 1}
          </Text>
        </View>

        <View style={styles.titleCol}>
          <TextInput
            style={styles.codeText}
            value={course.code}
            placeholder="Course Code (e.g. CSE2011)"
            placeholderTextColor={CGPA_THEME.subtleText}
            autoCapitalize="characters"
            maxLength={COURSE_CODE_MAX_LENGTH}
            returnKeyType="next"
            blurOnSubmit={false}
            onChangeText={(val) => onUpdate(course.id, "code", val)}
            onSubmitEditing={() => titleInputRef.current?.focus()}
            accessible={true}
            accessibilityLabel={`Course ${index + 1} code`}
          />
          <TextInput
            ref={titleInputRef}
            style={styles.nameText}
            value={course.title}
            placeholder="Course Title (e.g. Data Structure)"
            placeholderTextColor={CGPA_THEME.subtleText}
            maxLength={COURSE_TITLE_MAX_LENGTH}
            returnKeyType="done"
            onChangeText={(val) => onUpdate(course.id, "title", val)}
            accessible={true}
            accessibilityLabel={`Course ${index + 1} name`}
          />
        </View>

        {canDelete && (
          <Pressable
            onPress={() => onRemove(course.id)}
            hitSlop={6}
            android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
            style={({ pressed }) => [
              styles.deleteCircle,
              pressed && styles.pressed,
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Remove course ${index + 1}`}
          >
            <Feather name="trash-2" size={16} color={CGPA_THEME.redDeep} />
          </Pressable>
        )}
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.controlCol}>
          <Text maxFontSizeMultiplier={1.25} style={styles.controlLabel}>
            Credits
          </Text>
          <View style={styles.stepperContainer}>
            <Pressable
              onPress={handleDecrement}
              disabled={!canDecrement}
              hitSlop={6}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.stepperBtn,
                !canDecrement && styles.stepperBtnDisabled,
                pressed && canDecrement && styles.pressed,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canDecrement }}
              accessibilityLabel={`Decrease credit for course ${index + 1}`}
            >
              <Feather
                name="minus"
                size={15}
                color={
                  canDecrement ? CGPA_THEME.neutralText : CGPA_THEME.mutedText
                }
              />
            </Pressable>

            <Text maxFontSizeMultiplier={1.25} style={styles.stepperValue}>
              {formatCreditValue(course.credit)}
            </Text>

            <Pressable
              onPress={handleIncrement}
              disabled={!canIncrement}
              hitSlop={6}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.stepperBtn,
                !canIncrement && styles.stepperBtnDisabled,
                pressed && canIncrement && styles.pressed,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canIncrement }}
              accessibilityLabel={`Increase credit for course ${index + 1}`}
            >
              <Feather
                name="plus"
                size={15}
                color={
                  canIncrement ? CGPA_THEME.neutralText : CGPA_THEME.mutedText
                }
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.controlCol}>
          <Text maxFontSizeMultiplier={1.25} style={styles.controlLabel}>
            Expected Grade
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.dropdownBox,
              selectedTone && {
                backgroundColor: selectedTone.surface,
                borderColor: selectedTone.border,
              },
              pressed && styles.pressed,
            ]}
            onPress={() => onOpenGradePicker(course.id)}
            android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Select expected grade for course ${index + 1}. Current: ${
              course.grade || "None selected"
            }`}
          >
            <Text
              maxFontSizeMultiplier={1.25}
              numberOfLines={1}
              style={[
                styles.dropdownText,
                selectedTone
                  ? { color: selectedTone.text }
                  : styles.dropdownPlaceholder,
              ]}
            >
              {course.grade || "Select"}
            </Text>
            <Feather
              name="chevron-down"
              size={16}
              color={selectedTone ? selectedTone.text : CGPA_THEME.subtleText}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: CGPA_THEME.white,
    borderRadius: CGPA_THEME.innerCardRadius,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    ...CGPA_THEME.shadow,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  indexCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CGPA_THEME.primaryBlueTint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  indexNumber: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: CGPA_THEME.primaryBlueDark,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    gap: 2,
  },
  codeText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: CGPA_THEME.neutralText,
    minHeight: 34,
    paddingVertical: 6,
    paddingHorizontal: 0,
    margin: 0,
    includeFontPadding: false,
  },
  nameText: {
    fontFamily,
    fontSize: 13,
    color: CGPA_THEME.subtleText,
    minHeight: 34,
    paddingVertical: 6,
    paddingHorizontal: 0,
    margin: 0,
    includeFontPadding: false,
  },
  deleteCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CGPA_THEME.redTint,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
    overflow: "hidden",
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  controlCol: {
    flex: 1,
  },
  controlLabel: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: CGPA_THEME.subtleText,
    marginBottom: 6,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 4,
  },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  stepperBtnDisabled: {
    opacity: 0.45,
  },
  stepperValue: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: CGPA_THEME.neutralText,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  dropdownBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  dropdownText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
    includeFontPadding: false,
  },
  dropdownPlaceholder: {
    color: CGPA_THEME.subtleText,
    fontWeight: "500",
  },
  pressed: {
    opacity: 0.8,
  },
});
