import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily } from "../../constants";

interface RestrictAccountButtonProps {
  isRestricted: boolean;
  onPress?: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}

export const RestrictAccountButton = React.memo(
  ({
    isRestricted,
    onPress,
    disabled = false,
    isLoading = false,
  }: RestrictAccountButtonProps) => {
    const label = isRestricted ? "Unrestrict Account" : "Restrict Account";
    const iconColor = isRestricted
      ? colors.semantic.emerald.darker
      : colors.semantic.rose.deep;

    return (
      <TouchableOpacity
        style={[
          styles.button,
          isRestricted ? styles.emeraldBtn : styles.roseBtn,
          disabled && styles.disabledBtn,
        ]}
        activeOpacity={0.85}
        onPress={onPress}
        disabled={disabled}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ disabled, busy: isLoading }}
        accessibilityLabel={label}
      >
        {isLoading ? (
          <ActivityIndicator
            size="small"
            color={iconColor}
            style={styles.icon}
          />
        ) : (
          <Feather
            name={isRestricted ? "check-circle" : "slash"}
            size={16}
            color={iconColor}
            style={styles.icon}
          />
        )}
        <Text
          style={[
            styles.label,
            isRestricted ? styles.emeraldText : styles.roseText,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  },
);

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  disabledBtn: {
    opacity: 0.6,
  },
  emeraldBtn: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  roseBtn: {
    backgroundColor: colors.semantic.rose.tint,
    borderColor: colors.semantic.rose.border,
  },
  icon: {
    marginRight: 8,
  },
  label: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
  },
  emeraldText: {
    color: colors.semantic.emerald.darker,
  },
  roseText: {
    color: colors.semantic.rose.deep,
  },
});
