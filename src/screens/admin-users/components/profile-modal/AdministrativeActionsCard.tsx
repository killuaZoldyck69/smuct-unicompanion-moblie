import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import { AdminUser, RoleAction, UpdateAdminStudentProfilePayload } from "../../types";
import { EditStudentProfileModal } from "./EditStudentProfileModal";
import { RestrictAccountButton } from "./RestrictAccountButton";
import { fontFamily, titleFontFamily } from "../../constants";

interface AdministrativeActionsCardProps {
  user: AdminUser;
  onUpdateRole: (userId: string, action: RoleAction) => void;
  onUpdateStudentProfile?: (
    userId: string,
    data: UpdateAdminStudentProfilePayload,
  ) => Promise<unknown> | void;
  isUpdatingProfile?: boolean;
  onRequestToggleRestrict?: () => void;
  isUpdatingRole: boolean;
  isRestrictingUser?: boolean;
}

export const AdministrativeActionsCard = React.memo(
  ({
    user,
    onUpdateRole,
    onUpdateStudentProfile,
    isUpdatingProfile = false,
    onRequestToggleRestrict,
    isUpdatingRole,
    isRestrictingUser = false,
  }: AdministrativeActionsCardProps) => {
    const isStudent = user.role === "STUDENT";
    const isCR = user.studentProfile?.isCR;
    const isAnyPending = isRestrictingUser || isUpdatingProfile || isUpdatingRole;

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const handleCloseEditModal = useCallback(() => {
      setIsEditModalOpen(false);
    }, []);

    const handleSaveStudentProfile = useCallback(
      (userId: string, data: UpdateAdminStudentProfilePayload) =>
        onUpdateStudentProfile?.(userId, data),
      [onUpdateStudentProfile],
    );

    return (
      <View style={styles.detailSectionCard}>
        <View style={styles.detailSectionHeader}>
          <View style={styles.detailSectionHeaderLeft}>
            <View style={styles.detailSectionIconBoxDark}>
              <Ionicons name="shield" size={13} color={colors.navyInk} />
            </View>
            <Text style={styles.detailSectionTitle}>
              ADMINISTRATIVE ACTIONS
            </Text>
          </View>
        </View>

        {isStudent && (
          <TouchableOpacity
            style={[styles.actionBtnPrimary, isAnyPending && styles.disabledBtn]}
            activeOpacity={0.85}
            onPress={() => setIsEditModalOpen(true)}
            disabled={isAnyPending}
            accessible={true}
            accessibilityRole="button"
            accessibilityState={{ disabled: isAnyPending }}
            accessibilityLabel="Edit Student Profile"
          >
            <View style={styles.btnContentRow}>
              <View style={styles.btnIconTextGroup}>
                <View style={styles.primaryIconCircle}>
                  <Feather name="edit-3" size={15} color="#34D399" />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.btnTextWhite}>Edit Student Profile</Text>
                  <Text style={styles.btnSubtextMuted}>
                    Personal, Academic, Roles & Links
                  </Text>
                </View>
              </View>
              <View style={styles.actionArrowBadge}>
                <Feather name="chevron-right" size={15} color={colors.slate400} />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {isStudent && (
          <TouchableOpacity
            style={[styles.adminActionBtnNavy, isAnyPending && styles.disabledBtn]}
            activeOpacity={0.85}
            onPress={() =>
              onUpdateRole(user.id, isCR ? "REMOVE_ROLE" : "MAKE_CR")
            }
            disabled={isAnyPending}
            accessible={true}
            accessibilityRole="button"
            accessibilityState={{ disabled: isAnyPending, busy: isUpdatingRole }}
            accessibilityLabel={
              isCR ? "Remove Class Representative" : "Make Class Representative"
            }
          >
            {isUpdatingRole ? (
              <ActivityIndicator
                size="small"
                color="#FBBF24"
                style={{ marginRight: 8 }}
              />
            ) : (
              <Ionicons
                name="ribbon"
                size={18}
                color="#FBBF24"
                style={{ marginRight: 8 }}
              />
            )}
            <Text style={styles.adminActionBtnNavyText}>
              {isCR
                ? "Remove Class Representative"
                : "Make Class Representative"}
            </Text>
          </TouchableOpacity>
        )}

        <RestrictAccountButton
          isRestricted={Boolean(user.isRestricted)}
          onPress={onRequestToggleRestrict}
          disabled={isAnyPending}
          isLoading={isRestrictingUser}
        />

        {isStudent && (
          <EditStudentProfileModal
            visible={isEditModalOpen}
            user={user}
            onClose={handleCloseEditModal}
            onSave={handleSaveStudentProfile}
            isSaving={isUpdatingProfile}
          />
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  detailSectionCard: {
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
  detailSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  detailSectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailSectionIconBoxDark: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  detailSectionTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: "#334155",
    letterSpacing: 0.8,
  },
  adminActionBtnNavy: {
    backgroundColor: "#1E222B",
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  adminActionBtnNavyText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  disabledBtn: {
    opacity: 0.6,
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
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  btnContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
});
