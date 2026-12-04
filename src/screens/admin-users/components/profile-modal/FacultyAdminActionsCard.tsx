import React, { useState, useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import { AdminUser, UpdateAdminTeacherProfilePayload } from "../../types";
import {
  DESIGNATION_OPTIONS,
  TEACHER_ADMIN_ROLE_OPTIONS,
  fontFamily,
  titleFontFamily,
} from "../../constants";
import { EditTeacherProfileModal } from "./EditTeacherProfileModal";
import { RestrictAccountButton } from "./RestrictAccountButton";
import { RadioSheetModal, RadioSheetOption } from "./RadioSheetModal";

interface FacultyAdminActionsCardProps {
  user: AdminUser;
  onUpdateTeacherPosition?: (
    userId: string,
    data: { designation?: string; administrativeRole?: string | null },
  ) => void;
  onUpdateTeacherProfile?: (
    userId: string,
    data: UpdateAdminTeacherProfilePayload,
  ) => Promise<unknown> | void;
  isUpdatingPosition?: boolean;
  isUpdatingProfile?: boolean;
  onRequestToggleRestrict?: () => void;
  isRestrictingUser?: boolean;
}

export const FacultyAdminActionsCard = React.memo(
  ({
    user,
    onUpdateTeacherPosition,
    onUpdateTeacherProfile,
    isUpdatingPosition = false,
    isUpdatingProfile = false,
    onRequestToggleRestrict,
    isRestrictingUser = false,
  }: FacultyAdminActionsCardProps) => {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isDesignationModalOpen, setIsDesignationModalOpen] = useState(false);
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

    const isAnyPending =
      isRestrictingUser || isUpdatingProfile || isUpdatingPosition;

    const handleCloseEditModal = useCallback(() => {
      setIsEditModalOpen(false);
    }, []);

    const handleCloseDesignationModal = useCallback(() => {
      setIsDesignationModalOpen(false);
    }, []);

    const handleCloseRoleModal = useCallback(() => {
      setIsRoleModalOpen(false);
    }, []);

    const handleSaveTeacherProfile = useCallback(
      (userId: string, data: UpdateAdminTeacherProfilePayload) =>
        onUpdateTeacherProfile?.(userId, data),
      [onUpdateTeacherProfile],
    );

    const currentDesignation =
      user.teacherProfile?.designation || "Lecturer";
    const currentAdminRole =
      user.teacherProfile?.administrativeRole || null;

    const designationOptions = useMemo<Array<RadioSheetOption<string>>>(
      () =>
        DESIGNATION_OPTIONS.map((d) => ({
          key: d,
          label: d,
          value: d,
        })),
      [],
    );

    const roleOptions = useMemo<Array<RadioSheetOption<string | null>>>(
      () =>
        TEACHER_ADMIN_ROLE_OPTIONS.map((item) => ({
          key: item.label,
          label: item.label,
          value: item.value,
          description: item.description,
        })),
      [],
    );

    const handleSelectDesignation = useCallback(
      (designation: string) => {
        setIsDesignationModalOpen(false);
        if (designation !== currentDesignation && onUpdateTeacherPosition) {
          onUpdateTeacherPosition(user.id, { designation });
        }
      },
      [user.id, currentDesignation, onUpdateTeacherPosition],
    );

    const handleSelectAdminRole = useCallback(
      (roleValue: string | null) => {
        setIsRoleModalOpen(false);
        if (roleValue !== currentAdminRole && onUpdateTeacherPosition) {
          onUpdateTeacherPosition(user.id, { administrativeRole: roleValue });
        }
      },
      [user.id, currentAdminRole, onUpdateTeacherPosition],
    );

    return (
      <View style={styles.cardContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconBox}>
              <Feather name="sliders" size={13} color={colors.navyInk} />
            </View>
            <Text style={styles.headerTitle}>FACULTY ADMIN ACTIONS</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.actionBtnPrimary, isAnyPending && styles.disabledBtn]}
          activeOpacity={0.85}
          onPress={() => setIsEditModalOpen(true)}
          disabled={isAnyPending}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAnyPending }}
          accessibilityLabel="Edit Faculty Profile"
        >
          <View style={styles.btnContentRow}>
            <View style={styles.btnIconTextGroup}>
              <View style={styles.primaryIconCircle}>
                <Feather name="edit-3" size={15} color="#38BDF8" />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.btnTextWhite}>Edit Faculty Profile</Text>
                <Text style={styles.btnSubtextMuted}>
                  Personal, Academic, Availability & Links
                </Text>
              </View>
            </View>
            <View style={styles.actionArrowBadge}>
              <Feather name="chevron-right" size={15} color={colors.slate400} />
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtnNavy, isAnyPending && styles.disabledBtn]}
          activeOpacity={0.85}
          onPress={() => setIsDesignationModalOpen(true)}
          disabled={isAnyPending}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAnyPending, busy: isUpdatingPosition }}
          accessibilityLabel={`Change Designation. Current: ${currentDesignation}`}
        >
          <View style={styles.btnContentRow}>
            <View style={styles.btnIconTextGroup}>
              {isUpdatingPosition ? (
                <ActivityIndicator
                  size="small"
                  color="#A78BFA"
                  style={styles.btnIcon}
                />
              ) : (
                <Feather
                  name="award"
                  size={16}
                  color="#A78BFA"
                  style={styles.btnIcon}
                />
              )}
              <Text style={styles.btnTextWhite} numberOfLines={1}>
                Designation
              </Text>
            </View>
            <View style={styles.currentBadgeNavy}>
              <Text style={styles.currentBadgeNavyText} numberOfLines={1}>
                {currentDesignation}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={colors.slate400}
                style={{ marginLeft: 4 }}
              />
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtnIndigo, isAnyPending && styles.disabledBtn]}
          activeOpacity={0.85}
          onPress={() => setIsRoleModalOpen(true)}
          disabled={isAnyPending}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAnyPending, busy: isUpdatingPosition }}
          accessibilityLabel={`Assign Leadership Role. Current: ${
            currentAdminRole || "None"
          }`}
        >
          <View style={styles.btnContentRow}>
            <View style={styles.btnIconTextGroup}>
              <Ionicons
                name="shield-checkmark"
                size={17}
                color="#FBBF24"
                style={styles.btnIcon}
              />
              <Text style={styles.btnTextWhite} numberOfLines={1}>
                Leadership Role
              </Text>
            </View>
            <View
              style={[
                styles.currentBadgeIndigo,
                currentAdminRole ? styles.currentBadgeIndigoActive : null,
              ]}
            >
              <Text
                style={[
                  styles.currentBadgeIndigoText,
                  currentAdminRole
                    ? styles.currentBadgeIndigoTextActive
                    : null,
                ]}
                numberOfLines={1}
              >
                {currentAdminRole || "None"}
              </Text>
              <Feather
                name="chevron-right"
                size={14}
                color={currentAdminRole ? "#F59E0B" : colors.slate400}
                style={{ marginLeft: 4 }}
              />
            </View>
          </View>
        </TouchableOpacity>

        <RestrictAccountButton
          isRestricted={Boolean(user.isRestricted)}
          onPress={onRequestToggleRestrict}
          disabled={isAnyPending}
          isLoading={isRestrictingUser}
        />

        <RadioSheetModal
          visible={isDesignationModalOpen}
          title="Change Designation"
          options={designationOptions}
          selectedValue={currentDesignation}
          onSelect={handleSelectDesignation}
          onClose={handleCloseDesignationModal}
          disabled={isUpdatingPosition}
          closeAccessibilityLabel="Close designation dialog"
        />

        <RadioSheetModal
          visible={isRoleModalOpen}
          title="Assign Leadership Role"
          options={roleOptions}
          selectedValue={currentAdminRole}
          onSelect={handleSelectAdminRole}
          onClose={handleCloseRoleModal}
          disabled={isUpdatingPosition}
          closeAccessibilityLabel="Close leadership role dialog"
        />

        <EditTeacherProfileModal
          visible={isEditModalOpen}
          user={user}
          onClose={handleCloseEditModal}
          onSave={handleSaveTeacherProfile}
          isSaving={isUpdatingProfile}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: 0.8,
  },
  btnIcon: {
    marginRight: 8,
  },
  actionBtnPrimary: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#1E293B",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  primaryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  btnSubtextMuted: {
    fontFamily,
    fontSize: 11,
    fontWeight: "500",
    color: "#94A3B8",
    marginTop: 2,
  },
  actionArrowBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  actionBtnNavy: {
    backgroundColor: "#1E222B",
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  actionBtnIndigo: {
    backgroundColor: "#2E1065",
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginBottom: 10,
    shadowColor: "#2E1065",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  btnContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  btnIconTextGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  btnTextWhite: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    flexShrink: 1,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  currentBadgeNavy: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: 150,
    flexShrink: 1,
    marginLeft: 8,
  },
  currentBadgeNavyText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: "#CBD5E1",
    flexShrink: 1,
  },
  currentBadgeIndigo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: 150,
    flexShrink: 1,
    marginLeft: 8,
  },
  currentBadgeIndigoActive: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  currentBadgeIndigoText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: "#CBD5E1",
    flexShrink: 1,
  },
  currentBadgeIndigoTextActive: {
    color: "#FDE68A",
    fontWeight: "700",
  },
});
