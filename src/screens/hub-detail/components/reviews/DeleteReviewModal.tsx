import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "./types";

interface DeleteReviewModalProps {
  isVisible: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onDelete: () => void;
}

export const DeleteReviewModal: React.FC<DeleteReviewModalProps> = React.memo(
  ({ isVisible, isDeleting, onClose, onDelete }) => {
    const insets = useSafeAreaInsets();
    useModalStatusBar(isVisible, "light-content", "dark-content");
    const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

    if (!isVisible && !nativeVisible) return null;

    return (
      <Modal
        visible={nativeVisible}
        animationType="fade"
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={onClose}
      >
        {isVisible && <ExpoStatusBar style="light" />}
        <View style={styles.modalBackdropCentered} accessibilityViewIsModal={true}>
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={isDeleting ? undefined : onClose}
            accessible={false}
          />
          <View style={styles.confirmCard}>
            <View style={styles.confirmIconBox}>
              <Feather name="trash-2" size={24} color={colors.semantic.red.solid} />
            </View>
            <Text style={styles.confirmTitle}>Delete Your Review?</Text>
            <Text style={styles.confirmMessage}>
              Are you sure you want to delete your evaluation? This action will remove your feedback
              from the course evaluation metrics. You can re-submit a review anytime while evaluations
              are open.
            </Text>

            <View style={styles.confirmActionsRow}>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                onPress={onClose}
                disabled={isDeleting}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel review deletion"
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteBtn}
                onPress={onDelete}
                disabled={isDeleting}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Confirm delete review"
              >
                {isDeleting ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text style={styles.confirmDeleteText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
        {isVisible && (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        )}
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalBackdropCentered: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  backdropTap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  confirmCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 22,
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    ...BENTO.shadow,
  },
  confirmIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  confirmTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 6,
    textAlign: "center",
  },
  confirmMessage: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 20,
  },
  confirmActionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  confirmCancelBtn: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: colors.slate100,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  confirmCancelText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
  },
  confirmDeleteBtn: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    backgroundColor: colors.semantic.red.accent,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  confirmDeleteText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
