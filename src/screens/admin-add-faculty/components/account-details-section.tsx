import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  FACULTY_COLORS,
  MAX_PASSWORD_LENGTH,
  fontFamily,
  titleFontFamily,
} from "../constants";
import { AddFacultyFormData } from "../types";

interface AccountDetailsSectionProps {
  formData: AddFacultyFormData;
  updateField: <K extends keyof AddFacultyFormData>(
    field: K,
    value: AddFacultyFormData[K],
  ) => void;
  showPassword: boolean;
  setShowPassword: (show: boolean | ((prev: boolean) => boolean)) => void;
  onCopyPassword?: () => void;
}

export const AccountDetailsSection = React.memo(function AccountDetailsSection({
  formData,
  updateField,
  showPassword,
  setShowPassword,
  onCopyPassword,
}: AccountDetailsSectionProps) {
  const [focusedField, setFocusedField] = useState<string | null>(null);

  return (
    <View style={styles.card}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.iconBox}>
            <Feather
              name="user"
              size={18}
              color={FACULTY_COLORS.accountIconColor}
            />
          </View>
          <Text style={styles.sectionTitle}>Account Details</Text>
        </View>

        <View style={styles.badge}>
          <Text maxFontSizeMultiplier={1.2} style={styles.badgeText}>
            REQUIRED
          </Text>
        </View>
      </View>

      {/* Field: Teacher ID (Long Integer) */}
      <View style={styles.fieldContainer}>
        <Text style={styles.fieldLabel}>
          Teacher ID <Text style={styles.requiredAsterisk}>*</Text>
        </Text>
        <View
          style={[
            styles.inputWrapper,
            focusedField === "teacherId" && styles.inputWrapperFocused,
          ]}
        >
          <Feather
            name="hash"
            size={18}
            color={
              focusedField === "teacherId"
                ? FACULTY_COLORS.accountIconColor
                : FACULTY_COLORS.textMuted
            }
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="e.g. 20240010123"
            placeholderTextColor={FACULTY_COLORS.textMuted}
            value={formData.teacherId}
            onChangeText={(text) => updateField("teacherId", text)}
            onFocus={() => setFocusedField("teacherId")}
            onBlur={() => setFocusedField(null)}
            keyboardType="numeric"
            maxLength={20}
            autoCapitalize="none"
            accessible={true}
            accessibilityLabel="Teacher ID"
          />
        </View>
      </View>

      {/* Field: Full Name (Auto-formats Title Case) */}
      <View style={styles.fieldContainer}>
        <Text style={styles.fieldLabel}>
          Full name <Text style={styles.requiredAsterisk}>*</Text>
        </Text>
        <View
          style={[
            styles.inputWrapper,
            focusedField === "name" && styles.inputWrapperFocused,
          ]}
        >
          <Feather
            name="user"
            size={18}
            color={
              focusedField === "name"
                ? FACULTY_COLORS.accountIconColor
                : FACULTY_COLORS.textMuted
            }
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="e.g. Dr. John Doe"
            placeholderTextColor={FACULTY_COLORS.textMuted}
            value={formData.name}
            onChangeText={(text) => updateField("name", text)}
            onFocus={() => setFocusedField("name")}
            onBlur={() => setFocusedField(null)}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={100}
            accessible={true}
            accessibilityLabel="Full name"
          />
        </View>
      </View>

      {/* Field: Institutional Email */}
      <View style={styles.fieldContainer}>
        <Text style={styles.fieldLabel}>
          Institutional email <Text style={styles.requiredAsterisk}>*</Text>
        </Text>
        <View
          style={[
            styles.inputWrapper,
            focusedField === "email" && styles.inputWrapperFocused,
          ]}
        >
          <Feather
            name="mail"
            size={18}
            color={
              focusedField === "email"
                ? FACULTY_COLORS.accountIconColor
                : FACULTY_COLORS.textMuted
            }
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="name@smuct.ac.bd"
            placeholderTextColor={FACULTY_COLORS.textMuted}
            value={formData.email}
            onChangeText={(text) => updateField("email", text)}
            onFocus={() => setFocusedField("email")}
            onBlur={() => setFocusedField(null)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={150}
            accessible={true}
            accessibilityLabel="Institutional email"
          />
        </View>
      </View>

      {/* Field: Optional Temporary Password */}
      <View style={styles.fieldContainer}>
        <View style={styles.labelRowWithAction}>
          <Text style={[styles.fieldLabel, styles.labelInline]}>
            Temporary password (Optional)
          </Text>
          {formData.password.length > 0 && onCopyPassword ? (
            <TouchableOpacity
              onPress={onCopyPassword}
              style={styles.autoFillBadge}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Copy temporary password"
            >
              <Feather
                name="copy"
                size={12}
                color={FACULTY_COLORS.accountBadgeText}
              />
              <Text
                maxFontSizeMultiplier={1.2}
                style={styles.autoFillBadgeText}
              >
                Copy
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.autoFillBadge}>
              <Feather
                name="shield"
                size={12}
                color={FACULTY_COLORS.accountBadgeText}
              />
              <Text
                maxFontSizeMultiplier={1.2}
                style={styles.autoFillBadgeText}
              >
                Auto on server
              </Text>
            </View>
          )}
        </View>
        <View
          style={[
            styles.inputWrapper,
            focusedField === "password" && styles.inputWrapperFocused,
          ]}
        >
          <Feather
            name="lock"
            size={18}
            color={
              focusedField === "password"
                ? FACULTY_COLORS.accountIconColor
                : FACULTY_COLORS.textMuted
            }
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.input}
            placeholder="Leave blank to auto-generate securely"
            placeholderTextColor={FACULTY_COLORS.textMuted}
            value={formData.password}
            onChangeText={(text) => updateField("password", text)}
            onFocus={() => setFocusedField("password")}
            onBlur={() => setFocusedField(null)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            maxLength={MAX_PASSWORD_LENGTH}
            accessible={true}
            accessibilityLabel="Temporary password optional"
          />
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              showPassword ? "Hide password" : "Show password"
            }
          >
            <Feather
              name={showPassword ? "eye" : "eye-off"}
              size={18}
              color={FACULTY_COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Password Hint */}
      <View style={styles.infoRow}>
        <Feather
          name="info"
          size={16}
          color={FACULTY_COLORS.infoIcon}
          style={styles.infoIcon}
        />
        <Text style={styles.infoText}>
          Leave blank to securely generate a random 12-character temporary
          password on the server and email it to the teacher (or enter a custom
          8+ character password above).
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: FACULTY_COLORS.accountCardBg,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: FACULTY_COLORS.accountCardBorder,
    padding: 20,
    marginTop: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  titleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: FACULTY_COLORS.accountIconBg,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "700",
    color: FACULTY_COLORS.textPrimary,
  },
  badge: {
    backgroundColor: FACULTY_COLORS.accountBadgeBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: FACULTY_COLORS.accountBadgeText,
    letterSpacing: 0.4,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  labelRowWithAction: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  labelInline: {
    marginBottom: 0,
  },
  autoFillBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FACULTY_COLORS.accountBadgeBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 5,
  },
  autoFillBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: FACULTY_COLORS.accountBadgeText,
    letterSpacing: 0.2,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 14,
    fontWeight: "600",
    color: FACULTY_COLORS.textPrimary,
    marginBottom: 8,
  },
  requiredAsterisk: {
    color: FACULTY_COLORS.danger,
    fontWeight: "700",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FACULTY_COLORS.inputBg,
    borderWidth: 1.5,
    borderColor: FACULTY_COLORS.inputBorder,
    borderRadius: 14,
    height: 52,
    paddingHorizontal: 14,
  },
  inputWrapperFocused: {
    borderColor: FACULTY_COLORS.inputFocusBorder,
    backgroundColor: "#FFFFFF",
  },
  fieldIcon: {
    marginRight: 10,
  },
  input: {
    fontFamily,
    flex: 1,
    fontSize: 15,
    color: FACULTY_COLORS.textPrimary,
    paddingVertical: 0,
  },
  eyeButton: {
    padding: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 2,
    gap: 8,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    fontFamily,
    flex: 1,
    fontSize: 13,
    color: FACULTY_COLORS.textSecondary,
    lineHeight: 18,
  },
});
