import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import {
  ADMIN_USERS_MAX_NAME_LENGTH,
  ADMIN_USERS_MAX_PHONE_LENGTH,
  BLOOD_GROUP_OPTIONS,
  fontFamily,
} from "../../../constants";
import { editModalStyles } from "./shared-styles";

interface PersonalContactSectionProps {
  sectionTitle: string;
  headerIcon: React.ReactNode;
  headerIconBg: string;
  name: string;
  onChangeName: (val: string) => void;
  namePlaceholder: string;
  phoneNumber: string;
  onChangePhone: (val: string) => void;
  bloodGroup: string | null;
  onSelectBloodGroup: (bg: string | null) => void;
  accentTheme: "emerald" | "rose";
  isSaving: boolean;
}

export const PersonalContactSection = React.memo(
  ({
    sectionTitle,
    headerIcon,
    headerIconBg,
    name,
    onChangeName,
    namePlaceholder,
    phoneNumber,
    onChangePhone,
    bloodGroup,
    onSelectBloodGroup,
    accentTheme,
    isSaving,
  }: PersonalContactSectionProps) => {
    const chipSelectedStyle =
      accentTheme === "emerald"
        ? localStyles.chipEmeraldSelected
        : localStyles.chipRoseSelected;
    const chipTextSelectedStyle =
      accentTheme === "emerald"
        ? localStyles.chipEmeraldTextSelected
        : localStyles.chipRoseTextSelected;

    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View
            style={[
              editModalStyles.cardHeaderIcon,
              { backgroundColor: headerIconBg },
            ]}
          >
            {headerIcon}
          </View>
          <Text style={editModalStyles.cardTitle}>{sectionTitle}</Text>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>Full Name *</Text>
          <TextInput
            style={editModalStyles.input}
            value={name}
            onChangeText={onChangeName}
            placeholder={namePlaceholder}
            placeholderTextColor="#94A3B8"
            autoCapitalize="words"
            maxLength={ADMIN_USERS_MAX_NAME_LENGTH}
            editable={!isSaving}
          />
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>Phone Number</Text>
          <View style={editModalStyles.inputWithIcon}>
            <Feather
              name="phone"
              size={15}
              color="#64748B"
              style={editModalStyles.inputIcon}
            />
            <TextInput
              style={editModalStyles.inputInner}
              value={phoneNumber}
              onChangeText={onChangePhone}
              placeholder="+880 1XXXXXXXXX"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              maxLength={ADMIN_USERS_MAX_PHONE_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <View style={editModalStyles.fieldLabelRow}>
            <Text style={editModalStyles.fieldLabel}>Blood Group</Text>
            {Boolean(bloodGroup) && (
              <TouchableOpacity
                onPress={() => onSelectBloodGroup(null)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                disabled={isSaving}
                accessibilityRole="button"
                accessibilityLabel="Clear blood group"
              >
                <Text style={editModalStyles.clearBadgeText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={editModalStyles.chipsRow}>
            {BLOOD_GROUP_OPTIONS.map((bg) => {
              const isSelected = bloodGroup === bg;
              return (
                <TouchableOpacity
                  key={bg}
                  onPress={() => onSelectBloodGroup(isSelected ? null : bg)}
                  disabled={isSaving}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Blood group ${bg}`}
                  style={[
                    editModalStyles.chip,
                    isSelected && chipSelectedStyle,
                  ]}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      editModalStyles.chipText,
                      isSelected && chipTextSelectedStyle,
                    ]}
                  >
                    {bg}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  chipEmeraldSelected: {
    backgroundColor: "#ECFDF5",
    borderColor: "#10B981",
  },
  chipEmeraldTextSelected: {
    fontFamily,
    color: "#047857",
    fontWeight: "700",
  },
  chipRoseSelected: {
    backgroundColor: "#FFF1F2",
    borderColor: "#F43F5E",
  },
  chipRoseTextSelected: {
    fontFamily,
    color: "#E11D48",
    fontWeight: "700",
  },
});
