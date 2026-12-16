import React, { useRef, useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from "react-native";
import { VERIFY_EMAIL_COLORS, OTP_LENGTH } from "../constants";

interface Props {
  otp: string[];
  setOtpDigit: (index: number, digit: string) => void;
  setFullOtp: (code: string) => void;
  disabled?: boolean;
  onCompleteSubmit?: () => void;
}

export function OtpInputGroup({
  otp,
  setOtpDigit,
  setFullOtp,
  disabled = false,
  onCompleteSubmit,
}: Props) {
  const inputsRef = useRef<(TextInput | null)[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  const handleChangeText = (text: string, index: number) => {
    const digitsOnly = text.replace(/[^0-9]/g, "");

    // Support pasting or OS autofilling a full 6-digit code into any cell
    if (digitsOnly.length > 1) {
      const sanitized = digitsOnly.slice(0, OTP_LENGTH);
      setFullOtp(sanitized);
      const nextFocus = Math.min(sanitized.length, OTP_LENGTH - 1);
      inputsRef.current[nextFocus]?.focus();
      return;
    }

    const cleanDigit = digitsOnly.slice(-1);
    setOtpDigit(index, cleanDigit);

    if (cleanDigit && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      setOtpDigit(index - 1, "");
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <View
      style={styles.container}
      accessible={false}
      accessibilityLabel="6-digit verification code input"
    >
      {Array.from({ length: OTP_LENGTH }).map((_, index) => {
        const isFocused = focusedIndex === index;
        const hasValue = Boolean(otp[index]);
        const isLast = index === OTP_LENGTH - 1;

        return (
          <TextInput
            key={index}
            ref={(ref) => {
              inputsRef.current[index] = ref;
            }}
            value={otp[index] || ""}
            onChangeText={(text) => handleChangeText(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(-1)}
            keyboardType="number-pad"
            returnKeyType={isLast ? "done" : "next"}
            onSubmitEditing={() => {
              if (isLast) {
                onCompleteSubmit?.();
              } else {
                inputsRef.current[index + 1]?.focus();
              }
            }}
            maxLength={OTP_LENGTH}
            editable={!disabled}
            selectTextOnFocus={true}
            autoComplete={index === 0 ? "one-time-code" : "off"}
            textContentType={index === 0 ? "oneTimeCode" : "none"}
            autoCapitalize="none"
            autoCorrect={false}
            maxFontSizeMultiplier={1.15}
            style={[
              styles.inputBox,
              isFocused && styles.inputBoxFocused,
              hasValue && !isFocused && styles.inputBoxFilled,
              disabled && styles.inputBoxDisabled,
            ]}
            accessible={true}
            accessibilityLabel={`Verification digit ${index + 1} of ${OTP_LENGTH}`}
            accessibilityState={{ disabled }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    marginVertical: 14,
  },
  inputBox: {
    flex: 1,
    minWidth: 38,
    maxWidth: 48,
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: VERIFY_EMAIL_COLORS.borderLight,
    backgroundColor: VERIFY_EMAIL_COLORS.inputBg,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
    color: VERIFY_EMAIL_COLORS.navyDark,
    textAlign: "center",
    textAlignVertical: "center",
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  inputBoxFocused: {
    borderColor: VERIFY_EMAIL_COLORS.navyMedium,
    backgroundColor: VERIFY_EMAIL_COLORS.cardBg,
    borderWidth: 2,
    shadowColor: VERIFY_EMAIL_COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  inputBoxFilled: {
    borderColor: VERIFY_EMAIL_COLORS.navyLight,
    backgroundColor: VERIFY_EMAIL_COLORS.cardBg,
  },
  inputBoxDisabled: {
    opacity: 0.6,
  },
});
