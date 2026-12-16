import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import {
  BUS_UI_THEME,
  fontFamily,
  titleFontFamily,
} from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type { BusScheduleItem } from "@/features/bus/types";
import { colors } from "@/theme/colors";

interface BusDeleteModalProps {
  route: BusScheduleItem | null;
  isDeleting: boolean;
  isOffline: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const BusDeleteModal = React.memo(function BusDeleteModal({
  route,
  isDeleting,
  isOffline,
  onCancel,
  onConfirm,
}: BusDeleteModalProps) {
  const insets = useSafeAreaInsets();
  const isOpen = Boolean(route);
  useModalStatusBar(isOpen, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(isOpen);

  return (
    <Modal
      visible={syncedVisible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <View style={styles.backdrop} accessibilityViewIsModal={true}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isDeleting) onCancel();
          }}
          accessible={false}
        />

        {route ? (
          <View style={styles.dialogCard}>
            <View style={styles.iconCircle}>
              <Feather
                name="trash-2"
                size={26}
                color={colors.semantic.red.accent}
              />
            </View>

            <Text style={styles.title} accessibilityRole="header">
              Delete Bus Route?
            </Text>
            <Text style={styles.desc}>
              This permanently removes this shuttle route from student and teacher schedules.
            </Text>

            <View style={styles.summaryBox}>
              <Text style={styles.summaryRoute} numberOfLines={2}>
                {route.route}
              </Text>
              <Text style={styles.summaryMeta}>
                {route.departureTime} • {route.busNumber}
              </Text>
            </View>

            {isOffline ? (
              <View
                style={styles.offlineBanner}
                accessible={true}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Feather
                  name="wifi-off"
                  size={13}
                  color={colors.semantic.amber.darkText}
                />
                <Text style={styles.offlineBannerText}>
                  You're offline. Reconnect to delete this route.
                </Text>
              </View>
            ) : null}

            <View style={styles.actionsRow}>
              <BusPressable
                containerStyle={styles.cancelBtnClip}
                style={styles.actionBtn}
                onPress={onCancel}
                disabled={isDeleting}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isDeleting }}
                accessibilityLabel="Cancel route deletion"
              >
                <Text style={styles.cancelText} maxFontSizeMultiplier={1.25}>
                  Cancel
                </Text>
              </BusPressable>

              <BusPressable
                containerStyle={[
                  styles.confirmBtnClip,
                  (isDeleting || isOffline) && styles.disabledBtn,
                ]}
                style={styles.actionBtn}
                onPress={onConfirm}
                disabled={isDeleting || isOffline}
                rippleColor={colors.whiteAlpha20}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isDeleting || isOffline,
                  busy: isDeleting,
                }}
                accessibilityLabel={`Confirm deleting ${route.route}`}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text
                    style={styles.confirmText}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    maxFontSizeMultiplier={1.25}
                  >
                    Delete Route
                  </Text>
                )}
              </BusPressable>
            </View>
          </View>
        ) : null}

        {syncedVisible ? (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        ) : null}
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: BUS_UI_THEME.cardRadius,
    padding: 24,
    alignItems: "center",
    ...BUS_UI_THEME.heroShadow,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: colors.onSurface,
    marginBottom: 6,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: "center",
    marginBottom: 16,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: 16,
    alignItems: "center",
  },
  summaryRoute: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.onSurface,
    textAlign: "center",
  },
  summaryMeta: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
    marginTop: 3,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
    marginBottom: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtnClip: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: colors.slate100,
  },
  confirmBtnClip: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: colors.semantic.red.accent,
  },
  actionBtn: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  cancelText: {
    fontFamily,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.slate700,
    includeFontPadding: false,
  },
  confirmText: {
    fontFamily,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "800",
    color: colors.white,
    includeFontPadding: false,
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
