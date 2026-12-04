import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";

import {
  ADMIN_USERS_MAX_BATCH_LENGTH,
  ADMIN_USERS_MAX_SECTION_LENGTH,
  ADMIN_USERS_MAX_STUDENT_ID_LENGTH,
  ADMIN_USERS_MAX_TERM_LENGTH,
  fontFamily,
  titleFontFamily,
} from "../../../constants";
import { getSemesterOrdinalSuffix } from "../../../utils";
import { editModalStyles } from "./shared-styles";
import { StudentSelectorKind } from "./useEditStudentProfileForm";

const SEMESTER_ROWS = [
  [1, 2, 3, 4, 5, 6],
  [7, 8, 9, 10, 11, 12],
] as const;

interface StudentAcademicSectionProps {
  studentId: string;
  onChangeStudentId: (val: string) => void;
  program: string;
  faculty: string;
  department: string;
  onOpenSelector: (selector: StudentSelectorKind) => void;
  batch: string;
  onChangeBatch: (val: string) => void;
  section: string;
  onChangeSection: (val: string) => void;
  currentSemester: number;
  onSelectSemester: (sem: number) => void;
  currentTerm: string;
  onChangeCurrentTerm: (val: string) => void;
  isSaving: boolean;
}

export const StudentAcademicSection = React.memo(
  ({
    studentId,
    onChangeStudentId,
    program,
    faculty,
    department,
    onOpenSelector,
    batch,
    onChangeBatch,
    section,
    onChangeSection,
    currentSemester,
    onSelectSemester,
    currentTerm,
    onChangeCurrentTerm,
    isSaving,
  }: StudentAcademicSectionProps) => {
    const selectors: Array<{
      kind: StudentSelectorKind;
      label: string;
      value: string;
      placeholder: string;
    }> = [
      {
        kind: "program",
        label: "Academic Program",
        value: program,
        placeholder: "Select Academic Program",
      },
      {
        kind: "faculty",
        label: "Faculty *",
        value: faculty,
        placeholder: "Select Faculty",
      },
      {
        kind: "department",
        label: "Department *",
        value: department,
        placeholder: "Select Department",
      },
    ];

    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View style={localStyles.sectionIconBoxAmber}>
            <Ionicons name="school" size={13} color="#D97706" />
          </View>
          <Text style={editModalStyles.cardTitle}>
            ACADEMIC PROGRAM & AFFILIATION
          </Text>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>Student ID *</Text>
          <View style={editModalStyles.inputWithIcon}>
            <Feather
              name="hash"
              size={15}
              color="#D97706"
              style={editModalStyles.inputIcon}
            />
            <TextInput
              style={editModalStyles.inputInner}
              value={studentId}
              onChangeText={onChangeStudentId}
              placeholder="e.g. 212071001"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              autoCorrect={false}
              maxLength={ADMIN_USERS_MAX_STUDENT_ID_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        {selectors.map((sel) => (
          <View key={sel.kind} style={editModalStyles.fieldGroup}>
            <Text style={editModalStyles.fieldLabel}>{sel.label}</Text>
            <TouchableOpacity
              style={localStyles.selectorBtn}
              onPress={() => onOpenSelector(sel.kind)}
              disabled={isSaving}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Select ${sel.label.replace(" *", "").toLowerCase()}, current: ${sel.value || "None"}`}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    localStyles.selectorBtnText,
                    !sel.value && localStyles.selectorBtnPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {sel.value || sel.placeholder}
                </Text>
              </View>
              <Feather name="chevron-down" size={16} color="#64748B" />
            </TouchableOpacity>
          </View>
        ))}

        <View style={editModalStyles.twoColRow}>
          <View style={[editModalStyles.fieldGroup, { flex: 1 }]}>
            <Text style={editModalStyles.fieldLabel}>Batch</Text>
            <TextInput
              style={editModalStyles.input}
              value={batch}
              onChangeText={onChangeBatch}
              placeholder="e.g. 21"
              placeholderTextColor="#94A3B8"
              autoCorrect={false}
              maxLength={ADMIN_USERS_MAX_BATCH_LENGTH}
              editable={!isSaving}
            />
          </View>

          <View style={[editModalStyles.fieldGroup, { flex: 1 }]}>
            <Text style={editModalStyles.fieldLabel}>Section</Text>
            <TextInput
              style={editModalStyles.input}
              value={section}
              onChangeText={onChangeSection}
              placeholder="e.g. A"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={ADMIN_USERS_MAX_SECTION_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <View style={editModalStyles.fieldLabelRow}>
            <Text style={editModalStyles.fieldLabel}>Current Semester</Text>
            <View style={localStyles.semesterBadgeRow}>
              <Text style={localStyles.semesterBadgeNumber}>
                {currentSemester}
              </Text>
              <Text style={localStyles.semesterBadgeSuperscript}>
                {getSemesterOrdinalSuffix(currentSemester)}
              </Text>
              <Text style={localStyles.semesterBadgeWord}> Semester</Text>
            </View>
          </View>
          <View style={localStyles.semesterGrid}>
            {SEMESTER_ROWS.map((row) => (
              <View key={row[0]} style={localStyles.semesterRow}>
                {row.map((sem) => {
                  const isSelected = currentSemester === sem;
                  return (
                    <TouchableOpacity
                      key={sem}
                      onPress={() => onSelectSemester(sem)}
                      disabled={isSaving}
                      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                      style={[
                        localStyles.semesterPill,
                        isSelected && localStyles.semesterPillActive,
                      ]}
                      activeOpacity={0.7}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Semester ${sem}`}
                    >
                      <Text
                        style={[
                          localStyles.semesterPillText,
                          isSelected && localStyles.semesterPillTextActive,
                        ]}
                      >
                        {sem}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>
            Current Term / Academic Session
          </Text>
          <TextInput
            style={editModalStyles.input}
            value={currentTerm}
            onChangeText={onChangeCurrentTerm}
            placeholder="e.g. Spring 2026, Fall 2026"
            placeholderTextColor="#94A3B8"
            maxLength={ADMIN_USERS_MAX_TERM_LENGTH}
            editable={!isSaving}
          />
        </View>
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  sectionIconBoxAmber: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  selectorBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  selectorBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0F172A",
  },
  selectorBtnPlaceholder: {
    fontFamily,
    fontWeight: "400",
    color: "#94A3B8",
  },
  semesterBadgeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  semesterBadgeNumber: {
    fontFamily: titleFontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: "#00875A",
    includeFontPadding: false,
    lineHeight: 14,
  },
  semesterBadgeSuperscript: {
    fontFamily,
    fontSize: 8.5,
    fontWeight: "800",
    color: "#00875A",
    includeFontPadding: false,
    lineHeight: 10,
    marginTop: -1,
    marginLeft: 0.5,
  },
  semesterBadgeWord: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: "#00875A",
    includeFontPadding: false,
    lineHeight: 14,
    marginLeft: 2,
  },
  semesterGrid: {
    gap: 7,
  },
  semesterRow: {
    flexDirection: "row",
    gap: 6,
  },
  semesterPill: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  semesterPillActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#059669",
    borderWidth: 1.8,
  },
  semesterPillText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: "#64748B",
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  semesterPillTextActive: {
    fontFamily,
    color: "#059669",
    fontWeight: "800",
  },
});
