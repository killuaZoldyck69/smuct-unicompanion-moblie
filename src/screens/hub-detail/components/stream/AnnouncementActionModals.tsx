import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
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
import { announcementCardStyles as styles } from "./announcement-card.styles";

interface AnnouncementActionModalsProps {
  isMenuOpen: boolean;
  menuCoords: { top: number; right: number };
  onCloseMenu: () => void;
  canEditAnnouncement: boolean;
  canDeleteAnnouncement: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  isDeleteCommentOpen: boolean;
  isDeletingComment?: boolean;
  onCancelDeleteComment: () => void;
  onConfirmDeleteComment: () => void;
}

export function AnnouncementActionModals({
  isMenuOpen,
  menuCoords,
  onCloseMenu,
  canEditAnnouncement,
  canDeleteAnnouncement,
  onEdit,
  onDelete,
  isDeleteCommentOpen,
  isDeletingComment,
  onCancelDeleteComment,
  onConfirmDeleteComment,
}: AnnouncementActionModalsProps) {
  const insets = useSafeAreaInsets();
  const hasOverlayModal = isMenuOpen || isDeleteCommentOpen;
  useModalStatusBar(hasOverlayModal, "light-content", "dark-content");
  const nativeMenuVisible = useStatusBarSyncedModalVisible(isMenuOpen, 60);
  const nativeDeleteCommentVisible =
    useStatusBarSyncedModalVisible(isDeleteCommentOpen);
  const handoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (handoffTimerRef.current) {
        clearTimeout(handoffTimerRef.current);
      }
    };
  }, []);

  const scheduleAfterMenuClose = (action?: () => void) => {
    onCloseMenu();
    if (!action) return;
    if (handoffTimerRef.current) {
      clearTimeout(handoffTimerRef.current);
    }
    handoffTimerRef.current = setTimeout(() => {
      handoffTimerRef.current = null;
      action();
    }, 110);
  };

  return (
    <>
      <Modal
        visible={nativeMenuVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={onCloseMenu}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
      >
        <TouchableOpacity
          style={styles.menuBackdrop}
          activeOpacity={1}
          onPress={onCloseMenu}
          accessible={false}
          accessibilityViewIsModal={true}
        >
          <View
            style={[
              styles.dropdownMenu,
              {
                top: menuCoords.top,
                right: menuCoords.right,
              },
            ]}
            onStartShouldSetResponder={() => true}
          >
            {canEditAnnouncement && onEdit && (
              <TouchableOpacity
                style={styles.dropdownItem}
                activeOpacity={0.7}
                onPress={() => scheduleAfterMenuClose(onEdit)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Edit announcement"
              >
                <View
                  style={[styles.dropdownIconBox, styles.dropdownIconBoxEdit]}
                >
                  <Feather
                    name="edit-2"
                    size={14}
                    color={colors.semantic.blue.accent}
                    importantForAccessibility="no"
                  />
                </View>
                <Text style={styles.dropdownItemText}>Edit Announcement</Text>
              </TouchableOpacity>
            )}

            {canEditAnnouncement &&
              canDeleteAnnouncement &&
              onEdit &&
              onDelete && <View style={styles.dropdownDivider} />}

            {canDeleteAnnouncement && onDelete && (
              <TouchableOpacity
                style={styles.dropdownItem}
                activeOpacity={0.7}
                onPress={() => scheduleAfterMenuClose(onDelete)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Delete announcement"
              >
                <View
                  style={[styles.dropdownIconBox, styles.dropdownIconBoxDelete]}
                >
                  <Feather
                    name="trash-2"
                    size={14}
                    color={colors.semantic.rose.darkText}
                    importantForAccessibility="no"
                  />
                </View>
                <Text
                  style={[
                    styles.dropdownItemText,
                    styles.dropdownItemTextDelete,
                  ]}
                >
                  Delete Announcement
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={nativeDeleteCommentVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={() => {
          if (!isDeletingComment) onCancelDeleteComment();
        }}
      >
        {nativeDeleteCommentVisible ? <ExpoStatusBar style="light" /> : null}
        <View
          style={[
            styles.confirmOverlay,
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
            onPress={() => {
              if (!isDeletingComment) onCancelDeleteComment();
            }}
            accessible={false}
          />
          <View style={styles.confirmCard}>
            <View style={styles.confirmIconWrap}>
              <Feather
                name="trash-2"
                size={20}
                color={colors.semantic.red.accent}
              />
            </View>
            <Text style={styles.confirmTitle}>Delete Comment?</Text>
            <Text style={styles.confirmSubtitle}>
              Are you sure you want to delete this comment? This action cannot
              be undone.
            </Text>
            <View style={styles.confirmActionsRow}>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                disabled={isDeletingComment}
                onPress={onCancelDeleteComment}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel comment deletion"
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmDeleteBtn,
                  isDeletingComment && { opacity: 0.7 },
                ]}
                disabled={isDeletingComment}
                onPress={onConfirmDeleteComment}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Confirm delete comment"
              >
                {isDeletingComment ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.confirmDeleteText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
        {nativeDeleteCommentVisible ? (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        ) : null}
      </Modal>
    </>
  );
}
