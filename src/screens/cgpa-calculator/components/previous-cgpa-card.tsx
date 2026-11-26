import React, { useRef } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { CGPA_THEME, fontFamily } from "../constants";
import { PreviousAcademicInput, sanitizeDecimalInput } from "../utils";

interface PreviousCgpaCardProps {
  expanded: boolean;
  value: PreviousAcademicInput;
  errorMessage: string | null;
  onToggleExpanded: () => void;
  onChangeValue: (field: keyof PreviousAcademicInput, raw: string) => void;
  onReset: () => void;
}

function resolvePreviousSubtitle(
  expanded: boolean,
  hasPreviousValues: boolean,
  value: PreviousAcademicInput,
): string {
  if (expanded) return "Combine completed credits with this semester";
  if (hasPreviousValues) {
    return `Active: ${value.previousCgpa || "0.00"} CGPA • ${value.previousCredits || "0"} Cr`;
  }
  return "Optional: compute cumulative CGPA";
}

export const PreviousCgpaCard = React.memo(function PreviousCgpaCard({
  expanded,
  value,
  errorMessage,
  onToggleExpanded,
  onChangeValue,
  onReset,
}: PreviousCgpaCardProps) {
  const creditsInputRef = useRef<TextInput>(null);
  const { width } = useWindowDimensions();
  const isNarrow = width < 380;
  const hasPreviousValues =
    value.previousCgpa.trim().length > 0 ||
    value.previousCredits.trim().length > 0;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggleExpanded}
        android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
        style={({ pressed }) => [
          styles.headerPressable,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel="Include previous CGPA and completed credits"
      >
        <View style={styles.headerLeft}>
          <View style={styles.iconWrap}>
            <Feather
              name="layers"
              size={17}
              color={CGPA_THEME.primaryBlueDark}
            />
          </View>
          <View style={styles.headerTextCol}>
            <Text maxFontSizeMultiplier={1.2} style={styles.headerTitle}>
              INCLUDE PREVIOUS CGPA
            </Text>
            <Text
              maxFontSizeMultiplier={1.25}
              numberOfLines={2}
              ellipsizeMode="tail"
              style={styles.headerSubtitle}
            >
              {resolvePreviousSubtitle(expanded, hasPreviousValues, value)}
            </Text>
          </View>
        </View>

        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={CGPA_THEME.subtleText}
        />
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          <View style={[styles.inputsRow, isNarrow && styles.inputsRowNarrow]}>
            <View style={styles.fieldCol}>
              <Text maxFontSizeMultiplier={1.25} style={styles.fieldLabel}>
                Previous CGPA (0–4)
              </Text>
              <TextInput
                style={styles.input}
                value={value.previousCgpa}
                placeholder="e.g. 3.45"
                placeholderTextColor={CGPA_THEME.mutedText}
                keyboardType="decimal-pad"
                returnKeyType="next"
                maxLength={5}
                onChangeText={(text) =>
                  onChangeValue("previousCgpa", sanitizeDecimalInput(text, 2))
                }
                onSubmitEditing={() => creditsInputRef.current?.focus()}
                accessibilityLabel="Previous cumulative CGPA"
              />
            </View>

            <View style={styles.fieldCol}>
              <Text maxFontSizeMultiplier={1.25} style={styles.fieldLabel}>
                Completed Credits
              </Text>
              <TextInput
                ref={creditsInputRef}
                style={styles.input}
                value={value.previousCredits}
                placeholder="e.g. 60"
                placeholderTextColor={CGPA_THEME.mutedText}
                keyboardType="decimal-pad"
                returnKeyType="done"
                maxLength={6}
                onChangeText={(text) =>
                  onChangeValue("previousCredits", sanitizeDecimalInput(text, 2))
                }
                accessibilityLabel="Previously completed credits"
              />
            </View>
          </View>

          {errorMessage && (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Feather
                name="alert-circle"
                size={15}
                color={CGPA_THEME.redDeep}
              />
              <Text maxFontSizeMultiplier={1.25} style={styles.errorText}>
                {errorMessage}
              </Text>
            </View>
          )}

          {hasPreviousValues && (
            <View style={styles.footerRow}>
              <Pressable
                onPress={onReset}
                hitSlop={4}
                android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
                style={({ pressed }) => [
                  styles.resetBtn,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Reset previous CGPA inputs"
              >
                <Feather
                  name="rotate-ccw"
                  size={13}
                  color={CGPA_THEME.subtleText}
                />
                <Text maxFontSizeMultiplier={1.25} style={styles.resetBtnText}>
                  Reset Prior Data
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: CGPA_THEME.white,
    borderRadius: CGPA_THEME.innerCardRadius,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    marginBottom: 16,
    overflow: "hidden",
    ...CGPA_THEME.shadow,
  },
  headerPressable: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    minHeight: 56,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: CGPA_THEME.primaryBlueTint,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: CGPA_THEME.deepNavy,
    letterSpacing: 0.6,
    includeFontPadding: false,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 12,
    color: CGPA_THEME.subtleText,
    marginTop: 2,
    lineHeight: 16,
  },
  body: {
    borderTopWidth: 1,
    borderTopColor: CGPA_THEME.surfaceMuted,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  inputsRow: {
    flexDirection: "row",
    gap: 12,
  },
  inputsRowNarrow: {
    flexDirection: "column",
    gap: 10,
  },
  fieldCol: {
    flex: 1,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: CGPA_THEME.subtleText,
    marginBottom: 6,
  },
  input: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: CGPA_THEME.neutralText,
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    fontVariant: ["tabular-nums"],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: CGPA_THEME.redTint,
    borderWidth: 1,
    borderColor: CGPA_THEME.redBorder,
  },
  errorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: CGPA_THEME.redDeep,
    lineHeight: 17,
  },
  footerRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: CGPA_THEME.pillRadius,
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    overflow: "hidden",
  },
  resetBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: CGPA_THEME.subtleText,
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.85,
  },
});
