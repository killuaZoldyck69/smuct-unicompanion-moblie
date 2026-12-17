import React from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

interface UnsubmitConfirmModalProps {
  visible: boolean;
  mode: "unsubmit" | "discard";
  driveFileCount: number;
  isPending: boolean;
  onCancel: () => void;
  onUnsubmitToEdit: () => void;
  onUnsubmitAndDeleteAll: () => void;
}

export const UnsubmitConfirmModal: React.FC<UnsubmitConfirmModalProps> =
  React.memo(
    ({
      visible,
      mode,
      driveFileCount,
      isPending,
      onCancel,
      onUnsubmitToEdit,
      onUnsubmitAndDeleteAll,
    }) => {
      const insets = useSafeAreaInsets();
      useModalStatusBar(visible, "light-content", "dark-content");
      const nativeVisible = useStatusBarSyncedModalVisible(visible);
      const isDiscard = mode === "discard";
      const fileCountNote =
        driveFileCount > 0
          ? `${driveFileCount} uploaded Google Drive file${driveFileCount > 1 ? "s" : ""} will be permanently deleted.`
          : "All attached files, links, and notes for this submission will be removed.";

      return (
        <Modal
          visible={nativeVisible}
          transparent={true}
          animationType="fade"
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          onRequestClose={() => {
            if (!isPending) onCancel();
          }}
        >
          {visible && <ExpoStatusBar style="light" />}
          <View style={styles.backdrop} accessibilityViewIsModal={true}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              disabled={isPending}
              onPress={onCancel}
              accessible={false}
            />

            <View style={styles.card}>
              <View style={styles.iconCircle}>
                <Feather
                  name={isDiscard ? "trash-2" : "rotate-ccw"}
                  size={20}
                  color={isDiscard ? colors.semantic.red.deep : colors.semantic.amber.darkText}
                />
              </View>

              <Text style={styles.title}>
                {isDiscard ? "Discard Submission Draft?" : "Unsubmit Coursework?"}
              </Text>
              <Text style={styles.subtitle}>
                {isDiscard
                  ? `This clears your saved draft so you can start fresh. ${fileCountNote}`
                  : "Unsubmit to edit your files before the deadline, or withdraw your submission and delete all attached Drive files."}
              </Text>

              {!isDiscard && (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={onUnsubmitToEdit}
                  disabled={isPending}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Unsubmit to edit submission"
                >
                  <Feather
                    name="edit-3"
                    size={15}
                    color={colors.white}
                    style={styles.btnIcon}
                  />
                  <Text style={styles.primaryBtnText}>Unsubmit to Edit</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.dangerBtn}
                onPress={onUnsubmitAndDeleteAll}
                disabled={isPending}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={
                  isDiscard
                    ? "Discard draft and delete Google Drive files"
                    : "Unsubmit and delete all work"
                }
              >
                {isPending ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Feather
                      name="trash-2"
                      size={15}
                      color={colors.white}
                      style={styles.btnIcon}
                    />
                    <Text style={styles.dangerBtnText}>
                      {isDiscard
                        ? "Discard Draft & Delete Files"
                        : "Unsubmit & Delete All Work"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onCancel}
                disabled={isPending}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.cancelBtnText}>
                  {isDiscard ? "Keep Draft" : "Cancel"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          {visible && (
            <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
          )}
        </Modal>
      );
    },
  );

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.inkAlpha40,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: "center",
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.semantic.amber.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyDeep,
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate600,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  primaryBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.navyDeep,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  primaryBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
  dangerBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.semantic.red.deep,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  dangerBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
  cancelBtn: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.slate100,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.slate700,
  },
  btnIcon: {
    marginRight: 8,
  },
});
