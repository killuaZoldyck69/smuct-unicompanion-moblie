import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { CourseHubMember, HubRole } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "../constants";
import { getMemberManagementPermissions } from "../member-logic";
import { ProfileHeroCard } from "./ProfileHeroCard";
import { ProfileDetailsGrid } from "./ProfileDetailsGrid";
import { RoleSelectorSection } from "./RoleSelectorSection";
import { MemberDestructiveAction } from "./MemberDestructiveAction";

interface ManageMemberModalProps {
  isVisible: boolean;
  onClose: () => void;
  selectedMember: CourseHubMember | null;
  myRole: string;
  myUserId: string;
  isArchived?: boolean;
  teacherCount?: number;
  pendingRole?: HubRole | null;
  onUpdateRole: (role: HubRole) => void;
  onRemoveMember: () => void;
  isPending: boolean;
}

export function ManageMemberModal({
  isVisible,
  onClose,
  selectedMember,
  myRole,
  myUserId,
  isArchived = false,
  teacherCount = 1,
  pendingRole = null,
  onUpdateRole,
  onRemoveMember,
  isPending,
}: ManageMemberModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(
    Boolean(isVisible && selectedMember),
    "light-content",
    "dark-content",
  );
  if (!selectedMember) return null;

  const canViewPhone =
    selectedMember.userId === myUserId ||
    selectedMember.user?.id === myUserId ||
    myRole !== "STUDENT";

  const permissions = getMemberManagementPermissions({
    myRole,
    myUserId,
    targetMember: selectedMember,
    isArchived,
    teacherCount,
  });

  const availableRoles: HubRole[] = ["STUDENT", "CR"];

  const modalTitle = permissions.isSelf
    ? "My Profile & Membership"
    : permissions.isTargetTeacher
      ? "Faculty Details"
      : "Member Details";

  return (
      <Modal
        visible={isVisible}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={isPending ? undefined : onClose}
      >
        {isVisible && <ExpoStatusBar style="light" />}

        <View
          style={[
            styles.modalBackdrop,
            { paddingTop: Math.max(insets.top + 16, 44) },
          ]}
          accessibilityViewIsModal={true}
        >
        <TouchableOpacity
          style={styles.backdropTap}
          activeOpacity={1}
          onPress={isPending ? undefined : onClose}
          accessible={false}
        />

        <View style={styles.sheetWrap}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom + 16, 28) },
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={styles.handle} />
            </View>

            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>{modalTitle}</Text>
              <TouchableOpacity
                onPress={onClose}
                disabled={isPending}
                style={styles.closeBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close member details"
              >
                <Feather name="x" size={17} color={BENTO.slate} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <ProfileHeroCard
                member={selectedMember}
                isSelf={permissions.isSelf}
              />

              <ProfileDetailsGrid
                member={selectedMember}
                canViewPhone={canViewPhone}
              />

              {permissions.noticeMessage ? (
                <View style={styles.noticeBox}>
                  <Feather
                    name="shield"
                    size={15}
                    color={BENTO.amberText}
                    style={styles.noticeIcon}
                  />
                  <Text style={styles.noticeText}>
                    {permissions.noticeMessage}
                  </Text>
                </View>
              ) : null}

              {permissions.canChangeRole ? (
                <RoleSelectorSection
                  currentRole={selectedMember.role}
                  availableRoles={availableRoles}
                  pendingRole={pendingRole}
                  isPending={isPending}
                  onSelectRole={onUpdateRole}
                />
              ) : null}

              {permissions.canLeaveSelf || permissions.canRemoveOther ? (
                <MemberDestructiveAction
                  isSelf={permissions.isSelf}
                  memberName={selectedMember.user?.name}
                  isPending={isPending}
                  onConfirm={onRemoveMember}
                />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </View>
      {isVisible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
  },
  backdropTap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheetWrap: {
    width: "100%",
    justifyContent: "flex-end",
    maxHeight: "90%",
  },
  modalSheet: {
    backgroundColor: BENTO.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 10,
    paddingHorizontal: 20,
    width: "100%",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: BENTO.border,
    shadowColor: BENTO.navy,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 4,
  },
  handleWrap: {
    alignItems: "center",
    paddingVertical: 6,
    marginBottom: 8,
  },
  handle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: colors.slate300,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO.navy,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 8,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.canvas,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: BENTO.border,
    marginTop: 12,
    marginBottom: 16,
  },
  noticeIcon: {
    marginRight: 8,
  },
  noticeText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: BENTO.slate,
    lineHeight: 16,
  },
});
