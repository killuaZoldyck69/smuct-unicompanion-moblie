import React, { useState } from "react";
import { Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  BENTO_THEME,
  DepartmentPickerModal,
  resolveCanonicalDepartmentName,
} from "@/screens/hubs/components/create-hub";
import { colors } from "@/theme/colors";
import { editHubStyles as s } from "../styles";
import type { EditHubFormState } from "../types";

interface Props {
  form: EditHubFormState;
  onFieldChange: (key: keyof EditHubFormState, value: string) => void;
  onOpenDepartmentPicker?: () => void;
}

export function CohortTermSection({
  form,
  onFieldChange,
  onOpenDepartmentPicker,
}: Props) {
  const { width } = useWindowDimensions();
  const isCompact = width < 380;
  const [isDepartmentPickerOpen, setIsDepartmentPickerOpen] = useState(false);
  const resolvedDepartment = resolveCanonicalDepartmentName(form.department);

  return (
    <View style={[s.bentoCard, s.mintBentoCard]}>
      <View style={s.cardHeaderRow}>
        <View
          style={[
            s.cardHeaderIcon,
            { backgroundColor: BENTO_THEME.mintHeaderBg },
          ]}
        >
          <Feather name="users" size={16} color={BENTO_THEME.mintIcon} />
        </View>
        <View style={s.cardHeaderTextGroup}>
          <Text style={s.cardHeaderTitle}>Cohort &amp; Term</Text>
          <Text style={[s.cardHeaderSub, { color: BENTO_THEME.mintSub }]}>
            Department, batch, section &amp; term
          </Text>
        </View>
        <View
          style={[s.statusBadge, { backgroundColor: BENTO_THEME.mintHeaderBg }]}
        >
          <Text style={[s.statusBadgeText, { color: BENTO_THEME.mintIcon }]}>
            REQUIRED
          </Text>
        </View>
      </View>

      <View style={s.inputGroup}>
        <Text style={[s.inputLabel, { color: BENTO_THEME.mintLabel }]}>
          DEPARTMENT
        </Text>
        <Pressable
          style={({ pressed }) => [
            s.inputRow,
            s.mintInputRow,
            pressed && s.pressedOpacity,
          ]}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          onPress={
            onOpenDepartmentPicker ?? (() => setIsDepartmentPickerOpen(true))
          }
          accessible
          accessibilityRole="button"
          accessibilityLabel={
            resolvedDepartment
              ? `Selected department: ${resolvedDepartment}`
              : "Select Department"
          }
        >
          <Feather
            name="briefcase"
            size={15}
            color={BENTO_THEME.mintIcon}
            style={s.leadingIcon}
            importantForAccessibility="no"
          />
          <Text
            style={[
              s.pickerText,
              !resolvedDepartment && s.pickerPlaceholderText,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {resolvedDepartment || "Select Department"}
          </Text>
          <Feather
            name="chevron-down"
            size={16}
            color={BENTO_THEME.mintIcon}
            importantForAccessibility="no"
          />
        </Pressable>
      </View>

      <View style={[s.grid, isCompact && s.gridStacked]}>
        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.mintLabel }]}>
            BATCH
          </Text>
          <View style={[s.inputRow, s.mintInputRow]}>
            <Feather
              name="hash"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={s.leadingIcon}
            />
            <TextInput
              style={s.textInput}
              value={form.batch}
              onChangeText={(v) => onFieldChange("batch", v)}
              placeholder="e.g. 37"
              placeholderTextColor={BENTO_THEME.slateLight}
              maxLength={20}
              accessible
              accessibilityLabel="Batch number"
            />
          </View>
        </View>

        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.mintLabel }]}>
            SECTION
          </Text>
          <View style={[s.inputRow, s.mintInputRow]}>
            <Feather
              name="layers"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={s.leadingIcon}
            />
            <TextInput
              style={s.textInput}
              value={form.section}
              onChangeText={(v) => onFieldChange("section", v)}
              onBlur={() => onFieldChange("section", form.section.trim())}
              placeholder="e.g. A or 6B"
              placeholderTextColor={BENTO_THEME.slateLight}
              autoCapitalize="characters"
              maxLength={16}
              accessible
              accessibilityLabel="Section"
            />
          </View>
        </View>
      </View>

      <View style={[s.grid, isCompact && s.gridStacked]}>
        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.mintLabel }]}>
            SEMESTER
          </Text>
          <View style={[s.inputRow, s.mintInputRow]}>
            <Feather
              name="calendar"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={s.leadingIcon}
            />
            <TextInput
              style={s.textInput}
              value={form.semesterNumber}
              onChangeText={(v) => onFieldChange("semesterNumber", v)}
              placeholder="e.g. 6"
              placeholderTextColor={BENTO_THEME.slateLight}
              keyboardType="number-pad"
              maxLength={2}
              accessible
              accessibilityLabel="Semester number"
            />
          </View>
        </View>

        <View style={[s.gridItem, isCompact && s.gridItemStacked]}>
          <Text style={[s.inputLabel, { color: BENTO_THEME.mintLabel }]}>
            ACADEMIC TERM / OFFER
          </Text>
          <View style={[s.inputRow, s.mintInputRow]}>
            <Feather
              name="clock"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={s.leadingIcon}
            />
            <TextInput
              style={s.textInput}
              value={form.termOffer}
              onChangeText={(v) => onFieldChange("termOffer", v)}
              onBlur={() => onFieldChange("termOffer", form.termOffer.trim())}
              placeholder="e.g. Spring 2026"
              placeholderTextColor={BENTO_THEME.slateLight}
              autoCapitalize="words"
              maxLength={40}
              accessible
              accessibilityLabel="Academic term offer"
            />
          </View>
        </View>
      </View>

      {!onOpenDepartmentPicker && (
        <DepartmentPickerModal
          visible={isDepartmentPickerOpen}
          selectedDepartment={form.department}
          onSelectDepartment={(dept) => onFieldChange("department", dept)}
          onClose={() => setIsDepartmentPickerOpen(false)}
        />
      )}
    </View>
  );
}
