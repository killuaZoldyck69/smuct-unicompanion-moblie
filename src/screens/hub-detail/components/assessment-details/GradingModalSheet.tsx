import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import {
  MAX_GRADE_FEEDBACK_LENGTH,
  parseValidGradeMarks,
  sanitizeMarksInput,
} from "../classwork/classwork-logic";
import { GradingStudentTarget } from "./types";

interface GradingModalSheetProps {
  target: GradingStudentTarget | null;
  totalMarks: number;
  initialMarks?: number | null;
  initialFeedback?: string | null;
  isPending: boolean;
  onClose: () => void;
  onSave: (marks: number, feedback?: string) => void;
}

export const GradingModalSheet: React.FC<GradingModalSheetProps> = ({
  target,
  totalMarks,
  initialMarks,
  initialFeedback,
  isPending,
  onClose,
  onSave,
}) => {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const [marksStr, setMarksStr] = useState("");
  const [feedback, setFeedback] = useState("");
  const [avatarError, setAvatarError] = useState(false);
  const feedbackInputRef = useRef<TextInput>(null);

  useModalStatusBar(Boolean(target), "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(Boolean(target));

  useEffect(() => {
    if (target) {
      setMarksStr(
        initialMarks !== undefined && initialMarks !== null
          ? String(initialMarks)
          : "",
      );
      setFeedback(initialFeedback || "");
      setAvatarError(false);
    }
  }, [target, initialMarks, initialFeedback]);

  if (!target) return null;

  const trimmedMarks = marksStr.trim();
  const isMarksInvalid =
    trimmedMarks.length > 0 && parseValidGradeMarks(trimmedMarks, totalMarks) === null;
  const studentInitial = target.name.trim().charAt(0).toUpperCase() || "S";
  const hasAvatar = Boolean(target.avatar) && !avatarError;

  const handleValidateAndSave = () => {
    if (isPending) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect to the internet before saving grades.",
      });
      return;
    }

    if (!trimmedMarks) {
      Toast.show({
        type: "error",
        text1: "Marks Required",
        text2: "Please enter a valid numeric mark for this student.",
      });
      return;
    }

    const num = parseValidGradeMarks(trimmedMarks, totalMarks);
    if (num === null) {
      const parsed = Number(trimmedMarks);
      Toast.show({
        type: "error",
        text1:
          Number.isFinite(parsed) && parsed > totalMarks
            ? "Marks Exceeded"
            : "Invalid Marks",
        text2:
          Number.isFinite(parsed) && parsed > totalMarks
            ? `Marks cannot exceed the maximum mark of ${totalMarks}.`
            : `Marks must be between 0 and ${totalMarks}.`,
      });
      return;
    }

    onSave(
      num,
      feedback.trim().slice(0, MAX_GRADE_FEEDBACK_LENGTH) || undefined,
    );
  };

  return (
    <Modal
      visible={nativeVisible}
      animationType="fade"
      transparent
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      {Boolean(target) && <ExpoStatusBar style="light" />}
      <ModalKeyboardAvoidingView
        enabled={Boolean(target)}
        statusBarTranslucent={true}
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top + 16, 24),
            paddingBottom: Math.max(insets.bottom + 16, 24),
          },
        ]}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <View style={styles.keyboardAvoid} pointerEvents="box-none">
          <View style={styles.sheetContainer} accessibilityViewIsModal={true}>
            <View style={styles.headerRow}>
              <Text style={styles.titleText} accessibilityRole="header">
                Grade Submission
              </Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.closeBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close grading modal"
              >
                <Feather name="x" size={18} color={colors.slate600} />
              </TouchableOpacity>
            </View>

            {/* Student Identity Bento Card */}
            <View style={styles.studentCard}>
              {hasAvatar ? (
                <Image
                  source={{ uri: target.avatar || undefined }}
                  style={styles.studentAvatar}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <View style={styles.studentAvatarFallback}>
                  <Text style={styles.studentAvatarText}>{studentInitial}</Text>
                </View>
              )}

              <View style={styles.studentMetaCol}>
                <Text style={styles.studentNameText} numberOfLines={1}>
                  {target.name}
                </Text>
                {target.studentIdDisplay ? (
                  <View style={styles.studentIdBadge}>
                    <Feather
                      name="hash"
                      size={11}
                      color={colors.slate600}
                      importantForAccessibility="no"
                    />
                    <Text style={styles.studentIdBadgeText}>
                      ID: {target.studentIdDisplay}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.studentFallbackMeta}>
                    Enrolled Student
                  </Text>
                )}
              </View>
            </View>

            {/* Marks Input */}
            <Text style={styles.inputLabel}>
              Marks (Out of {totalMarks}){" "}
              <Text style={styles.requiredMark}>*</Text>
            </Text>
            <View style={styles.marksInputRow}>
              <TextInput
                style={[
                  styles.marksInput,
                  isMarksInvalid && styles.marksInputError,
                ]}
                placeholder={`0 - ${totalMarks}`}
                placeholderTextColor={colors.slate400}
                value={marksStr}
                onChangeText={(text) => {
                  setMarksStr(sanitizeMarksInput(text));
                }}
                keyboardType="decimal-pad"
                returnKeyType="next"
                onSubmitEditing={() => feedbackInputRef.current?.focus()}
                accessibilityLabel={`Marks out of ${totalMarks} for ${target.name}`}
              />
              <Text style={styles.marksSuffix}>/ {totalMarks} Marks</Text>
            </View>
            {isMarksInvalid && (
              <View style={styles.errorHintRow} accessibilityRole="alert">
                <Feather
                  name="alert-circle"
                  size={12}
                  color={colors.semantic.red.accent}
                  importantForAccessibility="no"
                />
                <Text style={styles.errorHintText}>
                  Marks must be between 0 and {totalMarks}
                </Text>
              </View>
            )}

            {/* Feedback Input */}
            <Text style={styles.inputLabel}>Instructor Feedback (Optional)</Text>
            <TextInput
              ref={feedbackInputRef}
              style={styles.feedbackInput}
              placeholder="Add comments, corrections, or encouraging feedback..."
              placeholderTextColor={colors.slate400}
              value={feedback}
              onChangeText={setFeedback}
              maxLength={MAX_GRADE_FEEDBACK_LENGTH}
              multiline
              numberOfLines={3}
              accessibilityLabel={`Instructor feedback for ${target.name}`}
            />

            {/* Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onClose}
                disabled={isPending}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleValidateAndSave}
                disabled={isPending}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Save Grade"
              >
                {isPending ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveBtnText}>Save Grade</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ModalKeyboardAvoidingView>

      {Boolean(target) && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  keyboardAvoid: {
    width: "100%",
    maxWidth: 440,
    justifyContent: "center",
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.slate200,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  titleText: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  studentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  studentAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  studentAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.semantic.blue.soft,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    alignItems: "center",
    justifyContent: "center",
  },
  studentAvatarText: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.semantic.blue.deep,
  },
  studentMetaCol: {
    flex: 1,
    gap: 4,
  },
  studentNameText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: colors.navyInk,
  },
  studentIdBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 3,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  studentIdBadgeText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
  },
  studentFallbackMeta: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: colors.slate500,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
    marginBottom: 6,
    marginTop: 6,
  },
  requiredMark: {
    color: colors.semantic.red.solid,
  },
  marksInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  marksInput: {
    backgroundColor: colors.slate50,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: 120,
    fontFamily,
    fontSize: 15,
    color: colors.navyInk,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  marksInputError: {
    borderColor: colors.semantic.red.solid,
    backgroundColor: colors.semantic.red.tint,
    color: colors.semantic.red.accent,
  },
  marksSuffix: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate500,
  },
  errorHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  errorHintText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.semantic.red.accent,
  },
  feedbackInput: {
    backgroundColor: colors.slate50,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    borderRadius: 12,
    padding: 12,
    fontFamily,
    fontSize: 13,
    color: colors.navyInk,
    height: 84,
    textAlignVertical: "top",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.slate700,
  },
  saveBtn: {
    flex: 1.4,
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: colors.semantic.emerald.darker,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  saveBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.white,
  },
});
