import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { GradingStudentTarget } from "./types";
import {
  MAX_GRADE_FEEDBACK_LENGTH,
  parseValidGradeMarks,
  sanitizeMarksInput,
} from "../classwork/classwork-logic";
import { fontFamily } from "@/theme/typography";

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

  useEffect(() => {
    if (target) {
      setMarksStr(
        initialMarks !== undefined && initialMarks !== null
          ? String(initialMarks)
          : ""
      );
      setFeedback(initialFeedback || "");
    }
  }, [target, initialMarks, initialFeedback]);

  if (!target) return null;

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

    const trimmed = marksStr.trim();
    if (!trimmed) {
      Toast.show({
        type: "error",
        text1: "Marks Required",
        text2: "Please enter a valid numeric mark for this student.",
      });
      return;
    }

    const num = parseValidGradeMarks(trimmed, totalMarks);
    if (num === null) {
      const parsed = Number(trimmed);
      Toast.show({
        type: "error",
        text1: Number.isFinite(parsed) && parsed > totalMarks ? "Marks Exceeded" : "Invalid Marks",
        text2:
          Number.isFinite(parsed) && parsed > totalMarks
            ? `Marks cannot exceed the maximum mark of ${totalMarks}.`
            : `Marks must be between 0 and ${totalMarks}.`,
      });
      return;
    }

    onSave(num, feedback.trim().slice(0, MAX_GRADE_FEEDBACK_LENGTH) || undefined);
  };

  return (
    <Modal
      visible={!!target}
      animationType="fade"
      transparent
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <ExpoStatusBar style="light" />
      <ModalKeyboardAvoidingView
        enabled={!!target}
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
          <View style={styles.sheetContainer}>
              {/* Header */}
              <View style={styles.headerRow}>
                <Text style={styles.titleText}>Grade Submission</Text>
                <TouchableOpacity
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={styles.closeBtn}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close grading modal"
                >
                  <Feather name="x" size={18} color="#64748b" />
                </TouchableOpacity>
              </View>

              <Text style={styles.studentNameSubtitle}>Student: {target.name}</Text>

              {/* Marks Input */}
              <Text style={styles.inputLabel}>
                Marks (Out of {totalMarks}) <Text style={{ color: "#ef4444" }}>*</Text>
              </Text>
              <View style={styles.marksInputRow}>
                <TextInput
                  style={styles.marksInput}
                  placeholder={`0 - ${totalMarks}`}
                  placeholderTextColor="#94a3b8"
                  value={marksStr}
                  onChangeText={(text) => {
                    setMarksStr(sanitizeMarksInput(text));
                  }}
                  keyboardType="decimal-pad"
                />
                <Text style={styles.marksSuffix}>/ {totalMarks} Marks</Text>
              </View>

              {/* Feedback Input */}
              <Text style={styles.inputLabel}>Instructor Feedback (Optional)</Text>
              <TextInput
                style={styles.feedbackInput}
                placeholder="Add comments, corrections, or encouraging feedback..."
                placeholderTextColor="#94a3b8"
                value={feedback}
                onChangeText={setFeedback}
                maxLength={MAX_GRADE_FEEDBACK_LENGTH}
                multiline
                numberOfLines={3}
              />

              {/* Actions */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  disabled={isPending}
                  activeOpacity={0.7}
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
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.saveBtnText}>Save Grade</Text>
                  )}
                </TouchableOpacity>
              </View>
          </View>
        </View>
      </ModalKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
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
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  titleText: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: "#0f172a",
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  studentNameSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: "#2563eb",
    marginBottom: 14,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 6,
    marginTop: 8,
  },
  marksInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  marksInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: 120,
    fontSize: 15,
    color: "#0f172a",
    fontWeight: "700",
  },
  marksSuffix: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#64748b",
  },
  feedbackInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: "#0f172a",
    height: 80,
    textAlignVertical: "top",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
  },
  saveBtn: {
    flex: 1.4,
    backgroundColor: "#16a34a",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  saveBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: "#ffffff",
  },
});
