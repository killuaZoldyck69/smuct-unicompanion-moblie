import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { stripHtmlToPlainPreview } from "./stream/stream-logic";

const BENTO = {
  card: colors.white,
  navy: colors.navyInk,
  slate: colors.slate600,
  border: colors.inkAlpha08,
  redSoft: colors.semantic.red.tint,
  redBorder: colors.semantic.red.softBorder,
  redPrimary: colors.semantic.rose.deep,
  canvas: colors.slate50,
};

interface Props {
  isVisible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  announcementContent?: string;
  isPending?: boolean;
  willDeleteFromDrive?: boolean;
}

export default function DeleteAnnouncementModal({
  isVisible,
  onClose,
  onConfirm,
  announcementContent,
  isPending = false,
  willDeleteFromDrive = false,
}: Props) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const previewSnippet =
    stripHtmlToPlainPreview(announcementContent, 120) || null;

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
      {nativeVisible ? <ExpoStatusBar style="light" /> : null}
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
              <Feather name="trash-2" size={22} color={BENTO.redPrimary} />
            </View>
          </View>

          {/* Title & Warning Subtitle */}
          <Text style={styles.titleText}>Delete Announcement?</Text>
          <Text style={styles.subtitleText}>
            {willDeleteFromDrive
              ? "Are you sure you want to delete this announcement? Attached file(s) will also be removed from your connected Google Drive. This action cannot be undone."
              : "Are you sure you want to delete this announcement? This action cannot be undone."}
          </Text>

          {/* Optional Content Preview Snippet */}
          {previewSnippet && (
            <View style={styles.previewBox}>
              <View style={styles.previewHeader}>
                <Feather
                  name="file-text"
                  size={12}
                  color={BENTO.slate}
                  style={{ marginRight: 5 }}
                />
                <Text style={styles.previewLabel}>ANNOUNCEMENT PREVIEW</Text>
              </View>
              <Text style={styles.previewContent} numberOfLines={3}>
                "{previewSnippet}"
              </Text>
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
              accessibilityLabel="Cancel announcement deletion"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deleteBtn,
                isPending && { opacity: 0.75 },
              ]}
              onPress={onConfirm}
              disabled={isPending}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Confirm delete announcement"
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
                    importantForAccessibility="no"
                  />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      {nativeVisible ? (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      ) : null}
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
    backgroundColor: BENTO.card,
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
    elevation: 6,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: BENTO.redSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BENTO.redBorder,
  },
  iconInnerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: BENTO.redPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  titleText: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO.navy,
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtitleText: {
    fontFamily,
    fontSize: 13,
    color: BENTO.slate,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
  },
  previewBox: {
    width: "100%",
    backgroundColor: BENTO.canvas,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BENTO.border,
    borderLeftWidth: 3.5,
    borderLeftColor: BENTO.redPrimary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  previewLabel: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: BENTO.slate,
    letterSpacing: 0.6,
  },
  previewContent: {
    fontFamily,
    fontSize: 12,
    color: colors.slate700,
    lineHeight: 17,
    fontStyle: "italic",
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
    backgroundColor: BENTO.canvas,
    borderWidth: 1,
    borderColor: BENTO.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.slate,
  },
  deleteBtn: {
    flex: 1.2,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: BENTO.redPrimary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: BENTO.redPrimary,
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
