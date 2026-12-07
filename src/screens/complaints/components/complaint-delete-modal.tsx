import React, { useCallback, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { extractComplaintErrorMessage } from "@/features/complaints/complaint-logic";
import { useDeleteComplaint } from "@/features/complaints/useComplaints";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { COMPLAINT_THEME } from "../constants";
import type { PostCloseToastPayload } from "../hooks/use-complaints-controller";

interface ComplaintDeleteModalProps {
  visible: boolean;
  complaint: ComplaintItem | null;
  onClose: () => void;
  onSuccessToast?: (payload: PostCloseToastPayload) => void;
}

export const ComplaintDeleteModal = React.memo(function ComplaintDeleteModal({
  visible,
  complaint,
  onClose,
  onSuccessToast,
}: ComplaintDeleteModalProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const isModalVisible = visible && Boolean(complaint);

  useModalStatusBar(isModalVisible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(isModalVisible);

  const deletingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { mutateAsync: deleteComplaintAsync, isPending: isDeleting } =
    useDeleteComplaint();

  useEffect(() => {
    if (isModalVisible) {
      deletingRef.current = false;
    }
  }, [isModalVisible]);

  const handleRequestClose = useCallback(() => {
    if (isDeleting || deletingRef.current) return;
    onClose();
  }, [isDeleting, onClose]);

  const handleDelete = useCallback(async () => {
    if (!complaint || isDeleting || deletingRef.current) return;

    if (isOffline) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Reconnect to the internet before deleting this complaint.",
        visibilityTime: 3500,
      });
      return;
    }

    deletingRef.current = true;
    const ticketTag = complaint.id.slice(0, 8).toUpperCase();

    try {
      await deleteComplaintAsync(complaint.id);
      if (!isMountedRef.current) return;
      onClose();
      onSuccessToast?.({
        type: "success",
        text1: "Complaint Deleted",
        text2: `Ticket #${ticketTag} has been removed.`,
      });
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "Deletion Failed",
        text2: extractComplaintErrorMessage(
          err,
          "Could not delete complaint.",
        ),
        visibilityTime: 4500,
      });
    } finally {
      deletingRef.current = false;
    }
  }, [
    complaint,
    deleteComplaintAsync,
    isDeleting,
    isOffline,
    onClose,
    onSuccessToast,
  ]);

  return (
    <Modal
      visible={syncedVisible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={handleRequestClose}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 12,
            paddingLeft: Math.max(insets.left, 24),
            paddingRight: Math.max(insets.right, 24),
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          disabled={isDeleting}
          onPress={handleRequestClose}
          accessible={false}
        />

        <View style={styles.dialogCard}>
          <View style={styles.iconCircle}>
            <Feather
              name="trash-2"
              size={24}
              color={COMPLAINT_THEME.danger}
            />
          </View>

          <Text style={styles.title}>Delete Complaint?</Text>
          <Text style={styles.subtitle}>
            Are you sure you want to permanently delete:
          </Text>

          <View style={styles.titlePreviewBox}>
            <Text style={styles.titlePreviewText} numberOfLines={2}>
              &ldquo;{complaint?.title ?? ""}&rdquo;
            </Text>
          </View>

          <Text style={styles.warningNote}>
            This action cannot be undone and will remove the complaint from
            review.
          </Text>

          {isOffline && (
            <View
              style={styles.offlineBanner}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              <Feather
                name="wifi-off"
                size={13}
                color={COMPLAINT_THEME.offlineAccent}
              />
              <Text style={styles.offlineBannerText}>
                You are offline. Reconnect to delete.
              </Text>
            </View>
          )}

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleRequestClose}
              disabled={isDeleting}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel deletion"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deleteBtn,
                (isDeleting || isOffline) && styles.deleteBtnDisabled,
              ]}
              onPress={handleDelete}
              disabled={isDeleting}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Confirm delete complaint"
            >
              {isDeleting ? (
                <ActivityIndicator
                  size="small"
                  color={COMPLAINT_THEME.white}
                />
              ) : (
                <Text style={styles.deleteBtnText}>Delete</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
      {syncedVisible ? (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 12, 44)} />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: COMPLAINT_THEME.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    ...COMPLAINT_THEME.heroShadow,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COMPLAINT_THEME.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textMuted,
    textAlign: "center",
    marginBottom: 10,
  },
  titlePreviewBox: {
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderSubtle,
    width: "100%",
    marginBottom: 10,
  },
  titlePreviewText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
    textAlign: "center",
  },
  warningNote: {
    fontFamily,
    fontSize: 11.5,
    color: COMPLAINT_THEME.danger,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 16,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    width: "100%",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COMPLAINT_THEME.offlineBg,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.offlineBorder,
    marginBottom: 14,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: COMPLAINT_THEME.offlineText,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: COMPLAINT_THEME.textBody,
  },
  deleteBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.danger,
    alignItems: "center",
    justifyContent: "center",
    ...COMPLAINT_THEME.shadow,
  },
  deleteBtnDisabled: {
    opacity: 0.6,
  },
  deleteBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
  },
});
