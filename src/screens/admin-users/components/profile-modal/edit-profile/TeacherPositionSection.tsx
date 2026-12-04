import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";

import { TEACHER_ADMIN_ROLE_OPTIONS, fontFamily } from "../../../constants";
import { editModalStyles } from "./shared-styles";

interface TeacherPositionSectionProps {
  designation: string;
  administrativeRole: string | null;
  onSelectAdminRole: (role: string | null) => void;
  faculty: string;
  department: string;
  advisoryBatch: string;
  onChangeAdvisoryBatch: (val: string) => void;
  onPressDesignation: () => void;
  onPressFaculty: () => void;
  onPressDepartment: () => void;
  isSaving: boolean;
}

export const TeacherPositionSection = React.memo(
  ({
    designation,
    administrativeRole,
    onSelectAdminRole,
    faculty,
    department,
    advisoryBatch,
    onChangeAdvisoryBatch,
    onPressDesignation,
    onPressFaculty,
    onPressDepartment,
    isSaving,
  }: TeacherPositionSectionProps) => {
    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View
            style={[
              editModalStyles.cardHeaderIcon,
              { backgroundColor: "#FEF3C7" },
            ]}
          >
            <Ionicons name="school-outline" size={16} color="#B45309" />
          </View>
          <Text style={[editModalStyles.cardTitle, { color: "#92400E" }]}>
            ACADEMIC POSITION & LEADERSHIP
          </Text>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>
            Academic Designation{" "}
            <Text style={editModalStyles.requiredAsterisk}>*</Text>
          </Text>
          <TouchableOpacity
            style={localStyles.selectorWrapper}
            onPress={onPressDesignation}
            disabled={isSaving}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Select Academic Designation, current: ${designation || "None"}`}
            activeOpacity={0.7}
          >
            <Feather
              name="award"
              size={18}
              color="#D97706"
              style={localStyles.fieldIcon}
            />
            <Text
              style={[
                localStyles.selectorText,
                !designation && localStyles.placeholderText,
              ]}
              numberOfLines={1}
            >
              {designation || "Select Designation"}
            </Text>
            <Feather name="chevron-down" size={18} color="#D97706" />
          </TouchableOpacity>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <View style={editModalStyles.fieldLabelRow}>
            <Text style={editModalStyles.fieldLabel}>
              Administrative Leadership Role
            </Text>
            {Boolean(administrativeRole) && (
              <TouchableOpacity
                onPress={() => onSelectAdminRole(null)}
                disabled={isSaving}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Clear leadership role"
              >
                <Text style={editModalStyles.clearBadgeText}>None</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={editModalStyles.chipsRow}>
            {TEACHER_ADMIN_ROLE_OPTIONS.map((item) => {
              const isSelected =
                (item.value === null && !administrativeRole) ||
                (item.value !== null && administrativeRole === item.value);

              return (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    editModalStyles.chip,
                    isSelected && localStyles.chipRoleSelected,
                  ]}
                  disabled={isSaving}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Leadership role ${item.value ?? "None"}`}
                  activeOpacity={0.8}
                  onPress={() => onSelectAdminRole(item.value)}
                >
                  <Text
                    style={[
                      editModalStyles.chipText,
                      isSelected && localStyles.chipRoleTextSelected,
                    ]}
                  >
                    {item.value ? item.value : "None"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>
            Faculty Division{" "}
            <Text style={editModalStyles.requiredAsterisk}>*</Text>
          </Text>
          <TouchableOpacity
            style={localStyles.selectorWrapper}
            onPress={onPressFaculty}
            disabled={isSaving}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Select Faculty Division, current: ${faculty || "None"}`}
            activeOpacity={0.7}
          >
            <Feather
              name="book"
              size={18}
              color="#D97706"
              style={localStyles.fieldIcon}
            />
            <Text
              style={[
                localStyles.selectorText,
                !faculty && localStyles.placeholderText,
              ]}
              numberOfLines={1}
            >
              {faculty || "Select Faculty"}
            </Text>
            <Feather name="chevron-down" size={18} color="#D97706" />
          </TouchableOpacity>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>
            Department <Text style={editModalStyles.requiredAsterisk}>*</Text>
          </Text>
          <TouchableOpacity
            style={[
              localStyles.selectorWrapper,
              !faculty && localStyles.selectorWrapperDisabled,
            ]}
            onPress={onPressDepartment}
            disabled={isSaving}
            activeOpacity={faculty ? 0.7 : 0.9}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Select Department, current: ${department || "None"}`}
          >
            <Feather
              name="home"
              size={18}
              color={faculty ? "#D97706" : "#64748B"}
              style={localStyles.fieldIcon}
            />
            <Text
              style={[
                localStyles.selectorText,
                !department && localStyles.placeholderText,
                !faculty && localStyles.disabledText,
              ]}
              numberOfLines={1}
            >
              {department ||
                (faculty ? "Select Department" : "Select Faculty first")}
            </Text>
            <Feather
              name="chevron-down"
              size={18}
              color={faculty ? "#D97706" : "#64748B"}
            />
          </TouchableOpacity>
          {!faculty && (
            <View style={localStyles.helperRow}>
              <Feather name="info" size={13} color="#B45309" />
              <Text style={localStyles.helperText}>
                Please select a faculty first to choose a department
              </Text>
            </View>
          )}
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>Advisory Batch</Text>
          <TextInput
            style={editModalStyles.input}
            value={advisoryBatch}
            onChangeText={onChangeAdvisoryBatch}
            placeholder="e.g. 30"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
            autoCorrect={false}
            maxLength={5}
            editable={!isSaving}
          />
        </View>
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  selectorWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#FDE68A",
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 14,
  },
  selectorWrapperDisabled: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
    opacity: 0.8,
  },
  fieldIcon: {
    marginRight: 10,
  },
  selectorText: {
    fontFamily,
    flex: 1,
    fontSize: 14.5,
    fontWeight: "500",
    color: "#0F172A",
  },
  placeholderText: {
    fontFamily,
    color: "#94A3B8",
    fontWeight: "400",
  },
  disabledText: {
    fontFamily,
    color: "#94A3B8",
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    marginLeft: 2,
  },
  helperText: {
    fontFamily,
    fontSize: 12,
    color: "#B45309",
    fontWeight: "500",
  },
  chipRoleSelected: {
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
  },
  chipRoleTextSelected: {
    fontFamily,
    color: "#B45309",
    fontWeight: "700",
  },
});
