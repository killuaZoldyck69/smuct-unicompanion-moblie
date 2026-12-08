import React, { memo, useRef } from "react";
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
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../constants";
import { formatDate, formatPurposeWithEmoji, formatTime } from "../utils";

interface DeleteBookingModalProps {
  visible: boolean;
  item: FieldBookingItem | null;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
  isOffline?: boolean;
}

export const DeleteBookingModal = memo(function DeleteBookingModal({
  visible,
  item,
  onClose,
  onConfirm,
  isDeleting,
  isOffline = false,
}: DeleteBookingModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const isModalVisible = visible && Boolean(item);

  useModalStatusBar(isModalVisible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(isModalVisible);

  const lastItemRef = useRef<FieldBookingItem | null>(null);
  if (item) {
    lastItemRef.current = item;
  }
  const activeItem = item ?? lastItemRef.current;

  if (!activeItem) return null;

  const topPad = Math.max(insets.top, 16);
  const bottomPad = Math.max(insets.bottom, 16);
  const maxCardHeight = Math.max(240, windowHeight - topPad - bottomPad);

  const dateDisplay = formatDate(activeItem.bookingDate || activeItem.startTime);
  const timeDisplay = `${formatTime(activeItem.startTime)} – ${formatTime(activeItem.endTime)}`;
  const titleDisplay = formatPurposeWithEmoji(activeItem.purpose);

  return (
    <Modal
      visible={syncedVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {
        if (!isDeleting) {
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
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          disabled={isDeleting}
          onPress={isDeleting ? undefined : onClose}
          accessible={false}
        />

        <View style={[styles.cardWrapper, { maxHeight: maxCardHeight }]}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.cardContainer}
          >
            <View style={styles.iconCircle}>
              <Feather name="trash-2" size={22} color={FIELD_THEME.rose} />
            </View>

            <Text style={styles.titleText}>Delete Booking?</Text>
            <Text style={styles.descriptionText}>
              Are you sure you want to delete this booking request? This action
              cannot be undone.
            </Text>

            {isOffline && (
              <View style={styles.offlineBanner} accessibilityRole="alert">
                <Feather
                  name="wifi-off"
                  size={13}
                  color={FIELD_THEME.offlineAccent}
                />
                <Text style={styles.offlineText}>
                  You are offline. Reconnect to delete this booking.
                </Text>
              </View>
            )}

            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle} numberOfLines={2}>
                {titleDisplay}
              </Text>

              <View style={styles.summaryMetaRow}>
                <View style={styles.summaryPill}>
                  <Feather
                    name="calendar"
                    size={11}
                    color={FIELD_THEME.navySecondary}
                    style={styles.summaryPillIcon}
                  />
                  <Text style={styles.summaryPillText}>{dateDisplay}</Text>
                </View>

                <View style={styles.summaryPill}>
                  <Feather
                    name="clock"
                    size={11}
                    color={FIELD_THEME.indigo}
                    style={styles.summaryPillIcon}
                  />
                  <Text style={[styles.summaryPillText, styles.summaryTimeText]}>
                    {timeDisplay}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
                disabled={isDeleting}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
                accessibilityLabel="Cancel deletion"
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  (isDeleting || isOffline) && styles.confirmButtonDisabled,
                ]}
                onPress={onConfirm}
                disabled={isDeleting || isOffline}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isDeleting || isOffline,
                  busy: isDeleting,
                }}
                accessibilityLabel="Confirm delete booking"
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={FIELD_THEME.white} />
                ) : (
                  <Text style={styles.confirmButtonText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
      {isModalVisible ? (
        <Toast
          config={toastConfig}
          topOffset={Math.max(insets.top + 8, 44)}
        />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: FIELD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 22,
  },
  cardWrapper: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    overflow: "hidden",
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
  },
  cardContainer: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: "center",
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: FIELD_THEME.roseBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  titleText: {
    fontSize: 18,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    textAlign: "center",
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  descriptionText: {
    fontSize: 13,
    fontWeight: "500",
    color: FIELD_THEME.slate,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  offlineBanner: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: FIELD_THEME.offlineBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.offlineBorder,
    marginBottom: 12,
  },
  offlineText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.offlineText,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: FIELD_THEME.slateSubtle,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    padding: 12,
    marginBottom: 18,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  summaryMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  summaryPill: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: FIELD_THEME.card,
    paddingHorizontal: 8,
    paddingVertical: 5.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  summaryPillIcon: {
    marginRight: 4,
  },
  summaryPillText: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: "600",
    color: FIELD_THEME.navySecondary,
    letterSpacing: -0.2,
  },
  summaryTimeText: {
    color: FIELD_THEME.indigo,
  },
  actionButtonsContainer: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    height: 44,
    backgroundColor: FIELD_THEME.slateSubtle,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  cancelButtonText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: FIELD_THEME.navySecondary,
  },
  confirmButton: {
    flex: 1,
    height: 44,
    backgroundColor: FIELD_THEME.rose,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmButtonDisabled: {
    opacity: 0.55,
  },
  confirmButtonText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
