import React from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_THEME } from "@/screens/hubs/components/create-hub";
import { editHubStyles as s } from "../styles";

interface Props {
  isFormValid: boolean;
  isPending: boolean;
  onSave: () => void;
  onReset: () => void;
  onCancel: () => void;
}

export function FooterActions({
  isFormValid,
  isPending,
  onSave,
  onReset,
  onCancel,
}: Props) {
  const saveDisabled = !isFormValid || isPending;

  return (
    <View style={s.footer}>
      {/* No overflow:hidden / android_ripple here: on Android Fabric that combination on a
          borderless navy surface clipped the icon + label, leaving a blank button. */}
      <Pressable
        style={({ pressed }) => [
          s.saveBtn,
          saveDisabled && s.saveBtnDisabled,
          pressed && !isPending && s.pressedOpacity,
        ]}
        onPress={onSave}
        disabled={isPending}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Save hub changes"
        accessibilityState={{ disabled: saveDisabled, busy: isPending }}
      >
        {isPending ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <Feather
            name="check"
            size={16}
            color={saveDisabled ? colors.slate600 : colors.white}
            importantForAccessibility="no"
          />
        )}
        {!isPending && (
          <Text
            maxFontSizeMultiplier={1.25}
            style={[s.saveBtnText, saveDisabled && s.saveBtnTextDisabled]}
          >
            Save Changes
          </Text>
        )}
      </Pressable>

      <View style={s.footerSecondaryRow}>
        <Pressable
          style={({ pressed }) => [s.resetBtn, pressed && s.pressedOpacity]}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          onPress={onReset}
          disabled={isPending}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Reset unsaved hub changes"
          accessibilityState={{ disabled: isPending }}
        >
          <Feather
            name="rotate-ccw"
            size={14}
            color={BENTO_THEME.slate}
            style={{ marginRight: 6 }}
            importantForAccessibility="no"
          />
          <Text maxFontSizeMultiplier={1.25} style={s.resetBtnText}>
            Reset Changes
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [s.cancelBtn, pressed && s.pressedOpacity]}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          onPress={onCancel}
          disabled={isPending}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Cancel editing"
          accessibilityState={{ disabled: isPending }}
        >
          <Text maxFontSizeMultiplier={1.25} style={s.cancelBtnText}>
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
