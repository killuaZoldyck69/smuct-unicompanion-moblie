import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { NormalizedNotice } from "../types";
import { fontFamily, NOTICE_COLORS } from "../constants";

export interface DeleteNoticeModalProps {
  visible: boolean;
  notice: NormalizedNotice | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteNoticeModal = React.memo(function DeleteNoticeModal({
  visible,
  notice,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteNoticeModalProps) {
  useModalStatusBar(visible, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);

  const handleDismiss = useCallback(() => {
    if (!isDeleting) {
      onClose();
    }
  }, [isDeleting, onClose]);

  if (!visible || !notice) return null;

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleDismiss}
      statusBarTranslucent={true}
    >
      <View style={styles.confirmOverlay} accessibilityViewIsModal={true}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleDismiss}
          accessible={false}
        />

        <View style={styles.confirmCard}>
          <View style={styles.confirmIconHalo}>
            <View style={styles.confirmIconCircle}>
              <Feather
                name="trash-2"
                size={24}
                color={colors.semantic.red.accent}
              />
            </View>
          </View>

          <Text style={styles.confirmTitle} maxFontSizeMultiplier={1.3}>
            Delete Official Notice?
          </Text>
          <Text style={styles.confirmMessage}>
            Are you sure you want to permanently delete this notice? This action
            will remove it from the digital noticeboard for all students and
            faculty and cannot be undone.
          </Text>

          <View style={styles.confirmNoticePreview}>
            <View style={styles.confirmNoticeIconBox}>
              <Feather
                name="file-text"
                size={14}
                color={colors.semantic.blue.accent}
              />
            </View>
            <View style={styles.previewTextCol}>
              <Text style={styles.confirmNoticeTitle} numberOfLines={1}>
                {notice.title}
              </Text>
              <Text style={styles.confirmNoticeSub} numberOfLines={1}>
                {notice.referenceNo ? `Ref: ${notice.referenceNo} • ` : ""}
                {notice.formattedDate}
              </Text>
            </View>
          </View>

          <View style={styles.confirmActionsRow}>
            <TouchableOpacity
              style={styles.confirmCancelBtn}
              onPress={handleDismiss}
              disabled={isDeleting}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel delete notice"
            >
              <Text
                style={styles.confirmCancelBtnText}
                maxFontSizeMultiplier={1.3}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmDeleteBtn}
              onPress={onConfirm}
              disabled={isDeleting}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Confirm delete notice"
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={NOTICE_COLORS.white} />
              ) : (
                <>
                  <Feather
                    name="trash-2"
                    size={15}
                    color={NOTICE_COLORS.white}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={styles.confirmDeleteBtnText}
                    maxFontSizeMultiplier={1.3}
                  >
                    Delete Notice
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  confirmOverlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: NOTICE_COLORS.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
    alignItems: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
  },
  confirmIconHalo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  confirmIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.semantic.red.border,
  },
  confirmTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "900",
    color: NOTICE_COLORS.deepNavy,
    marginBottom: 8,
    textAlign: "center",
  },
  confirmMessage: {
    fontFamily,
    fontSize: 13,
    color: NOTICE_COLORS.subtleText,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  confirmNoticePreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: "100%",
    marginBottom: 20,
  },
  confirmNoticeIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.semantic.blue.tint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  previewTextCol: {
    flex: 1,
  },
  confirmNoticeTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: NOTICE_COLORS.deepNavy,
  },
  confirmNoticeSub: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: NOTICE_COLORS.subtleText,
    marginTop: 2,
  },
  confirmActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.slate600,
  },
  confirmDeleteBtn: {
    flex: 1.25,
    flexDirection: "row",
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: colors.semantic.red.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.semantic.red.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  confirmDeleteBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: NOTICE_COLORS.white,
  },
});
