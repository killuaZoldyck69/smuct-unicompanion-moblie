import React, { useState, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Platform,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { CourseHubMember, HubRole } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { useMemberSorting } from "../components/members/useMemberSorting";
import { countDriveConnectedMembers } from "../components/members/member-logic";
import { MemberStatusCard } from "../components/members/MemberStatusCard";
import { MemberRowItem } from "../components/members/MemberRowItem";
import { MembersEmptyState } from "../components/members/MembersEmptyState";
import { ManageMemberModal } from "../components/members/modal/ManageMemberModal";
import { useUpdateMemberRole, useRemoveMember } from "@/features/hubs/useHubs";
import { BENTO, fontFamily } from "../components/members/constants";
import CourseHubSkeleton from "../components/course-hub-skeleton";

interface MembersTabProps {
  hubId: string;
  members: CourseHubMember[];
  isLoading: boolean;
  myRole?: string;
  myUserId?: string;
  isArchived?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function MembersTab({
  hubId,
  members,
  isLoading,
  myRole = "STUDENT",
  myUserId = "",
  isArchived = false,
  onRefresh,
  isRefreshing = false,
}: MembersTabProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isOffline } = useNetworkStatus();
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    null,
  );
  const [pendingRole, setPendingRole] = useState<HubRole | null>(null);
  const inFlightRef = useRef(false);

  const updateRoleMutation = useUpdateMemberRole(hubId);
  const removeMemberMutation = useRemoveMember(hubId);

  const { sortedMembers, counts } = useMemberSorting(members);
  const driveConnectedCount = useMemo(
    () => countDriveConnectedMembers(members),
    [members],
  );
  const selectedMember = useMemo(
    () =>
      selectedMemberId
        ? sortedMembers.find((m) => m.id === selectedMemberId) ?? null
        : null,
    [selectedMemberId, sortedMembers],
  );

  const handleUpdateRole = useCallback(
    async (newRole: HubRole) => {
      if (
        !selectedMember ||
        inFlightRef.current ||
        updateRoleMutation.isPending ||
        removeMemberMutation.isPending
      ) {
        return;
      }

      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You are offline",
          text2: "Reconnect to the internet to update member roles.",
        });
        return;
      }

      inFlightRef.current = true;
      setPendingRole(newRole);
      try {
        await updateRoleMutation.mutateAsync({
          memberId: selectedMember.id,
          role: newRole,
        });
        Toast.show({
          type: "success",
          text1: "Role Updated",
          text2: `${selectedMember.user?.name || "Member"} is now ${newRole}`,
        });
        setSelectedMemberId(null);
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Update Failed",
          text2: extractApiErrorMessage(
            err,
            "Could not update member role",
            isOffline,
          ),
        });
      } finally {
        inFlightRef.current = false;
        setPendingRole(null);
      }
    },
    [
      selectedMember,
      isOffline,
      updateRoleMutation,
      removeMemberMutation.isPending,
    ],
  );

  const handleRemoveMember = useCallback(async () => {
    if (
      !selectedMember ||
      inFlightRef.current ||
      updateRoleMutation.isPending ||
      removeMemberMutation.isPending
    ) {
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to the internet to update hub membership.",
      });
      return;
    }

    const targetUserId =
      selectedMember.userId ?? selectedMember.user?.id ?? "";
    const isSelf = Boolean(myUserId && targetUserId === myUserId);

    inFlightRef.current = true;
    try {
      await removeMemberMutation.mutateAsync(
        isSelf ? { memberId: selectedMember.id, isSelf: true } : selectedMember.id,
      );
      setSelectedMemberId(null);
      if (isSelf) {
        Toast.show({ type: "success", text1: "You left this Course Hub" });
        router.replace("/(tabs)/hubs");
      } else {
        Toast.show({
          type: "success",
          text1: "Member Removed",
          text2: `${selectedMember.user?.name || "Member"} removed from course hub`,
        });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: isSelf ? "Failed to Leave" : "Action Failed",
        text2: extractApiErrorMessage(
          err,
          isSelf ? "Could not leave course hub" : "Could not remove member",
          isOffline,
        ),
      });
    } finally {
      inFlightRef.current = false;
    }
  }, [
    selectedMember,
    isOffline,
    myUserId,
    removeMemberMutation,
    updateRoleMutation.isPending,
    router,
  ]);

  const handleSelectMember = useCallback((member: CourseHubMember) => {
    setSelectedMemberId(member.id);
  }, []);

  const handleCloseModal = useCallback(() => {
    if (inFlightRef.current) return;
    setSelectedMemberId(null);
  }, []);

  const renderHeader = useCallback(() => {
    return (
      <View>
        {isOffline ? (
          <View style={styles.offlineBanner}>
            <Feather
              name="wifi-off"
              size={14}
              color={colors.semantic.amber.darkText}
            />
            <Text style={styles.offlineBannerText}>
              You are offline. Role and membership actions are unavailable.
            </Text>
          </View>
        ) : null}
        <MemberStatusCard
          total={counts.total}
          teachers={counts.teachers}
          students={counts.students}
          driveConnectedCount={driveConnectedCount}
        />
      </View>
    );
  }, [counts, driveConnectedCount, isOffline]);

  const renderMemberRow = useCallback(
    ({ item }: { item: CourseHubMember }) => {
      return <MemberRowItem member={item} onPress={handleSelectMember} />;
    },
    [handleSelectMember],
  );

  return (
    <View style={styles.container}>
      {isLoading ? (
        <CourseHubSkeleton variant="members" />
      ) : (
        <FlatList
          data={sortedMembers}
          keyExtractor={(item) => item.id || item.user?.id}
          renderItem={renderMemberRow}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 24, 40) },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
                colors={[BENTO.navy]}
                progressBackgroundColor={colors.white}
                tintColor={BENTO.navy}
              />
            ) : undefined
          }
          ListEmptyComponent={MembersEmptyState}
        />
      )}

      {selectedMember && (
        <ManageMemberModal
          isVisible={!!selectedMember}
          onClose={handleCloseModal}
          selectedMember={selectedMember}
          myRole={myRole}
          myUserId={myUserId}
          isArchived={isArchived}
          teacherCount={counts.teachers}
          pendingRole={pendingRole}
          onUpdateRole={handleUpdateRole}
          onRemoveMember={handleRemoveMember}
          isPending={
            updateRoleMutation.isPending || removeMemberMutation.isPending
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 6,
  },
});
