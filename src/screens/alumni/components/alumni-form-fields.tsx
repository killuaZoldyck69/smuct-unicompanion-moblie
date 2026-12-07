import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  TextInputProps,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { BENTO } from "../constants";
import { alumniFormModalStyles as styles } from "./alumni-form-modal-styles";

type FeatherIconName = React.ComponentProps<typeof Feather>["name"];

interface AlumniFormSectionCardProps {
  icon: FeatherIconName;
  iconColor: string;
  iconBgStyle: StyleProp<ViewStyle>;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const AlumniFormSectionCard: React.FC<AlumniFormSectionCardProps> =
  React.memo(({ icon, iconColor, iconBgStyle, title, subtitle, children }) => (
    <View style={styles.cardSection}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.sectionIconBox, iconBgStyle]}>
          <Feather name={icon} size={16} color={iconColor} />
        </View>
        <View style={styles.sectionHeaderTextCol}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      {children}
    </View>
  ));

interface AlumniFormInputFieldProps {
  label: string;
  required?: boolean;
  icon: FeatherIconName;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
  maxLength?: number;
  keyboardType?: TextInputProps["keyboardType"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoCorrect?: boolean;
  onClear?: () => void;
  clearAccessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export const AlumniFormInputField: React.FC<AlumniFormInputFieldProps> =
  React.memo(
    ({
      label,
      required = false,
      icon,
      value,
      onChangeText,
      placeholder,
      accessibilityLabel,
      error,
      helperText,
      disabled = false,
      maxLength,
      keyboardType,
      autoCapitalize = "none",
      autoCorrect = false,
      onClear,
      clearAccessibilityLabel,
      containerStyle,
    }) => (
      <View style={[styles.formGroup, containerStyle]}>
        <Text style={styles.fieldLabel}>
          {label}
          {required ? <Text style={styles.requiredStar}> *</Text> : null}
        </Text>
        <View
          style={[
            styles.inputContainer,
            Boolean(error) && styles.inputError,
            disabled && styles.inputDisabled,
          ]}
        >
          <Feather
            name={icon}
            size={16}
            color={BENTO.slate}
            style={styles.fieldIcon}
          />
          <TextInput
            style={styles.fieldInput}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={BENTO.placeholder}
            keyboardType={keyboardType}
            maxLength={maxLength}
            editable={!disabled}
            autoCapitalize={autoCapitalize}
            autoCorrect={autoCorrect}
            accessible={true}
            accessibilityLabel={accessibilityLabel}
          />
          {onClear && value.length > 0 && !disabled ? (
            <TouchableOpacity
              onPress={onClear}
              style={styles.inputClearBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={clearAccessibilityLabel ?? `Clear ${label}`}
            >
              <Feather name="x" size={13} color={BENTO.placeholder} />
            </TouchableOpacity>
          ) : null}
        </View>
        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : helperText ? (
          <Text style={styles.helperText}>{helperText}</Text>
        ) : null}
      </View>
    ),
  );
