import React, { memo } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BLOOD_THEME, fontFamily } from "../constants";

interface BloodConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText: string;
  confirmColor?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const BloodConfirmModal = memo(function BloodConfirmModal({
  visible,
  title,
  message,
  confirmText,
  confirmColor = BLOOD_THEME.crimson,
  onConfirm,
  onCancel,
}: BloodConfirmModalProps) {
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(visible, "light-content", "dark-content");

  const isDanger = confirmColor === BLOOD_THEME.crimson;

  return (
    <Modal
      visible={syncedVisible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onCancel}
          accessible={false}
        />
        <View style={styles.card}>
          <View
            style={[
              styles.iconBox,
              isDanger ? styles.iconBoxDanger : styles.iconBoxSuccess,
            ]}
          >
            <Feather
              name={isDanger ? "trash-2" : "check-circle"}
              size={24}
              color={isDanger ? BLOOD_THEME.crimson : BLOOD_THEME.emerald}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancel}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel confirmation"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: confirmColor }]}
              onPress={onConfirm}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={confirmText}
            >
              <Text style={styles.submitBtnText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: BLOOD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    ...BLOOD_THEME.shadow,
  },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  iconBoxDanger: {
    backgroundColor: BLOOD_THEME.roseBg,
  },
  iconBoxSuccess: {
    backgroundColor: BLOOD_THEME.emeraldTint,
  },
  title: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    marginBottom: 6,
    textAlign: "center",
  },
  message: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
  submitBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    ...BLOOD_THEME.shadow,
  },
  submitBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
});
