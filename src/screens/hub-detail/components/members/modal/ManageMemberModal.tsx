import React, { useRef } from "react";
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
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { CourseHubMember, HubRole } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "../constants";
import {
  getMemberManagementPermissions,
  type MemberManagementPermissions,
} from "../member-logic";
import { ProfileHeroCard } from "./ProfileHeroCard";
import { ProfileDetailsGrid } from "./ProfileDetailsGrid";
import { RoleSelectorSection } from "./RoleSelectorSection";
import { MemberDestructiveAction } from "./MemberDestructiveAction";

interface SelfDriveSyncedBodyProps {
  displayMember: CourseHubMember;
  canViewPhone: boolean;
  permissions: MemberManagementPermissions;
}

function SelfDriveSyncedBody({
  displayMember,
  canViewPhone,
  permissions,
}: SelfDriveSyncedBodyProps) {
  const googleDrive = useGoogleDrive();
  return (
    <>
      <ProfileHeroCard
        member={displayMember}
        isSelf={permissions.isSelf}
        driveConnectedOverride={googleDrive.isConnected}
      />
      <ProfileDetailsGrid
        member={displayMember}
        canViewPhone={canViewPhone}
        isSelf={permissions.isSelf}
        selfDrive={googleDrive}
      />
    </>
  );
}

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
  const lastMemberRef = useRef<CourseHubMember | null>(null);
  if (selectedMember) {
    lastMemberRef.current = selectedMember;
  }
  const displayMember = selectedMember ?? lastMemberRef.current;

  const isActive = Boolean(isVisible && selectedMember);
  useModalStatusBar(isActive, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(isActive);

  if (!displayMember) return null;

  const canViewPhone =
    displayMember.userId === myUserId ||
    displayMember.user?.id === myUserId ||
    myRole !== "STUDENT";

  const permissions = getMemberManagementPermissions({
    myRole,
    myUserId,
    targetMember: displayMember,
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
      visible={modalVisible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={isPending ? undefined : onClose}
    >
      {isActive && <ExpoStatusBar style="light" />}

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
              <Text
                style={styles.headerTitle}
                accessibilityRole="header"
                numberOfLines={1}
              >
                {modalTitle}
              </Text>
              <TouchableOpacity
                onPress={onClose}
                disabled={isPending}
                style={styles.closeBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close member details"
                accessibilityState={{ disabled: isPending }}
              >
                <Feather
                  name="x"
                  size={18}
                  color={BENTO.navy}
                  importantForAccessibility="no"
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {permissions.isSelf ? (
                <SelfDriveSyncedBody
                  displayMember={displayMember}
                  canViewPhone={canViewPhone}
                  permissions={permissions}
                />
              ) : (
                <>
                  <ProfileHeroCard member={displayMember} isSelf={false} />
                  <ProfileDetailsGrid
                    member={displayMember}
                    canViewPhone={canViewPhone}
                    isSelf={false}
                  />
                </>
              )}

              {permissions.noticeMessage ? (
                <View style={styles.noticeBox} accessible>
                  <View style={styles.noticeIconWrap}>
                    <Feather
                      name="shield"
                      size={14}
                      color={BENTO.amberText}
                      importantForAccessibility="no"
                    />
                  </View>
                  <Text style={styles.noticeText}>
                    {permissions.noticeMessage}
                  </Text>
                </View>
              ) : null}

              {permissions.canChangeRole ? (
                <RoleSelectorSection
                  currentRole={displayMember.role}
                  availableRoles={availableRoles}
                  pendingRole={pendingRole}
                  isPending={isPending}
                  onSelectRole={onUpdateRole}
                />
              ) : null}

              {permissions.canLeaveSelf || permissions.canRemoveOther ? (
                <MemberDestructiveAction
                  isSelf={permissions.isSelf}
                  memberName={displayMember.user?.name}
                  isPending={isPending}
                  onConfirm={onRemoveMember}
                />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </View>
      {isActive && (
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
    maxWidth: 640,
    alignSelf: "center",
    justifyContent: "flex-end",
    maxHeight: "92%",
  },
  modalSheet: {
    backgroundColor: BENTO.canvas,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    paddingTop: 10,
    paddingHorizontal: 18,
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
    marginBottom: 4,
  },
  handle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.slate300,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
    paddingRight: 10,
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BENTO.card,
    borderWidth: 1,
    borderColor: BENTO.border,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingTop: 2,
    paddingBottom: 12,
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.amberSoft,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    marginTop: 18,
  },
  noticeIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.semantic.amber.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  noticeText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "500",
    color: colors.semantic.amber.darkText,
    lineHeight: 17,
  },
});
