import React, { memo } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { SYSTEM_MONITOR_THEME } from "../constants";

interface CleanupConfirmModalProps {
  visible: boolean;
  isCleaningUp: boolean;
  isOffline: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const CleanupConfirmModal = memo(function CleanupConfirmModal({
  visible,
  isCleaningUp,
  isOffline,
  onClose,
  onConfirm,
}: CleanupConfirmModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useModalStatusBar(visible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);

  const topPad = Math.max(insets.top, 16);
  const bottomPad = Math.max(insets.bottom, 16);
  const maxCardHeight = Math.max(240, windowHeight - topPad - bottomPad);

  return (
    <Modal
      visible={syncedVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {
        if (!isCleaningUp) {
          onClose();
        }
      }}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      <View
        accessibilityViewIsModal={true}
        style={[
          styles.backdrop,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          disabled={isCleaningUp}
          onPress={isCleaningUp ? undefined : onClose}
          accessible={false}
        />

        <View style={[styles.cardWrapper, { maxHeight: maxCardHeight }]}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.cardContainer}
          >
            <View style={styles.iconCircle}>
              <Feather
                name="shield"
                size={22}
                color={SYSTEM_MONITOR_THEME.navy}
              />
            </View>

            <Text style={styles.titleText}>Run Security Cleanup?</Text>
            <Text style={styles.descriptionText}>
              This will permanently purge unverified accounts older than 24
              hours (without profiles), expired OTP verification tokens, and
              expired auth sessions.
            </Text>

            {isOffline && (
              <View style={styles.offlineBanner} accessibilityRole="alert">
                <Feather
                  name="wifi-off"
                  size={13}
                  color={SYSTEM_MONITOR_THEME.offlineAccent}
                />
                <Text style={styles.offlineText}>
                  You are offline. Reconnect to run maintenance cleanup.
                </Text>
              </View>
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[
                  styles.cancelBtn,
                  isCleaningUp && styles.buttonDisabled,
                ]}
                onPress={onClose}
                disabled={isCleaningUp}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Cancel security cleanup"
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  (isCleaningUp || isOffline) && styles.buttonDisabled,
                ]}
                onPress={onConfirm}
                disabled={isCleaningUp || isOffline}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Confirm and run security cleanup"
                accessibilityState={{
                  disabled: isCleaningUp || isOffline,
                  busy: isCleaningUp,
                }}
              >
                {isCleaningUp ? (
                  <ActivityIndicator
                    size="small"
                    color={SYSTEM_MONITOR_THEME.white}
                  />
                ) : (
                  <Text style={styles.confirmBtnText}>Run Cleanup</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>

        {syncedVisible && (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        )}
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: SYSTEM_MONITOR_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  cardWrapper: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    overflow: "hidden",
    ...SYSTEM_MONITOR_THEME.primaryShadow,
  },
  cardContainer: {
    padding: 20,
    alignItems: "center",
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: SYSTEM_MONITOR_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  titleText: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.ink,
    marginBottom: 8,
    textAlign: "center",
  },
  descriptionText: {
    fontFamily,
    fontSize: 13,
    color: SYSTEM_MONITOR_THEME.slate600,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: 16,
  },
  offlineBanner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: SYSTEM_MONITOR_THEME.offlineBg,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.offlineBorder,
    marginBottom: 14,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: SYSTEM_MONITOR_THEME.offlineText,
  },
  buttonRow: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.slate700,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.navy,
  },
  confirmBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.white,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
