import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";

import { THEME, titleFontFamily } from "../../constants";
import {
  AdminUser,
  RoleAction,
  UpdateAdminTeacherProfilePayload,
  UpdateAdminStudentProfilePayload,
} from "../../types";
import { ProfileHeroCard } from "./ProfileHeroCard";
import { ContactPersonalCard } from "./ContactPersonalCard";
import { StudentAcademicCard } from "./StudentAcademicCard";
import { TeacherAcademicCard } from "@/components/teacher-profile/TeacherAcademicCard";
import { TeacherOfficeAvailabilityCard } from "@/components/teacher-profile/TeacherOfficeAvailabilityCard";
import { TeacherProfessionalProfileCard } from "@/components/teacher-profile/TeacherProfessionalProfileCard";
import { FacultyAdminActionsCard } from "./FacultyAdminActionsCard";
import { AdministrativeActionsCard } from "./AdministrativeActionsCard";
import { RestrictConfirmationModal } from "./RestrictConfirmationModal";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";

interface UserProfileModalProps {
  user: AdminUser | null;
  onClose: () => void;
  onUpdateRole: (userId: string, action: RoleAction) => void;
  onUpdateTeacherPosition?: (
    userId: string,
    data: { designation?: string; administrativeRole?: string | null },
  ) => void;
  onUpdateTeacherProfile?: (
    userId: string,
    data: UpdateAdminTeacherProfilePayload,
  ) => Promise<unknown> | void;
  onUpdateStudentProfile?: (
    userId: string,
    data: UpdateAdminStudentProfilePayload,
  ) => Promise<unknown> | void;
  onToggleRestrict?: (
    userId: string,
    currentlyRestricted?: boolean,
  ) => Promise<void> | void;
  isUpdatingRole: boolean;
  isUpdatingTeacherPosition?: boolean;
  isUpdatingTeacherProfile?: boolean;
  isUpdatingStudentProfile?: boolean;
  isRestrictingUser?: boolean;
  topInset: number;
  bottomInset: number;
}

export const UserProfileModal = React.memo(
  ({
    user,
    onClose,
    onUpdateRole,
    onUpdateTeacherPosition,
    onUpdateTeacherProfile,
    onUpdateStudentProfile,
    onToggleRestrict,
    isUpdatingRole,
    isUpdatingTeacherPosition,
    isUpdatingTeacherProfile,
    isUpdatingStudentProfile = false,
    isRestrictingUser = false,
    topInset,
    bottomInset,
  }: UserProfileModalProps) => {
    const [isRestrictConfirmVisible, setIsRestrictConfirmVisible] =
      useState(false);

    useModalStatusBar(Boolean(user), "dark-content", "dark-content");

    useEffect(() => {
      setIsRestrictConfirmVisible(false);
    }, [user?.id]);

    const handlePromptRestrict = useCallback(() => {
      if (user?.role === "ADMIN") {
        Alert.alert(
          "Action Prohibited",
          "Administrator accounts cannot be restricted.",
        );
        return;
      }
      setIsRestrictConfirmVisible(true);
    }, [user?.role]);

    const handleCloseRestrictConfirm = useCallback(() => {
      if (!isRestrictingUser) {
        setIsRestrictConfirmVisible(false);
      }
    }, [isRestrictingUser]);

    const handleExecuteRestrict = useCallback(async () => {
      if (!user || isRestrictingUser) return;
      try {
        await onToggleRestrict?.(user.id, user.isRestricted);
        setIsRestrictConfirmVisible(false);
      } catch {
        // Upstream mutation handler surfaces the error toast
      }
    }, [user, isRestrictingUser, onToggleRestrict]);

    const handleModalRequestClose = useCallback(() => {
      if (!isRestrictingUser) {
        onClose();
      }
    }, [isRestrictingUser, onClose]);

    if (!user) return null;

    const isTeacher = user.role === "TEACHER";
    const isStudent = user.role === "STUDENT";

    return (
      <Modal
        visible={true}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={true}
        accessibilityViewIsModal={true}
        onRequestClose={handleModalRequestClose}
      >
        <View
          style={[
            styles.detailModalContainer,
            { paddingTop: topInset },
          ]}
        >
          {/* Detail Modal Header */}
          <View style={styles.detailModalHeader}>
            <Text style={styles.detailModalHeaderTitle}>User Profile</Text>
            <TouchableOpacity
              onPress={onClose}
              disabled={isRestrictingUser}
              style={styles.detailModalCloseBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close user profile"
            >
              <Feather name="x" size={19} color={THEME.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.detailModalScroll,
              { paddingBottom: Math.max(bottomInset + 28, 48) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* 1. Profile Hero Card */}
            <ProfileHeroCard user={user} />

            {isTeacher ? (
              <>
                <TeacherAcademicCard profile={user.teacherProfile} />
                <TeacherOfficeAvailabilityCard
                  profile={user.teacherProfile}
                  phoneNumber={user.phoneNumber}
                />
                <TeacherProfessionalProfileCard profile={user.teacherProfile} />
                <FacultyAdminActionsCard
                  user={user}
                  onUpdateTeacherPosition={onUpdateTeacherPosition}
                  onUpdateTeacherProfile={onUpdateTeacherProfile}
                  isUpdatingPosition={isUpdatingTeacherPosition}
                  isUpdatingProfile={isUpdatingTeacherProfile}
                  onRequestToggleRestrict={handlePromptRestrict}
                  isRestrictingUser={isRestrictingUser}
                />
              </>
            ) : (
              <>
                {isStudent && (
                  <StudentAcademicCard profile={user.studentProfile} />
                )}
                <ContactPersonalCard user={user} />
                <AdministrativeActionsCard
                  user={user}
                  onUpdateRole={onUpdateRole}
                  onUpdateStudentProfile={onUpdateStudentProfile}
                  isUpdatingProfile={isUpdatingStudentProfile}
                  onRequestToggleRestrict={handlePromptRestrict}
                  isUpdatingRole={isUpdatingRole}
                  isRestrictingUser={isRestrictingUser}
                />
              </>
            )}
          </ScrollView>

          {/* Restrict Confirmation Modal */}
          <RestrictConfirmationModal
            visible={isRestrictConfirmVisible}
            user={user}
            onClose={handleCloseRestrictConfirm}
            onConfirm={handleExecuteRestrict}
            isLoading={isRestrictingUser}
          />

          {/* Toast Notification for Profile Modal */}
          <Toast
            config={toastConfig}
            topOffset={Math.max(topInset + 8, 44)}
          />
        </View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  detailModalContainer: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  detailModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    backgroundColor: THEME.bg,
  },
  detailModalHeaderTitle: {
    fontFamily: titleFontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: THEME.textPrimary,
    letterSpacing: -0.3,
  },
  detailModalCloseBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  detailModalScroll: {
    padding: 18,
  },
});
