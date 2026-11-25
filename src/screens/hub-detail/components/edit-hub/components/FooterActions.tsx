import React from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { editHubStyles as s } from "../styles";

interface Props {
  isFormValid: boolean;
  isPending: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function FooterActions({ isFormValid, isPending, onSave, onCancel }: Props) {
  const saveDisabled = !isFormValid || isPending;

  return (
    <View style={s.footer}>
      <Pressable
        style={({ pressed }) => [
          s.saveBtn,
          saveDisabled && s.saveBtnDisabled,
          pressed && !saveDisabled && { opacity: 0.88 },
        ]}
        android_ripple={
          !saveDisabled
            ? { color: colors.whiteAlpha18, borderless: false }
            : undefined
        }
        onPress={onSave}
        disabled={saveDisabled}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Save hub changes"
        accessibilityState={{ disabled: saveDisabled, busy: isPending }}
      >
        {isPending ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <>
            <Feather
              name="check"
              size={16}
              color={saveDisabled ? colors.slate600 : colors.white}
              style={{ marginRight: 8 }}
              importantForAccessibility="no"
            />
            <Text
              maxFontSizeMultiplier={1.25}
              style={[s.saveBtnText, saveDisabled && s.saveBtnTextDisabled]}
            >
              Save Changes
            </Text>
          </>
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.cancelBtn, pressed && s.pressedOpacity]}
        android_ripple={{ color: colors.navyAlpha08, borderless: false }}
        onPress={onCancel}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Cancel editing"
      >
        <Text maxFontSizeMultiplier={1.25} style={s.cancelBtnText}>
          Cancel
        </Text>
      </Pressable>
    </View>
  );
}
