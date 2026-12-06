import React, { useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { CampusEventItem } from "@/services/event-service";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";
import { formatEventFullDate, formatEventTime } from "../utils";

export interface DeleteEventModalProps {
  visible: boolean;
  event: CampusEventItem | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteEventModal = React.memo(function DeleteEventModal({
  visible,
  event,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteEventModalProps) {
  useModalStatusBar(visible, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);
  const lastEventRef = useRef<CampusEventItem | null>(null);
  if (event) {
    lastEventRef.current = event;
  }

  useEffect(() => {
    if (!modalVisible && !event) {
      lastEventRef.current = null;
    }
  }, [modalVisible, event]);

  const handleDismiss = useCallback(() => {
    if (!isDeleting) {
      onClose();
    }
  }, [isDeleting, onClose]);

  const displayEvent = event ?? lastEventRef.current;
  if (!modalVisible || !displayEvent) return null;

  const eventDateStr = displayEvent.eventDate || displayEvent.createdAt;
  const { dayMonthYear } = formatEventFullDate(eventDateStr);
  const formattedStartTime = formatEventTime(eventDateStr);

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleDismiss}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
    >
      {visible && <ExpoStatusBar style="light" />}
      <View style={styles.confirmOverlay}>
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
                color={BENTO_COLORS.redAccent}
              />
            </View>
          </View>

          <Text style={styles.confirmTitle} maxFontSizeMultiplier={1.3}>
            Delete Campus Event?
          </Text>
          <Text style={styles.confirmMessage} maxFontSizeMultiplier={1.25}>
            Are you sure you want to permanently delete this event? This action
            will remove it for all students and faculty and cannot be undone.
          </Text>

          <View style={styles.confirmEventPreview}>
            <View style={styles.confirmEventIconBox}>
              <Feather
                name="calendar"
                size={14}
                color={BENTO_COLORS.blueAccent}
              />
            </View>
            <View style={styles.previewTextCol}>
              <Text
                style={styles.confirmEventTitle}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {displayEvent.title}
              </Text>
              <Text
                style={styles.confirmEventSub}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {dayMonthYear} • {formattedStartTime}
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
              accessibilityLabel="Cancel delete event"
            >
              <Text
                style={styles.confirmCancelBtnText}
                maxFontSizeMultiplier={1.25}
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
              accessibilityLabel="Confirm delete event"
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={BENTO_COLORS.white} />
              ) : (
                <>
                  <Feather
                    name="trash-2"
                    size={15}
                    color={BENTO_COLORS.white}
                    style={styles.confirmDeleteIcon}
                  />
                  <Text
                    style={styles.confirmDeleteBtnText}
                    maxFontSizeMultiplier={1.25}
                  >
                    Delete Event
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
    backgroundColor: BENTO_COLORS.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
    alignItems: "center",
    shadowColor: BENTO_COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
  },
  confirmIconHalo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: BENTO_COLORS.redSoftBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  confirmIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: BENTO_COLORS.redTint,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: BENTO_COLORS.redBorder,
  },
  confirmTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "900",
    color: BENTO_COLORS.ink,
    marginBottom: 8,
    textAlign: "center",
  },
  confirmMessage: {
    fontFamily,
    fontSize: 13,
    color: BENTO_COLORS.subtleText,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  confirmEventPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.slate50,
    borderWidth: 1,
    borderColor: BENTO_COLORS.slate200,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: "100%",
    marginBottom: 20,
  },
  confirmEventIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: BENTO_COLORS.blueTint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  previewTextCol: {
    flex: 1,
  },
  confirmEventTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: BENTO_COLORS.ink,
  },
  confirmEventSub: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: BENTO_COLORS.subtleText,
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
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BENTO_COLORS.slate600,
  },
  confirmDeleteBtn: {
    flex: 1.25,
    flexDirection: "row",
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: BENTO_COLORS.redAccent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.semantic.red.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  confirmDeleteIcon: {
    marginRight: 6,
  },
  confirmDeleteBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: BENTO_COLORS.white,
  },
});
