import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { AssessmentData } from "./types";
import { getAssessmentTypeConfig, formatDueDate } from "./utils";

interface Props {
  isVisible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  assessment?: AssessmentData | null;
  isPending?: boolean;
  willDeleteFromDrive?: boolean;
}

export function DeleteCourseworkModal({
  isVisible,
  onClose,
  onConfirm,
  assessment,
  isPending = false,
  willDeleteFromDrive = false,
}: Props) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);
  const typeConfig = assessment ? getAssessmentTypeConfig(assessment.type) : null;

  return (
    <Modal
      visible={nativeVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={() => {
        if (!isPending) onClose();
      }}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      {isVisible && <ExpoStatusBar style="light" />}
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top + 16, 24),
            paddingBottom: Math.max(insets.bottom + 16, 24),
            paddingLeft: Math.max(insets.left + 16, 16),
            paddingRight: Math.max(insets.right + 16, 16),
          },
        ]}
        accessibilityViewIsModal={true}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={isPending ? undefined : onClose}
          accessible={false}
        />
        <View style={styles.modalContent}>
          {/* Top Decorative Alert Icon */}
          <View style={styles.iconCircle}>
            <View style={styles.iconInnerCircle}>
              <Feather
                name="trash-2"
                size={22}
                color={colors.semantic.red.accent}
              />
            </View>
          </View>

          {/* Title & Warning Subtitle */}
          <Text style={styles.titleText}>Delete Coursework?</Text>
          <Text style={styles.subtitleText}>
            {willDeleteFromDrive
              ? "Are you sure you want to delete this coursework? Attached Drive file(s), student submissions, and records will be permanently removed."
              : "Are you sure you want to delete this coursework? All student submissions and records will be permanently removed."}
          </Text>

          {/* Coursework Details Preview Card */}
          {assessment && (
            <View style={styles.previewBox}>
              <View style={styles.previewHeader}>
                {typeConfig && (
                  <View
                    style={[
                      styles.typePill,
                      { backgroundColor: typeConfig.badgeBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typePillText,
                        { color: typeConfig.badgeText },
                      ]}
                    >
                      {typeConfig.label}
                    </Text>
                  </View>
                )}
                {assessment.totalMarks !== undefined && (
                  <Text style={styles.marksText}>
                    Max Marks: {assessment.totalMarks}
                  </Text>
                )}
              </View>
              <Text style={styles.previewTitle} numberOfLines={2}>
                {assessment.title}
              </Text>
              <View style={styles.dueRow}>
                <Feather
                  name="calendar"
                  size={11.5}
                  color={colors.slate500}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.dueText}>
                  Due: {formatDueDate(assessment.deadline)}
                </Text>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={isPending}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel coursework deletion"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.deleteBtn, isPending && { opacity: 0.75 }]}
              onPress={onConfirm}
              disabled={isPending}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Confirm delete coursework"
            >
              {isPending ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Feather
                    name="trash-2"
                    size={14}
                    color={colors.white}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      {isVisible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 24,
    width: "100%",
    maxWidth: 340,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: "center",
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
    elevation: 4,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.semantic.red.softBorder,
  },
  iconInnerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.semantic.red.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  titleText: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtitleText: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
  },
  previewBox: {
    width: "100%",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    borderLeftWidth: 3.5,
    borderLeftColor: colors.semantic.red.accent,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 18,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 9999,
  },
  typePillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
  },
  marksText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate500,
  },
  previewTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.navyInk,
    lineHeight: 19,
    marginBottom: 4,
  },
  dueRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  dueText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: colors.slate500,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
  },
  deleteBtn: {
    flex: 1.2,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.semantic.red.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.semantic.red.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 3,
  },
  deleteBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
