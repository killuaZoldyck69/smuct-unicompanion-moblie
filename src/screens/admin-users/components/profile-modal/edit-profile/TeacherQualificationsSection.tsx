import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather, FontAwesome5 } from "@expo/vector-icons";

import {
  ADMIN_USERS_MAX_DEGREE_LENGTH,
  ADMIN_USERS_MAX_INSTITUTION_LENGTH,
  fontFamily,
  titleFontFamily,
} from "../../../constants";
import { editModalStyles } from "./shared-styles";
import { EditableQualification } from "./teacher-profile-helpers";

interface TeacherQualificationsSectionProps {
  qualifications: EditableQualification[];
  isAddingQual: boolean;
  onToggleAddingQual: () => void;
  onCancelAddingQual: () => void;
  newQualDegree: string;
  onChangeNewQualDegree: (val: string) => void;
  newQualField: string;
  onChangeNewQualField: (val: string) => void;
  newQualInstitution: string;
  onChangeNewQualInstitution: (val: string) => void;
  onAddQualification: () => void;
  onRemoveQualification: (id: string) => void;
  isSaving: boolean;
}

export const TeacherQualificationsSection = React.memo(
  ({
    qualifications,
    isAddingQual,
    onToggleAddingQual,
    onCancelAddingQual,
    newQualDegree,
    onChangeNewQualDegree,
    newQualField,
    onChangeNewQualField,
    newQualInstitution,
    onChangeNewQualInstitution,
    onAddQualification,
    onRemoveQualification,
    isSaving,
  }: TeacherQualificationsSectionProps) => {
    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View
            style={[
              editModalStyles.cardHeaderIcon,
              { backgroundColor: "#EDE9FE" },
            ]}
          >
            <FontAwesome5 name="graduation-cap" size={13} color="#7C3AED" />
          </View>
          <View style={localStyles.headerTitleRow}>
            <Text style={[editModalStyles.cardTitle, { color: "#5B21B6" }]}>
              ACADEMIC QUALIFICATIONS
            </Text>
            <TouchableOpacity
              onPress={onToggleAddingQual}
              disabled={isSaving}
              style={localStyles.addQualHeaderBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                isAddingQual ? "Close qualification form" : "Add qualification"
              }
            >
              <Feather
                name={isAddingQual ? "minus" : "plus"}
                size={14}
                color="#6366F1"
              />
              <Text style={localStyles.addQualHeaderBtnText}>
                {isAddingQual ? "Close" : "Add"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {qualifications.map((qual, index) => {
          const heading =
            qual.field &&
            qual.degree &&
            qual.field.toLowerCase() !== qual.degree.toLowerCase()
              ? `${qual.degree} — ${qual.field}`
              : qual.degree || qual.field;
          return (
            <View key={qual.id || index} style={localStyles.qualItem}>
              <View style={localStyles.qualLeft}>
                <View style={localStyles.qualBullet}>
                  <FontAwesome5 name="graduation-cap" size={10} color="#7C3AED" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={localStyles.qualDegree}>{heading}</Text>
                  <Text style={localStyles.qualInst}>{qual.institution}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => onRemoveQualification(qual.id)}
                disabled={isSaving}
                style={localStyles.qualRemoveBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`Remove qualification ${heading}`}
              >
                <Feather name="trash-2" size={14} color="#EF4444" />
              </TouchableOpacity>
            </View>
          );
        })}

        {isAddingQual && (
          <View style={localStyles.addQualBox}>
            <Text style={localStyles.addQualTitle}>New Qualification</Text>
            <TextInput
              style={[editModalStyles.input, { marginBottom: 8 }]}
              value={newQualDegree}
              onChangeText={onChangeNewQualDegree}
              placeholder="Degree (e.g. M.Sc. in CSE)"
              placeholderTextColor="#94A3B8"
              maxLength={ADMIN_USERS_MAX_DEGREE_LENGTH}
              editable={!isSaving}
            />
            <TextInput
              style={[editModalStyles.input, { marginBottom: 8 }]}
              value={newQualField}
              onChangeText={onChangeNewQualField}
              placeholder="Field of Study (optional)"
              placeholderTextColor="#94A3B8"
              maxLength={150}
              editable={!isSaving}
            />
            <TextInput
              style={[editModalStyles.input, { marginBottom: 12 }]}
              value={newQualInstitution}
              onChangeText={onChangeNewQualInstitution}
              placeholder="Institution / University"
              placeholderTextColor="#94A3B8"
              maxLength={ADMIN_USERS_MAX_INSTITUTION_LENGTH}
              editable={!isSaving}
            />
            <View style={localStyles.addQualActions}>
              <TouchableOpacity
                onPress={onCancelAddingQual}
                style={localStyles.addQualCancelBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Cancel adding qualification"
              >
                <Text style={localStyles.addQualCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onAddQualification}
                style={localStyles.addQualSubmitBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Add qualification to list"
              >
                <Text style={localStyles.addQualSubmitText}>Add to List</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  headerTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addQualHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#EEF2FF",
  },
  addQualHeaderBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#6366F1",
  },
  qualItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FAF5FF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E9D5FF",
  },
  qualLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  qualBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  qualDegree: {
    fontFamily: titleFontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  qualInst: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: "#64748B",
  },
  qualRemoveBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: "#FEE2E2",
  },
  addQualBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  addQualTitle: {
    fontFamily: titleFontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 10,
  },
  addQualActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  addQualCancelBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  addQualCancelText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  addQualSubmitBtn: {
    backgroundColor: "#1E222B",
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  addQualSubmitText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
