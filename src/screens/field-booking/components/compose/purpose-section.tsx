import React, { memo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { FIELD_LIMITS } from "@/features/field-booking/field-logic";
import { FIELD_THEME, PURPOSE_SUGGESTIONS } from "../../constants";

interface PurposeSectionProps {
  purpose: string;
  onChangePurpose: (text: string) => void;
}

export const PurposeSection = memo(function PurposeSection({
  purpose,
  onChangePurpose,
}: PurposeSectionProps) {
  return (
    <View style={styles.formSection}>
      <View style={styles.labelRow}>
        <Text style={styles.sectionLabel}>EVENT PURPOSE / MATCH NAME</Text>
        <Text style={styles.charCount}>
          {purpose.length}/{FIELD_LIMITS.purposeMax}
        </Text>
      </View>

      <View style={styles.inputWrapper}>
        <Feather
          name="award"
          size={18}
          color={FIELD_THEME.slate}
          style={styles.inputIcon}
        />
        <TextInput
          style={styles.textInput}
          value={purpose}
          onChangeText={onChangePurpose}
          maxLength={FIELD_LIMITS.purposeMax}
          placeholder="e.g. CSE Dept Cricket Final"
          placeholderTextColor={FIELD_THEME.slateLight}
          accessible={true}
          accessibilityLabel="Event Purpose or Match Name"
        />
      </View>

      <View style={styles.presetChipsWrapper}>
        <Text style={styles.presetHeading}>Quick Select:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetScrollRow}
        >
          {PURPOSE_SUGGESTIONS.map((item) => {
            const isActive = purpose === item;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => onChangePurpose(item)}
                style={[styles.presetTag, isActive && styles.presetTagActive]}
                activeOpacity={0.7}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Select ${item}`}
              >
                <Text
                  style={[
                    styles.presetTagText,
                    isActive && styles.presetTagTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  formSection: {
    marginBottom: 22,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    letterSpacing: 0.5,
  },
  charCount: {
    fontSize: 11,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: FIELD_THEME.navy,
    padding: 0,
  },
  presetChipsWrapper: {
    marginTop: 10,
  },
  presetHeading: {
    fontSize: 11,
    color: FIELD_THEME.slate,
    marginBottom: 6,
    fontWeight: "600",
  },
  presetScrollRow: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 4,
  },
  presetTag: {
    minHeight: 38,
    justifyContent: "center",
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  presetTagActive: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
  },
  presetTagText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.navySecondary,
  },
  presetTagTextActive: {
    color: FIELD_THEME.white,
  },
});
