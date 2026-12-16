import React, { useRef } from "react";
import { Switch, Text, TextInput, View } from "react-native";

import {
  BUS_ADMIN_LIMITS,
  BusFormFieldErrors,
} from "@/features/bus/bus-admin-logic";
import { colors } from "@/theme/colors";
import { busFormModalStyles as styles } from "./bus-form-modal-styles";

interface BusDriverNotesSectionProps {
  driverName: string;
  driverPhone: string;
  notes: string;
  isActive: boolean;
  fieldErrors: BusFormFieldErrors;
  onChangeDriverName: (value: string) => void;
  onChangeDriverPhone: (value: string) => void;
  onChangeNotes: (value: string) => void;
  onToggleActive: (value: boolean) => void;
}

export const BusDriverNotesSection = React.memo(function BusDriverNotesSection({
  driverName,
  driverPhone,
  notes,
  isActive,
  fieldErrors,
  onChangeDriverName,
  onChangeDriverPhone,
  onChangeNotes,
  onToggleActive,
}: BusDriverNotesSectionProps) {
  const driverPhoneInputRef = useRef<TextInput>(null);
  const notesInputRef = useRef<TextInput>(null);

  return (
    <>
      <View style={styles.sectionBlock}>
        <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
          Driver Name (Optional)
        </Text>
        <TextInput
          style={[
            styles.textInput,
            fieldErrors.driverName && styles.inputErrorBorder,
          ]}
          value={driverName}
          onChangeText={onChangeDriverName}
          maxLength={BUS_ADMIN_LIMITS.maxDriverNameLength}
          autoCapitalize="words"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => driverPhoneInputRef.current?.focus()}
          placeholder="e.g. Md. Karim"
          placeholderTextColor={colors.slate500}
          accessible={true}
          accessibilityLabel="Driver name"
        />
        {fieldErrors.driverName ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {fieldErrors.driverName}
          </Text>
        ) : null}
      </View>

      <View style={styles.sectionBlock}>
        <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
          Driver Phone (Optional)
        </Text>
        <TextInput
          ref={driverPhoneInputRef}
          style={[
            styles.textInput,
            fieldErrors.driverPhone && styles.inputErrorBorder,
          ]}
          value={driverPhone}
          onChangeText={onChangeDriverPhone}
          maxLength={BUS_ADMIN_LIMITS.maxDriverPhoneInputLength}
          keyboardType="phone-pad"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => notesInputRef.current?.focus()}
          placeholder="e.g. 01712345678"
          placeholderTextColor={colors.slate500}
          accessible={true}
          accessibilityLabel="Driver phone number"
        />
        {fieldErrors.driverPhone ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {fieldErrors.driverPhone}
          </Text>
        ) : null}
      </View>

      <View style={styles.sectionBlock}>
        <View style={styles.labelWithActions}>
          <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
            Route Notes (Optional)
          </Text>
          <Text style={styles.counterText} maxFontSizeMultiplier={1.25}>
            {notes.length} / {BUS_ADMIN_LIMITS.maxNotesLength}
          </Text>
        </View>
        <TextInput
          ref={notesInputRef}
          style={[
            styles.textArea,
            fieldErrors.notes && styles.inputErrorBorder,
          ]}
          value={notes}
          onChangeText={onChangeNotes}
          multiline={true}
          numberOfLines={3}
          textAlignVertical="top"
          autoCapitalize="sentences"
          maxLength={BUS_ADMIN_LIMITS.maxNotesLength}
          placeholder="Pickup instructions, gate number, or seasonal remarks..."
          placeholderTextColor={colors.slate500}
          accessible={true}
          accessibilityLabel="Route notes"
        />
        {fieldErrors.notes ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {fieldErrors.notes}
          </Text>
        ) : null}
      </View>

      <View style={styles.visibilityCard}>
        <View style={styles.visibilityTextCol}>
          <Text style={styles.visibilityTitle}>
            {isActive
              ? "Active — Visible to students"
              : "Paused — Hidden from students"}
          </Text>
          <Text style={styles.visibilitySub}>
            Paused schedules remain saved for quick seasonal re-enabling.
          </Text>
        </View>
        <Switch
          value={isActive}
          onValueChange={onToggleActive}
          trackColor={{
            false: colors.slate300,
            true: colors.semantic.emerald.solid,
          }}
          thumbColor={colors.white}
          accessible={true}
          accessibilityRole="switch"
          accessibilityState={{ checked: isActive }}
          accessibilityLabel="Toggle route active visibility"
        />
      </View>
    </>
  );
});
