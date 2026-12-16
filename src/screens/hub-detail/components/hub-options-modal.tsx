import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { toastConfig } from "@/components/ui/toast-config";
import type { CourseHubDetails } from "@/features/hubs/types";
import { colors } from "@/theme/colors";
import HubConfirmView, { HubConfirmAction } from "./hub-confirm-view";
import { fontFamily } from "@/theme/typography";

const BENTO = {
  canvas: colors.slate50,
  card: colors.white,
  navy: colors.navyDeep,
  slate: colors.slate600,
  slateMuted: colors.slate500,
  border: colors.navyAlpha08,
  borderSubtle: colors.navyAlpha05,
  neutralSoft: colors.slate100,
  pillRadius: 9999,
  cardRadius: 16,

  // Campus Bento Accent Tints
  blueSoft: colors.semantic.blue.tint,
  blueIcon: colors.semantic.blue.accent,
  purpleSoft: colors.semantic.violet.tint,
  purpleIcon: colors.semantic.violet.accent,
  amberSoft: colors.semantic.amber.tint,
  amberIcon: colors.semantic.amber.accent,
  roseSoft: colors.semantic.rose.tint,
  roseIconBg: colors.semantic.red.softBorder,
  roseBorder: colors.semantic.rose.alpha14,
  roseText: colors.semantic.rose.solid,
};

interface Props {
  isVisible: boolean;
  onClose: () => void;
  canManage: boolean;
  canArchive?: boolean;
  canDelete?: boolean;
  canLeave?: boolean;
  isTeacher?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  hubDetails?: CourseHubDetails | null;
  isPending?: boolean;
  onEditHub: () => void;
  onArchiveHub: () => void | Promise<void>;
  onDeleteHub: () => void | Promise<void>;
  onLeaveHub: () => void | Promise<void>;
  onViewMembers: () => void;
}

export default function HubOptionsModal({
  isVisible,
  onClose,
  canManage,
  canArchive: canArchiveProp,
  canDelete: canDeleteProp,
  canLeave = true,
  isTeacher,
  isAdmin = false,
  isArchived = false,
  hubDetails,
  isPending = false,
  onEditHub,
  onArchiveHub,
  onDeleteHub,
  onLeaveHub,
  onViewMembers,
}: Props) {
  const insets = useSafeAreaInsets();
  const [confirmAction, setConfirmAction] = useState<HubConfirmAction | null>(null);

  useModalStatusBar(isVisible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  // Reset internal confirm state whenever modal opens or closes
  useEffect(() => {
    if (!isVisible) {
      setConfirmAction(null);
    }
  }, [isVisible]);

  // Allow archive and delete strictly per resolved capability props
  const canArchive =
    canArchiveProp ?? (isAdmin || Boolean(isTeacher) || canManage);
  const canDelete =
    canDeleteProp ??
    (isAdmin || (isTeacher !== undefined ? isTeacher : canManage));

  const handleArchive = () => {
    setConfirmAction(isArchived ? "unarchive" : "archive");
  };

  const handleDelete = () => {
    setConfirmAction("delete");
  };

  const handleLeave = () => {
    setConfirmAction("leave");
  };

  const handleConfirmExecution = async () => {
    try {
      if (confirmAction === "archive" || confirmAction === "unarchive") {
        await onArchiveHub();
      } else if (confirmAction === "delete") {
        await onDeleteHub();
      } else if (confirmAction === "leave") {
        await onLeaveHub();
      }
    } finally {
      setConfirmAction(null);
    }
  };

  return (
    <Modal
      visible={nativeVisible}
      animationType="fade"
      transparent
      onRequestClose={() => {
        if (isPending) return;
        if (confirmAction) {
          setConfirmAction(null);
        } else {
          onClose();
        }
      }}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {isVisible && <ExpoStatusBar style="light" />}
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
        {/* Backdrop tap to close */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={() => {
            if (isPending) return;
            if (confirmAction) {
              setConfirmAction(null);
            } else {
              onClose();
            }
          }}
          accessible={false}
        />

        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            {confirmAction && (
              <TouchableOpacity
                onPress={() => setConfirmAction(null)}
                style={styles.backBtn}
                hitSlop={8}
                disabled={isPending}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Back to Options"
              >
                <Feather name="arrow-left" size={17} color={BENTO.navy} />
              </TouchableOpacity>
            )}

            <View style={styles.headerLeftGroup}>
              <View
                style={[
                  styles.pillTag,
                  confirmAction && {
                    backgroundColor:
                      confirmAction === "delete"
                        ? colors.semantic.red.softBorder
                        : confirmAction === "unarchive"
                        ? colors.semantic.emerald.soft
                        : colors.semantic.amber.soft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillTagText,
                    confirmAction && {
                      color:
                        confirmAction === "delete"
                          ? colors.semantic.red.darkText
                          : confirmAction === "unarchive"
                          ? colors.semantic.emerald.darkText
                          : colors.semantic.amber.darkText,
                    },
                  ]}
                >
                  {confirmAction ? "CONFIRM ACTION" : "COURSE HUB"}
                </Text>
              </View>
              <Text style={styles.headerTitle}>
                {confirmAction === "delete"
                  ? "Delete Hub"
                  : confirmAction === "leave"
                  ? "Leave Hub"
                  : confirmAction === "unarchive"
                  ? "Restore Hub"
                  : confirmAction === "archive"
                  ? "Archive Hub"
                  : "Hub Options"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              disabled={isPending}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Feather name="x" size={16} color={BENTO.slateMuted} />
            </TouchableOpacity>
          </View>

          {confirmAction ? (
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
              <HubConfirmView
                action={confirmAction}
                hubDetails={hubDetails}
                isPending={isPending}
                onCancel={() => setConfirmAction(null)}
                onConfirm={handleConfirmExecution}
              />
            </ScrollView>
          ) : (
            <ScrollView
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* Section 1: Actions & Navigation Bento Tiles */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionLabel}>ACTIONS & NAVIGATION</Text>

                <View style={styles.bentoStack}>
                  {/* 1. See Members */}
                  <TouchableOpacity
                    style={styles.bentoTile}
                    onPress={onViewMembers}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="See All Members"
                  >
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: BENTO.blueSoft },
                      ]}
                    >
                      <Feather name="users" size={17} color={BENTO.blueIcon} />
                    </View>
                    <Text style={styles.tileTitle}>See All Members</Text>
                  </TouchableOpacity>

                  {/* Admin Moderation Banner */}
                  {isAdmin && (
                    <View
                      style={[
                        styles.bentoTile,
                        {
                          backgroundColor: colors.semantic.emerald.softTint,
                          borderColor: colors.semantic.emerald.mintBorder,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: colors.semantic.emerald.soft },
                        ]}
                      >
                        <Feather
                          name="shield"
                          size={17}
                          color={colors.semantic.emerald.accent}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.tileTitle,
                            {
                              color: colors.semantic.emerald.darkText,
                              fontWeight: "700",
                            },
                          ]}
                        >
                          Admin Moderation Access
                        </Text>
                        <Text
                          style={{
                            fontFamily,
                            fontSize: 11,
                            color: colors.semantic.emerald.darker,
                            marginTop: 2,
                          }}
                        >
                          Archive, restore, or delete any university course hub.
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* 2. Edit Hub Info */}
                  {canManage && (
                    <TouchableOpacity
                      style={styles.bentoTile}
                      onPress={onEditHub}
                      activeOpacity={0.7}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Update Course Hub Info"
                    >
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: BENTO.purpleSoft },
                        ]}
                      >
                        <Feather
                          name="edit-3"
                          size={17}
                          color={BENTO.purpleIcon}
                        />
                      </View>
                      <Text style={styles.tileTitle}>Update Course Hub Info</Text>
                    </TouchableOpacity>
                  )}

                  {/* 3. Archive Hub (Managers & Admins) */}
                  {canArchive && (
                    <TouchableOpacity
                      style={styles.bentoTile}
                      onPress={handleArchive}
                      activeOpacity={0.7}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isArchived ? "Unarchive Course Hub" : "Archive Course Hub"
                      }
                    >
                      <View
                        style={[
                          styles.iconBox,
                          { backgroundColor: BENTO.amberSoft },
                        ]}
                      >
                        <Feather
                          name={isArchived ? "rotate-ccw" : "archive"}
                          size={17}
                          color={BENTO.amberIcon}
                        />
                      </View>
                      <Text style={styles.tileTitle}>
                        {isArchived ? "Unarchive Course Hub" : "Archive Course Hub"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Section 2: Danger Zone Bento Tiles */}
              {(canLeave || canDelete) && (
                <View style={styles.sectionBlock}>
                  <Text style={[styles.sectionLabel, styles.dangerSectionLabel]}>
                    DANGER ZONE
                  </Text>

                  <View style={styles.bentoStack}>
                    {/* Leave Hub */}
                    {canLeave && !isAdmin && (
                      <TouchableOpacity
                        style={[styles.bentoTile, styles.dangerBentoTile]}
                        onPress={handleLeave}
                        activeOpacity={0.7}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Leave Hub"
                      >
                        <View
                          style={[
                            styles.iconBox,
                            { backgroundColor: BENTO.roseIconBg },
                          ]}
                        >
                          <Feather
                            name="log-out"
                            size={17}
                            color={BENTO.roseText}
                          />
                        </View>
                        <Text style={[styles.tileTitle, styles.dangerTileTitle]}>
                          Leave Course Hub
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Delete Hub (Assigned Teacher & Admin only) */}
                    {canDelete && (
                      <TouchableOpacity
                        style={[styles.bentoTile, styles.dangerBentoTile]}
                        onPress={handleDelete}
                        activeOpacity={0.7}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Delete Course Hub"
                      >
                        <View
                          style={[
                            styles.iconBox,
                            { backgroundColor: BENTO.roseIconBg },
                          ]}
                        >
                          <Feather
                            name="trash-2"
                            size={17}
                            color={BENTO.roseText}
                          />
                        </View>
                        <Text style={[styles.tileTitle, styles.dangerTileTitle]}>
                          Delete Course Hub
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              {/* Close Button */}
              <TouchableOpacity
                style={styles.closeActionBtn}
                onPress={onClose}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close options"
              >
                <Text style={styles.closeActionBtnText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>
      {isVisible && (
        <Toast
          config={toastConfig}
          topOffset={Math.max(insets.top + 8, 44)}
        />
      )}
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
    borderWidth: 1,
    borderColor: BENTO.border,
    maxWidth: 400,
    width: "100%",
    maxHeight: "88%",
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 4,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BENTO.borderSubtle,
    backgroundColor: colors.white,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BENTO.neutralSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  headerLeftGroup: {
    flex: 1,
  },
  pillTag: {
    alignSelf: "flex-start",
    backgroundColor: BENTO.neutralSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BENTO.pillRadius,
    marginBottom: 4,
  },
  pillTagText: {
    fontFamily,
    fontSize: 9,
    fontWeight: "700",
    color: BENTO.slateMuted,
    letterSpacing: 0.7,
  },
  headerTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BENTO.neutralSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollBody: {
    padding: 16,
    paddingBottom: 18,
  },

  sectionBlock: {
    marginBottom: 14,
  },
  sectionLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: BENTO.slateMuted,
    letterSpacing: 0.6,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  dangerSectionLabel: {
    color: BENTO.roseText,
  },

  bentoStack: {
    gap: 8,
  },

  bentoTile: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.canvas,
    borderRadius: BENTO.cardRadius,
    borderWidth: 1,
    borderColor: BENTO.borderSubtle,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  dangerBentoTile: {
    backgroundColor: BENTO.roseSoft,
    borderColor: BENTO.roseBorder,
  },

  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  tileTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO.navy,
    letterSpacing: -0.1,
    flex: 1,
  },
  dangerTileTitle: {
    color: BENTO.roseText,
  },

  closeActionBtn: {
    backgroundColor: BENTO.neutralSoft,
    borderRadius: BENTO.pillRadius,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  closeActionBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.slate,
  },
});
