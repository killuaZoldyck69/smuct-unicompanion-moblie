import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  CGPA_THEME,
  CGPA_TONE_STYLES,
  fontFamily,
  titleFontFamily,
} from "../constants";
import { GRADE_SCALE_ITEMS } from "../utils";

interface GradeScaleModalProps {
  visible: boolean;
  onClose: () => void;
}

export const GradeScaleModal = React.memo(function GradeScaleModal({
  visible,
  onClose,
}: GradeScaleModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalOverlay,
          {
            paddingTop: Math.max(insets.top + 16, 24),
            paddingBottom: Math.max(insets.bottom + 16, 24),
            paddingLeft: Math.max(insets.left + 20, 20),
            paddingRight: Math.max(insets.right + 20, 20),
          },
        ]}
        accessibilityViewIsModal={true}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />

        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Text
                maxFontSizeMultiplier={1.25}
                style={styles.title}
                accessibilityRole="header"
              >
                SMUCT Grading Policy
              </Text>
              <Text maxFontSizeMultiplier={1.25} style={styles.subtitle}>
                UGC standard 4.00 grading scale
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              hitSlop={4}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressed,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close grading scale modal"
            >
              <Feather name="x" size={18} color={CGPA_THEME.deepNavy} />
            </Pressable>
          </View>

          <View style={styles.tableHeaderRow}>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.colHeader, styles.colGrade]}
            >
              GRADE
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.colHeader, styles.colPoint]}
            >
              POINT
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.colHeader, styles.colMarks]}
            >
              MARKS RANGE
            </Text>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {GRADE_SCALE_ITEMS.map((g) => {
              const toneStyle = CGPA_TONE_STYLES[g.tone];
              return (
                <View
                  key={g.grade}
                  style={styles.row}
                  accessible={true}
                  accessibilityLabel={`Grade ${g.grade}, ${g.point.toFixed(2)} grade points, marks ${g.marks}`}
                >
                  <View
                    style={[
                      styles.gradeBadge,
                      { backgroundColor: toneStyle.surface },
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[styles.gradeText, { color: toneStyle.text }]}
                    >
                      {g.grade}
                    </Text>
                  </View>

                  <Text maxFontSizeMultiplier={1.25} style={styles.pointText}>
                    {g.point.toFixed(2)} GP
                  </Text>
                  <Text maxFontSizeMultiplier={1.25} style={styles.marksText}>
                    {g.marks}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          <Pressable
            style={({ pressed }) => [styles.doneBtn, pressed && styles.pressed]}
            android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
            onPress={onClose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close grading policy"
          >
            <Text maxFontSizeMultiplier={1.25} style={styles.doneBtnText}>
              Understood
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: CGPA_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "100%",
    backgroundColor: CGPA_THEME.white,
    borderRadius: CGPA_THEME.cardRadius,
    padding: 20,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    ...CGPA_THEME.shadow,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 10,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: CGPA_THEME.deepNavy,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    color: CGPA_THEME.subtleText,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CGPA_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  tableHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: CGPA_THEME.surfaceMuted,
    marginBottom: 4,
  },
  colHeader: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: CGPA_THEME.subtleText,
    letterSpacing: 0.7,
  },
  colGrade: {
    width: 52,
  },
  colPoint: {
    width: 80,
  },
  colMarks: {
    flex: 1,
    textAlign: "right",
  },
  list: {
    flexShrink: 1,
  },
  listContent: {
    paddingVertical: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: CGPA_THEME.softSurface,
  },
  gradeBadge: {
    width: 40,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  gradeText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    includeFontPadding: false,
  },
  pointText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: CGPA_THEME.neutralText,
    width: 80,
    fontVariant: ["tabular-nums"],
  },
  marksText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: CGPA_THEME.subtleText,
    flex: 1,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  doneBtn: {
    backgroundColor: CGPA_THEME.primaryBlue,
    borderRadius: 14,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    overflow: "hidden",
  },
  doneBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: CGPA_THEME.white,
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.85,
  },
});
