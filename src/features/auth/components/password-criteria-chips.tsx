import React, { useMemo } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { getPasswordCriteria } from "@/utils/password-validator";

interface PasswordCriteriaChipsProps {
  password: string;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Shared password policy checklist rendered below password fields during
 * registration, password reset, and in-app password updates.
 */
export const PasswordCriteriaChips = React.memo(function PasswordCriteriaChips({
  password,
  containerStyle,
}: PasswordCriteriaChipsProps) {
  const criteria = useMemo(() => getPasswordCriteria(password), [password]);

  const items = useMemo(
    () => [
      {
        key: "length",
        label: "8–128 characters",
        met: criteria.hasMinLength && criteria.hasMaxLength,
      },
      {
        key: "upper",
        label: "Uppercase (A-Z)",
        met: criteria.hasUppercase,
      },
      {
        key: "lower",
        label: "Lowercase (a-z)",
        met: criteria.hasLowercase,
      },
      {
        key: "number",
        label: "Number (0-9)",
        met: criteria.hasNumber,
      },
      {
        key: "special",
        label: "Special char (!@#$)",
        met: criteria.hasSpecialChar,
      },
    ],
    [criteria],
  );

  return (
    <View style={[styles.container, containerStyle]} accessibilityLiveRegion="polite">
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={1.2}>
          Password requirements:
        </Text>
        {criteria.allValid ? (
          <View style={styles.strongBadge}>
            <Feather name="check" size={11} color={colors.semantic.emerald.accent} />
            <Text style={styles.strongBadgeText} maxFontSizeMultiplier={1.15}>
              Strong
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.grid}>
        {items.map((item) => (
          <View
            key={item.key}
            style={[styles.chip, item.met && styles.chipMet]}
          >
            <Feather
              name={item.met ? "check" : "circle"}
              size={11}
              color={item.met ? colors.semantic.teal.solid : colors.slate400}
            />
            <Text
              style={[styles.chipText, item.met && styles.chipTextMet]}
              maxFontSizeMultiplier={1.15}
            >
              {item.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.slate50,
    borderRadius: 14,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  headerTitle: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: "700",
    color: colors.slate500,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  strongBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.soft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  strongBadgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.semantic.emerald.accent,
    includeFontPadding: false,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: 4.5,
  },
  chipMet: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  chipText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "500",
    color: colors.slate500,
    includeFontPadding: false,
  },
  chipTextMet: {
    color: colors.semantic.emerald.darkText,
    fontWeight: "700",
  },
});
