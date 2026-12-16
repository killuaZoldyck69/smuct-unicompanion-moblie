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
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { LOGIN_COLORS, LOGIN_STRINGS } from "../constants";
import { LoginFormState } from "../types";

interface LoginCardProps {
  form: LoginFormState;
}

export const LoginCard = React.memo(function LoginCard({ form }: LoginCardProps) {
  const router = useRouter();
  const [focusedField, setFocusedField] = useState<"email" | "password" | null>(
    null,
  );

  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    isSubmitting,
    passwordInputRef,
    handleLogin,
  } = form;

  const isEmailFocused = focusedField === "email";
  const isPasswordFocused = focusedField === "password";

  return (
    <View style={styles.card}>
      <View
        style={[
          styles.inputContainer,
          isEmailFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="mail"
          size={20}
          color={isEmailFocused ? LOGIN_COLORS.iconFocused : LOGIN_COLORS.iconMuted}
          style={styles.leadingIcon}
        />
        <TextInput
          style={styles.textInput}
          placeholder={LOGIN_STRINGS.EMAIL_PLACEHOLDER}
          placeholderTextColor={LOGIN_COLORS.inputPlaceholder}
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
          onBlur={() =>
            setFocusedField((prev) => (prev === "email" ? null : prev))
          }
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="Student or Faculty Email"
        />
      </View>

      <View
        style={[
          styles.inputContainer,
          isPasswordFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="lock"
          size={20}
          color={
            isPasswordFocused ? LOGIN_COLORS.iconFocused : LOGIN_COLORS.iconMuted
          }
          style={styles.leadingIcon}
        />
        <TextInput
          ref={passwordInputRef}
          style={styles.textInput}
          placeholder={LOGIN_STRINGS.PASSWORD_PLACEHOLDER}
          placeholderTextColor={LOGIN_COLORS.inputPlaceholder}
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={handleLogin}
          onFocus={() => setFocusedField("password")}
          onBlur={() =>
            setFocusedField((prev) => (prev === "password" ? null : prev))
          }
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
            color={LOGIN_COLORS.iconMuted}
          />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.forgotPasswordButton}
        onPress={() => router.push("/(auth)/forgot-password")}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        disabled={isSubmitting}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Forgot password"
      >
        <Text style={styles.forgotPasswordText}>
          {LOGIN_STRINGS.FORGOT_PASSWORD}
        </Text>
      </TouchableOpacity>

      <View style={styles.submitButtonClip}>
        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            isSubmitting && styles.submitButtonDisabled,
            pressed && Platform.OS !== "android" && styles.pressedOpacity,
          ]}
          onPress={handleLogin}
          disabled={isSubmitting}
          android_ripple={{ color: colors.whiteAlpha20 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={LOGIN_STRINGS.SIGN_IN_BUTTON}
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color={LOGIN_COLORS.primaryButtonText} />
          ) : (
            <Text style={styles.submitButtonText}>
              {LOGIN_STRINGS.SIGN_IN_BUTTON}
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
    backgroundColor: LOGIN_COLORS.cardBackground,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: LOGIN_COLORS.cardBorder,
    padding: 20,
    shadowColor: LOGIN_COLORS.titleText,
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
    borderColor: LOGIN_COLORS.inputBorder,
    backgroundColor: LOGIN_COLORS.cardBackground,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  inputContainerFocused: {
    borderColor: LOGIN_COLORS.inputBorderFocused,
  },
  leadingIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    height: "100%",
    fontSize: 15,
    color: LOGIN_COLORS.inputText,
    fontWeight: "500",
  },
  trailingIconButton: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -8,
  },
  forgotPasswordButton: {
    alignSelf: "flex-end",
    marginBottom: 14,
    minHeight: 36,
    justifyContent: "center",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: "600",
    color: LOGIN_COLORS.accentBlue,
  },
  submitButtonClip: {
    borderRadius: 9999,
    overflow: "hidden",
    shadowColor: LOGIN_COLORS.primaryButton,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  submitButton: {
    height: 54,
    borderRadius: 9999,
    backgroundColor: LOGIN_COLORS.primaryButton,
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
    color: LOGIN_COLORS.primaryButtonText,
  },
});
