import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { PasswordCriteriaChips } from "@/features/auth/components/password-criteria-chips";
import { REGISTER_COLORS, REGISTER_STRINGS } from "../constants";
import { RegisterFormState } from "../types";

interface RegisterCardProps {
  form: RegisterFormState;
}

type FocusedField = "name" | "email" | "password" | "confirmPassword" | null;

export const RegisterCard = React.memo(function RegisterCard({
  form,
}: RegisterCardProps) {
  const [focusedField, setFocusedField] = useState<FocusedField>(null);

  const {
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    isSubmitting,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    emailInputRef,
    passwordInputRef,
    confirmPasswordInputRef,
    handleRegister,
  } = form;

  const isNameFocused = focusedField === "name";
  const isEmailFocused = focusedField === "email";
  const isPasswordFocused = focusedField === "password";
  const isConfirmPasswordFocused = focusedField === "confirmPassword";
  const showCriteria = password.length > 0 || isPasswordFocused;

  const clearFocusIfMatch = (field: Exclude<FocusedField, null>) => () =>
    setFocusedField((prev) => (prev === field ? null : prev));

  return (
    <View style={styles.card}>
      <View
        style={[
          styles.inputContainer,
          isNameFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="user"
          size={20}
          color={
            isNameFocused ? REGISTER_COLORS.iconFocused : REGISTER_COLORS.iconMuted
          }
          style={styles.leadingIcon}
        />
        <TextInput
          style={styles.textInput}
          placeholder={REGISTER_STRINGS.NAME_PLACEHOLDER}
          placeholderTextColor={REGISTER_COLORS.inputPlaceholder}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => emailInputRef.current?.focus()}
          blurOnSubmit={false}
          onFocus={() => setFocusedField("name")}
          onBlur={clearFocusIfMatch("name")}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="Full Name"
        />
      </View>

      <View
        style={[
          styles.inputContainer,
          isEmailFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="mail"
          size={20}
          color={
            isEmailFocused ? REGISTER_COLORS.iconFocused : REGISTER_COLORS.iconMuted
          }
          style={styles.leadingIcon}
        />
        <TextInput
          ref={emailInputRef}
          style={styles.textInput}
          placeholder={REGISTER_STRINGS.EMAIL_PLACEHOLDER}
          placeholderTextColor={REGISTER_COLORS.inputPlaceholder}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          returnKeyType="next"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
          blurOnSubmit={false}
          onFocus={() => setFocusedField("email")}
          onBlur={clearFocusIfMatch("email")}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="University Email"
        />
      </View>

      <View
        style={[
          styles.inputContainer,
          isPasswordFocused && styles.inputContainerFocused,
          showCriteria && styles.inputContainerWithCriteria,
        ]}
      >
        <Feather
          name="lock"
          size={20}
          color={
            isPasswordFocused
              ? REGISTER_COLORS.iconFocused
              : REGISTER_COLORS.iconMuted
          }
          style={styles.leadingIcon}
        />
        <TextInput
          ref={passwordInputRef}
          style={styles.textInput}
          placeholder={REGISTER_STRINGS.PASSWORD_PLACEHOLDER}
          placeholderTextColor={REGISTER_COLORS.inputPlaceholder}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
          blurOnSubmit={false}
          onFocus={() => setFocusedField("password")}
          onBlur={clearFocusIfMatch("password")}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="Password"
        />
        <TouchableOpacity
          onPress={() => setShowPassword(!showPassword)}
          style={styles.trailingIconButton}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          disabled={isSubmitting}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
        >
          <Feather
            name={showPassword ? "eye" : "eye-off"}
            size={20}
            color={REGISTER_COLORS.iconMuted}
          />
        </TouchableOpacity>
      </View>

      {showCriteria ? <PasswordCriteriaChips password={password} /> : null}

      <View
        style={[
          styles.inputContainer,
          isConfirmPasswordFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="shield"
          size={20}
          color={
            isConfirmPasswordFocused
              ? REGISTER_COLORS.iconFocused
              : REGISTER_COLORS.iconMuted
          }
          style={styles.leadingIcon}
        />
        <TextInput
          ref={confirmPasswordInputRef}
          style={styles.textInput}
          placeholder={REGISTER_STRINGS.CONFIRM_PASSWORD_PLACEHOLDER}
          placeholderTextColor={REGISTER_COLORS.inputPlaceholder}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showConfirmPassword}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={handleRegister}
          onFocus={() => setFocusedField("confirmPassword")}
          onBlur={clearFocusIfMatch("confirmPassword")}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="Confirm Password"
        />
        <TouchableOpacity
          onPress={() => setShowConfirmPassword(!showConfirmPassword)}
          style={styles.trailingIconButton}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          disabled={isSubmitting}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={
            showConfirmPassword ? "Hide confirm password" : "Show confirm password"
          }
        >
          <Feather
            name={showConfirmPassword ? "eye" : "eye-off"}
            size={20}
            color={REGISTER_COLORS.iconMuted}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.submitButtonClip}>
        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            isSubmitting && styles.submitButtonDisabled,
            pressed && Platform.OS !== "android" && styles.pressedOpacity,
          ]}
          onPress={handleRegister}
          disabled={isSubmitting}
          android_ripple={{ color: colors.whiteAlpha20 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={REGISTER_STRINGS.BUTTON_TEXT}
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color={REGISTER_COLORS.primaryButtonText} />
          ) : (
            <Text style={styles.submitButtonText}>
              {REGISTER_STRINGS.BUTTON_TEXT}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: "100%",
    backgroundColor: REGISTER_COLORS.cardBackground,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: REGISTER_COLORS.cardBorder,
    padding: 20,
    shadowColor: REGISTER_COLORS.titleText,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 3,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: REGISTER_COLORS.inputBorder,
    backgroundColor: REGISTER_COLORS.cardBackground,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  inputContainerFocused: {
    borderColor: REGISTER_COLORS.inputBorderFocused,
  },
  leadingIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    color: REGISTER_COLORS.inputText,
    fontWeight: "500",
  },
  trailingIconButton: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -8,
  },
  submitButtonClip: {
    borderRadius: 9999,
    overflow: "hidden",
    marginTop: 4,
    shadowColor: colors.auth.primaryNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  submitButton: {
    height: 54,
    borderRadius: 9999,
    backgroundColor: REGISTER_COLORS.primaryButton,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  pressedOpacity: {
    opacity: 0.88,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: REGISTER_COLORS.primaryButtonText,
  },
  inputContainerWithCriteria: {
    marginBottom: 8,
  },
});
