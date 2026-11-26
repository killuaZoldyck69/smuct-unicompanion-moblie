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

interface GradePickerModalProps {
  visible: boolean;
  selectedGrade: string;
  onSelectGrade: (grade: string) => void;
  onClose: () => void;
}

export const GradePickerModal = React.memo(function GradePickerModal({
  visible,
  selectedGrade,
  onSelectGrade,
  onClose,
}: GradePickerModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay} accessibilityViewIsModal={true}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />

        <View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom > 0 ? insets.bottom + 8 : 18,
              paddingLeft: Math.max(insets.left + 20, 20),
              paddingRight: Math.max(insets.right + 20, 20),
            },
          ]}
        >
          <View style={styles.sheetHandle} />

          <View style={styles.header}>
            <Text
              maxFontSizeMultiplier={1.25}
              style={styles.title}
              accessibilityRole="header"
            >
              Select Expected Grade
            </Text>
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
              accessibilityLabel="Close grade selector"
            >
              <Feather name="x" size={18} color={CGPA_THEME.deepNavy} />
            </Pressable>
          </View>

          {selectedGrade.length > 0 && (
            <Pressable
              style={({ pressed }) => [
                styles.clearGradeBtn,
                pressed && styles.pressed,
              ]}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              onPress={() => onSelectGrade("")}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear selected grade (Not graded yet)"
            >
              <Feather
                name="slash"
                size={15}
                color={CGPA_THEME.subtleText}
              />
              <Text
                maxFontSizeMultiplier={1.25}
                style={styles.clearGradeBtnText}
              >
                Clear Grade (Not Graded Yet)
              </Text>
            </Pressable>
          )}

          <ScrollView
            style={styles.gradesList}
            contentContainerStyle={styles.gradesListContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {GRADE_SCALE_ITEMS.map((item) => {
              const toneStyle = CGPA_TONE_STYLES[item.tone];
              const isSelected = selectedGrade === item.grade;
              return (
                <Pressable
                  key={item.grade}
                  style={({ pressed }) => [
                    styles.gradeRow,
                    isSelected && {
                      backgroundColor: toneStyle.surface,
                      borderColor: toneStyle.border,
                    },
                    pressed && styles.pressed,
                  ]}
                  android_ripple={{
                    color: CGPA_THEME.ripple,
                    borderless: false,
                  }}
                  onPress={() => onSelectGrade(item.grade)}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Grade ${item.grade}, ${item.point.toFixed(2)} grade points, ${item.marks}`}
                >
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: toneStyle.surface },
                    ]}
                  >
                    <Text
                      maxFontSizeMultiplier={1.2}
                      style={[styles.badgeText, { color: toneStyle.text }]}
                    >
                      {item.grade}
                    </Text>
                  </View>

                  <View style={styles.details}>
                    <Text
                      maxFontSizeMultiplier={1.25}
                      style={styles.pointsText}
                    >
                      Grade Point: {item.point.toFixed(2)}
                    </Text>
                    <Text maxFontSizeMultiplier={1.25} style={styles.marksText}>
                      {item.marks}
                    </Text>
                  </View>

                  {isSelected && (
                    <View style={styles.selectedCheckWrap}>
                      <Feather
                        name="check"
                        size={16}
                        color={toneStyle.text}
                      />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: CGPA_THEME.scrim,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  sheet: {
    width: "100%",
    maxWidth: 560,
    backgroundColor: CGPA_THEME.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    maxHeight: "82%",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: CGPA_THEME.borderColor,
    ...CGPA_THEME.shadow,
  },
  sheetHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: CGPA_THEME.borderColor,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    flex: 1,
    flexShrink: 1,
    paddingRight: 10,
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 24,
    color: CGPA_THEME.deepNavy,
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
  clearGradeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    marginBottom: 10,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  clearGradeBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: CGPA_THEME.deepNavy,
    includeFontPadding: false,
  },
  gradesList: {
    flexGrow: 0,
  },
  gradesListContent: {
    paddingBottom: 6,
  },
  gradeRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 58,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 6,
    backgroundColor: CGPA_THEME.softSurface,
    borderWidth: 1,
    borderColor: CGPA_THEME.surfaceMuted,
    overflow: "hidden",
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  badgeText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    includeFontPadding: false,
  },
  details: {
    flex: 1,
  },
  pointsText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: CGPA_THEME.neutralText,
    fontVariant: ["tabular-nums"],
  },
  marksText: {
    fontFamily,
    fontSize: 12,
    color: CGPA_THEME.subtleText,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  selectedCheckWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.82,
  },
});
