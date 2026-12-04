import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ADMIN_USERS_MAX_EXPERTISE_LENGTH, fontFamily } from "../../../constants";
import { editModalStyles } from "./shared-styles";

interface TeacherExpertiseBlockProps {
  expertiseFields: string[];
  newExpertiseInput: string;
  onChangeNewExpertiseInput: (val: string) => void;
  onAddExpertise: () => void;
  onRemoveExpertise: (item: string) => void;
  isSaving: boolean;
}

export const TeacherExpertiseBlock = React.memo(
  ({
    expertiseFields,
    newExpertiseInput,
    onChangeNewExpertiseInput,
    onAddExpertise,
    onRemoveExpertise,
    isSaving,
  }: TeacherExpertiseBlockProps) => {
    return (
      <View style={editModalStyles.fieldGroup}>
        <Text style={editModalStyles.fieldLabel}>Areas of Expertise</Text>
        <View style={editModalStyles.chipsRow}>
          {expertiseFields.map((item) => (
            <View key={item} style={localStyles.tagChip}>
              <Text style={localStyles.tagChipText}>{item}</Text>
              <TouchableOpacity
                onPress={() => onRemoveExpertise(item)}
                disabled={isSaving}
                style={localStyles.tagChipRemove}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={`Remove expertise ${item}`}
              >
                <Feather name="x" size={12} color="#7C3AED" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
        <View style={[editModalStyles.inputWithIcon, { marginTop: 8 }]}>
          <Feather
            name="plus"
            size={16}
            color="#64748B"
            style={editModalStyles.inputIcon}
          />
          <TextInput
            style={editModalStyles.inputInner}
            value={newExpertiseInput}
            onChangeText={onChangeNewExpertiseInput}
            placeholder="Add area (e.g. AI, Cyber Security)..."
            placeholderTextColor="#94A3B8"
            onSubmitEditing={onAddExpertise}
            returnKeyType="done"
            maxLength={ADMIN_USERS_MAX_EXPERTISE_LENGTH}
            editable={!isSaving}
          />
          {Boolean(newExpertiseInput.trim()) && (
            <TouchableOpacity
              onPress={onAddExpertise}
              disabled={isSaving}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={localStyles.tagAddBtn}
              accessibilityRole="button"
              accessibilityLabel="Add expertise field"
            >
              <Text style={localStyles.tagAddBtnText}>Add</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F3FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    borderRadius: 14,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 6,
  },
  tagChipText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: "#6D28D9",
  },
  tagChipRemove: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
  },
  tagAddBtn: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 6,
  },
  tagAddBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
