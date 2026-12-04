import React from "react";
import {
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";

import {
  ADMIN_USERS_MAX_SKILL_LENGTH,
  fontFamily,
  titleFontFamily,
} from "../../../constants";
import { editModalStyles } from "./shared-styles";

interface StudentLeadershipAndSkillsSectionProps {
  isCR: boolean;
  onToggleCR: (val: boolean) => void;
  skills: string[];
  newSkillInput: string;
  onChangeNewSkillInput: (val: string) => void;
  onAddSkill: () => void;
  onRemoveSkill: (skill: string) => void;
  isSaving: boolean;
}

export const StudentLeadershipAndSkillsSection = React.memo(
  ({
    isCR,
    onToggleCR,
    skills,
    newSkillInput,
    onChangeNewSkillInput,
    onAddSkill,
    onRemoveSkill,
    isSaving,
  }: StudentLeadershipAndSkillsSectionProps) => {
    return (
      <>
        <View style={editModalStyles.card}>
          <View style={editModalStyles.cardHeader}>
            <View style={localStyles.sectionIconBoxGold}>
              <Ionicons name="ribbon" size={14} color="#B45309" />
            </View>
            <Text style={editModalStyles.cardTitle}>CLASS LEADERSHIP</Text>
          </View>

          <View style={localStyles.switchRowCard}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={localStyles.switchTitle}>
                Class Representative (CR)
              </Text>
              <Text style={localStyles.switchDescription}>
                Designate this student as a Class Representative with
                leadership badge and privileges.
              </Text>
            </View>
            <Switch
              value={isCR}
              onValueChange={onToggleCR}
              disabled={isSaving}
              trackColor={{ false: "#E2E8F0", true: "#FEF08A" }}
              thumbColor={isCR ? "#D97706" : "#FFFFFF"}
            />
          </View>
        </View>

        <View style={editModalStyles.card}>
          <View style={editModalStyles.cardHeader}>
            <View style={localStyles.sectionIconBoxPurple}>
              <Feather name="code" size={13} color="#7C3AED" />
            </View>
            <Text style={editModalStyles.cardTitle}>SKILLS & INTERESTS</Text>
          </View>

          <View style={editModalStyles.chipsRow}>
            {skills.map((skill) => (
              <View key={skill} style={localStyles.skillTag}>
                <Text style={localStyles.skillTagText}>{skill}</Text>
                <TouchableOpacity
                  onPress={() => onRemoveSkill(skill)}
                  style={localStyles.skillTagRemove}
                  disabled={isSaving}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${skill}`}
                >
                  <Feather name="x" size={12} color="#7C3AED" />
                </TouchableOpacity>
              </View>
            ))}
            {skills.length === 0 && (
              <Text style={localStyles.emptySkillsText}>
                No skills added yet. Add relevant competencies below.
              </Text>
            )}
          </View>

          <View style={localStyles.addSkillRow}>
            <TextInput
              style={[editModalStyles.input, { flex: 1, marginRight: 8 }]}
              value={newSkillInput}
              onChangeText={onChangeNewSkillInput}
              placeholder="e.g. React Native, Python, UI Design"
              placeholderTextColor="#94A3B8"
              onSubmitEditing={onAddSkill}
              returnKeyType="done"
              maxLength={ADMIN_USERS_MAX_SKILL_LENGTH}
              editable={!isSaving}
            />
            <TouchableOpacity
              onPress={onAddSkill}
              style={localStyles.addSkillBtn}
              disabled={isSaving}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel="Add skill"
              activeOpacity={0.7}
            >
              <Feather name="plus" size={14} color="#FFFFFF" />
              <Text style={localStyles.addSkillBtnText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  },
);

const localStyles = StyleSheet.create({
  sectionIconBoxGold: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FEF08A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sectionIconBoxPurple: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#F5F3FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  switchRowCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 12,
    padding: 12,
  },
  switchTitle: {
    fontFamily: titleFontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: "#92400E",
    marginBottom: 2,
  },
  switchDescription: {
    fontFamily,
    fontSize: 11,
    color: "#B45309",
    lineHeight: 15,
  },
  skillTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F3FF",
    borderWidth: 1,
    borderColor: "#DDD6FE",
    borderRadius: 8,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 6,
  },
  skillTagText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: "#6D28D9",
  },
  skillTagRemove: {
    padding: 2,
  },
  emptySkillsText: {
    fontFamily,
    fontSize: 12,
    color: "#64748B",
    fontStyle: "italic",
    paddingVertical: 4,
  },
  addSkillRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  addSkillBtn: {
    backgroundColor: "#7C3AED",
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
  },
  addSkillBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
