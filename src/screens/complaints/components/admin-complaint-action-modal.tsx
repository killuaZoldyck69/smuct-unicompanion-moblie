import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  COMPLAINT_LIMITS,
  extractComplaintErrorMessage,
  resolveAdminRemarksPayload,
} from "@/features/complaints/complaint-logic";
import {
  useDeleteComplaint,
  useUpdateComplaintStatus,
} from "@/features/complaints/useComplaints";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { COMPLAINT_THEME } from "../constants";
import type { AdminComplaintActionType } from "../hooks/use-admin-complaints-controller";
import type { PostCloseToastPayload } from "../hooks/use-complaints-controller";

export interface AdminComplaintActionModalProps {
  visible: boolean;
  actionItem: ComplaintItem | null;
  actionType: AdminComplaintActionType;
  onClose: () => void;
  onSuccessToast?: (payload: PostCloseToastPayload) => void;
}

const ACTION_VISUALS = {
  ACCEPT: {
    icon: "check" as const,
    iconBg: COMPLAINT_THEME.statusAccepted.bg,
    iconColor: COMPLAINT_THEME.statusAccepted.color,
    confirmBg: COMPLAINT_THEME.statusAccepted.color,
    title: "Accept Complaint Ticket",
    confirmLabel: "Accept Ticket",
    confirmA11yLabel: "Confirm accept complaint",
    remarksLabel: "Administrative Notes (Optional)",
    remarksPlaceholder: "Optional internal note...",
  },
  RESOLVE: {
    icon: "check-circle" as const,
    iconBg: COMPLAINT_THEME.statusResolved.bg,
    iconColor: COMPLAINT_THEME.statusResolved.color,
    confirmBg: COMPLAINT_THEME.statusResolved.fill,
    title: "Resolve Complaint",
    confirmLabel: "Mark Resolved",
    confirmA11yLabel: "Confirm resolve complaint",
    remarksLabel: "Official Resolution Response",
    remarksPlaceholder: "Describe actions taken or completion details...",
  },
  REJECT: {
    icon: "x-circle" as const,
    iconBg: COMPLAINT_THEME.statusRejected.bg,
    iconColor: COMPLAINT_THEME.statusRejected.accent,
    confirmBg: COMPLAINT_THEME.statusRejected.accent,
    title: "Reject Complaint",
    confirmLabel: "Reject Ticket",
    confirmA11yLabel: "Confirm reject complaint",
    remarksLabel: "Reason for Rejection",
    remarksPlaceholder: "State reasons why this ticket cannot be addressed...",
  },
  DELETE: {
    icon: "trash-2" as const,
    iconBg: COMPLAINT_THEME.statusRejected.bg,
    iconColor: COMPLAINT_THEME.statusRejected.accent,
    confirmBg: COMPLAINT_THEME.statusRejected.accent,
    title: "Delete Complaint Ticket",
    confirmLabel: "Delete Ticket",
    confirmA11yLabel: "Confirm delete complaint",
    remarksLabel: "",
    remarksPlaceholder: "",
  },
} as const;

export const AdminComplaintActionModal = React.memo(
  function AdminComplaintActionModal({
    visible,
    actionItem,
    actionType,
    onClose,
    onSuccessToast,
  }: AdminComplaintActionModalProps) {
    const insets = useSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const { isOffline } = useNetworkStatus();

    const isModalVisible =
      visible && Boolean(actionItem) && Boolean(actionType);
    const isKeyboardOpen = useSoftKeyboardOpen(isModalVisible);

    useModalStatusBar(isModalVisible, "light-content", "dark-content");
    const syncedVisible = useStatusBarSyncedModalVisible(isModalVisible);

    const [adminRemarksInput, setAdminRemarksInput] = useState("");
    const mutatingRef = useRef(false);
    const isMountedRef = useRef(true);

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
      };
    }, []);

    useEffect(() => {
      if (!isModalVisible) return;
      mutatingRef.current = false;
      if (actionType === "RESOLVE" || actionType === "REJECT") {
        setAdminRemarksInput(actionItem?.adminRemarks || "");
      } else {
        setAdminRemarksInput("");
      }
    }, [isModalVisible, actionItem, actionType]);

    const { mutateAsync: updateStatusAsync, isPending: isUpdatingStatus } =
      useUpdateComplaintStatus();
    const { mutateAsync: deleteComplaintAsync, isPending: isDeleting } =
      useDeleteComplaint();

    const isActionLoading = isUpdatingStatus || isDeleting;

    const handleRequestClose = useCallback(() => {
      if (isActionLoading || mutatingRef.current) return;
      Keyboard.dismiss();
      onClose();
    }, [isActionLoading, onClose]);

    const handleConfirm = useCallback(async () => {
      if (
        !actionItem ||
        !actionType ||
        isActionLoading ||
        mutatingRef.current
      ) {
        return;
      }

      if (isOffline) {
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: "Reconnect to the internet before performing this action.",
          visibilityTime: 3500,
        });
        return;
      }

      mutatingRef.current = true;
      const ticketTag = actionItem.id.slice(0, 8).toUpperCase();

      try {
        let successConfig: PostCloseToastPayload;

        if (actionType === "DELETE") {
          await deleteComplaintAsync(actionItem.id);
          successConfig = {
            type: "info",
            text1: "Complaint Deleted",
            text2: `Ticket #${ticketTag} has been removed.`,
          };
        } else {
          const nextStatus =
            actionType === "ACCEPT"
              ? "ACCEPTED"
              : actionType === "RESOLVE"
                ? "RESOLVED"
                : "REJECTED";
          const remarksPayload = resolveAdminRemarksPayload(
            adminRemarksInput,
            actionItem.adminRemarks,
          );

          await updateStatusAsync({
            id: actionItem.id,
            data: {
              status: nextStatus,
              ...(remarksPayload !== undefined
                ? { adminRemarks: remarksPayload }
                : {}),
            },
          });

          successConfig =
            actionType === "ACCEPT"
              ? {
                  type: "success",
                  text1: "Complaint Accepted",
                  text2: `Ticket #${ticketTag} has been marked as Accepted.`,
                }
              : actionType === "RESOLVE"
                ? {
                    type: "success",
                    text1: "Complaint Resolved",
                    text2: `Ticket #${ticketTag} marked as Resolved.`,
                  }
                : {
                    type: "info",
                    text1: "Complaint Rejected",
                    text2: `Ticket #${ticketTag} has been rejected.`,
                  };
        }

        if (!isMountedRef.current) return;
        Keyboard.dismiss();
        onClose();
        onSuccessToast?.(successConfig);
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        Toast.hide();
        Toast.show({
          type: "error",
          text1: "Action Failed",
          text2: extractComplaintErrorMessage(err, "Operation failed."),
          visibilityTime: 4500,
        });
      } finally {
        mutatingRef.current = false;
      }
    }, [
      actionItem,
      actionType,
      adminRemarksInput,
      deleteComplaintAsync,
      isActionLoading,
      isOffline,
      onClose,
      onSuccessToast,
      updateStatusAsync,
    ]);

    const visual = ACTION_VISUALS[actionType ?? "DELETE"];
    const ticketTag = actionItem ? actionItem.id.slice(0, 8).toUpperCase() : "";
    const subtitle =
      actionType === "ACCEPT"
        ? `Advance ticket #${ticketTag} ("${actionItem?.title ?? ""}") to Accepted status to begin formal resolution.`
        : actionType === "RESOLVE"
          ? `Mark ticket #${ticketTag} as officially resolved.`
          : actionType === "REJECT"
            ? `Reject ticket #${ticketTag}. The status change will be visible to the complainant.`
            : `Are you sure you want to delete ticket #${ticketTag} ("${actionItem?.title ?? ""}")?`;

    const showRemarksField =
      actionType === "ACCEPT" ||
      actionType === "RESOLVE" ||
      actionType === "REJECT";
    const maxCardHeight = Math.min(
      windowHeight - insets.top - insets.bottom - 48,
      600,
    );

    return (
      <Modal
        visible={syncedVisible}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
        animationType="fade"
        onRequestClose={handleRequestClose}
      >
        <View
          style={[
            styles.modalOverlay,
            {
              paddingTop: Math.max(insets.top, 20) + 12,
              paddingBottom: isKeyboardOpen
                ? 12
                : Math.max(insets.bottom, 20) + 12,
              paddingLeft: Math.max(insets.left, 20),
              paddingRight: Math.max(insets.right, 20),
            },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            disabled={isActionLoading}
            onPress={handleRequestClose}
            accessible={false}
          />

          <ModalKeyboardAvoidingView
            style={styles.keyboardAvoidWrapper}
            pointerEvents="box-none"
          >
            <View style={[styles.modalCard, { maxHeight: maxCardHeight }]}>
              <ScrollView
                style={styles.cardScroll}
                contentContainerStyle={styles.cardScrollContent}
                keyboardShouldPersistTaps="handled"
                bounces={false}
                showsVerticalScrollIndicator={false}
              >
                <View
                  style={[
                    styles.modalIconContainer,
                    { backgroundColor: visual.iconBg },
                  ]}
                >
                  <Feather
                    name={visual.icon}
                    size={26}
                    color={visual.iconColor}
                  />
                </View>

                <Text style={styles.modalTitle}>{visual.title}</Text>
                <Text style={styles.modalSubtitle}>{subtitle}</Text>

                {showRemarksField && (
                  <View style={styles.remarksInputContainer}>
                    <View style={styles.remarksLabelRow}>
                      <Text style={styles.remarksInputLabel}>
                        {visual.remarksLabel}
                      </Text>
                      <Text style={styles.remarksCharCount}>
                        {adminRemarksInput.length}/
                        {COMPLAINT_LIMITS.adminRemarksMax}
                      </Text>
                    </View>
                    <TextInput
                      style={styles.remarksTextInput}
                      placeholder={visual.remarksPlaceholder}
                      placeholderTextColor={COMPLAINT_THEME.textMuted}
                      value={adminRemarksInput}
                      onChangeText={setAdminRemarksInput}
                      editable={!isActionLoading}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      maxLength={COMPLAINT_LIMITS.adminRemarksMax}
                      accessible={true}
                      accessibilityLabel={visual.remarksLabel}
                    />
                  </View>
                )}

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
                      You are offline. Reconnect to perform administrative
                      actions.
                    </Text>
                  </View>
                )}

                <View style={styles.modalButtonRow}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={handleRequestClose}
                    disabled={isActionLoading}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isActionLoading }}
                    accessibilityLabel="Cancel operation"
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.modalConfirmBtn,
                      { backgroundColor: visual.confirmBg },
                      (isActionLoading || isOffline) && styles.btnDisabled,
                    ]}
                    onPress={handleConfirm}
                    disabled={isActionLoading}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{
                      disabled: isActionLoading,
                      busy: isActionLoading,
                    }}
                    accessibilityHint={
                      isOffline
                        ? "Reconnect to the internet to confirm"
                        : undefined
                    }
                    accessibilityLabel={visual.confirmA11yLabel}
                  >
                    {isActionLoading ? (
                      <ActivityIndicator
                        size="small"
                        color={COMPLAINT_THEME.white}
                      />
                    ) : (
                      <Text style={styles.modalConfirmText}>
                        {visual.confirmLabel}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </ModalKeyboardAvoidingView>
        </View>

        {syncedVisible ? (
          <Toast
            config={toastConfig}
            topOffset={Math.max(insets.top + 12, 44)}
          />
        ) : null}
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
  },
  keyboardAvoidWrapper: {
    flex: 1,
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCard: {
    width: "100%",
    flexShrink: 1,
    backgroundColor: COMPLAINT_THEME.surface,
    borderRadius: 22,
    overflow: "hidden",
    ...COMPLAINT_THEME.heroShadow,
  },
  cardScroll: {
    flexGrow: 0,
    flexShrink: 1,
    width: "100%",
  },
  cardScrollContent: {
    padding: 22,
    alignItems: "center",
  },
  modalIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  modalSubtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textSecondary,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 19,
  },
  remarksInputContainer: {
    width: "100%",
    marginBottom: 16,
  },
  remarksLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 6,
  },
  remarksInputLabel: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  remarksCharCount: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: COMPLAINT_THEME.textMuted,
  },
  remarksTextInput: {
    width: "100%",
    minHeight: 84,
    maxHeight: 160,
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderInput,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textPrimary,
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
  modalButtonRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  modalConfirmBtn: {
    flex: 1.2,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalConfirmText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
