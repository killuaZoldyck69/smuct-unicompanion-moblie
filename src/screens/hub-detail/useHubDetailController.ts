import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { BackHandler } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";

import { getHubTheme } from "@/features/hubs/hub-themes";
import {
  useHubDetails,
  useMyHubsList,
  useUpdateHub,
  useArchiveHub,
  useDeleteHub,
  useRemoveMember,
  useToggleLiveClass,
} from "@/features/hubs/useHubs";
import {
  canUserArchiveHub,
  canUserDeleteHub,
  canUserEditHub,
  canUserLeaveHub,
  isValidHubUuid,
  resolveEffectiveClientHubRole,
  resolveHubDetailBackHref,
  resolveLeaveMembershipId,
} from "@/features/hubs/hub-core-logic";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { EditHubPayload } from "./components/edit-hub";

export type HubTabId = "stream" | "classwork" | "materials" | "review" | "members";

const VALID_HUB_TABS: readonly HubTabId[] = [
  "stream",
  "classwork",
  "materials",
  "review",
  "members",
];

function isValidHubTab(value?: string): value is HubTabId {
  return Boolean(value && VALID_HUB_TABS.includes(value as HubTabId));
}

/**
 * Coordinates Course Hub detail queries, role/lifecycle permissions, URL-synced tabs,
 * and mutation handlers with synchronous in-flight guards.
 */
export function useHubDetailController(hubId: string) {
  const router = useRouter();
  const searchParams = useLocalSearchParams<{
    id?: string;
    tab?: string;
    section?: string;
    colorIndex?: string;
    assessmentId?: string;
    fromNotification?: string;
  }>();

  const initialTab: HubTabId = searchParams.assessmentId
    ? "classwork"
    : isValidHubTab(searchParams.tab)
      ? searchParams.tab
      : "stream";

  const [activeTab, setActiveTab] = useState<HubTabId>(initialTab);
  const [isEditHubModalVisible, setIsEditHubModalVisible] = useState(false);
  const [editHubError, setEditHubError] = useState<string | null>(null);
  const [isHubOptionsVisible, setIsHubOptionsVisible] = useState(false);
  const [isEditClassLinkModalVisible, setIsEditClassLinkModalVisible] =
    useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const updateHubInFlightRef = useRef(false);
  const actionInFlightRef = useRef(false);
  const editToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (editToastTimerRef.current) {
        clearTimeout(editToastTimerRef.current);
      }
    };
  }, []);

  const { user: currentUser, role: userGlobalRole } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = userGlobalRole === "ADMIN";

  const isValidId = isValidHubUuid(hubId);

  const {
    data: hubDetails,
    isLoading: isLoadingHub,
    isError: isHubQueryError,
    error: hubQueryError,
    refetch: refetchHub,
    isRefetching: isRefetchingHub,
  } = useHubDetails(hubId);

  const isHubError = isHubQueryError || !isValidId;
  const hubError = !isValidId
    ? { response: { status: 400 }, message: "Invalid course hub ID" }
    : hubQueryError;

  const { data: myHubs } = useMyHubsList(!isAdmin);

  const hubTheme = useMemo(() => {
    let colorIdx: string | number | null = null;
    if (
      searchParams.colorIndex !== undefined &&
      searchParams.colorIndex !== null &&
      !isNaN(Number(searchParams.colorIndex))
    ) {
      colorIdx = searchParams.colorIndex;
    } else if (Array.isArray(myHubs)) {
      const idx = myHubs.findIndex(
        (m) => m.hubId === hubId || m.hub?.id === hubId,
      );
      if (idx !== -1) {
        colorIdx = idx;
      }
    }
    return getHubTheme(hubId, colorIdx);
  }, [searchParams.colorIndex, myHubs, hubId]);

  const updateHubMutation = useUpdateHub(hubId);
  const archiveHubMutation = useArchiveHub(hubId);
  const deleteHubMutation = useDeleteHub();
  const removeMemberMutation = useRemoveMember(hubId);
  const toggleLiveClassMutation = useToggleLiveClass(hubId);

  // Sync URL params -> state cleanly without reverting local tab taps
  useEffect(() => {
    if (searchParams.assessmentId) {
      setActiveTab((prev) => (prev === "classwork" ? prev : "classwork"));
      return;
    }
    const nextTab = searchParams.tab;
    if (isValidHubTab(nextTab)) {
      setActiveTab((prev) => (prev === nextTab ? prev : nextTab));
    }
  }, [searchParams.tab, searchParams.assessmentId]);

  const handleTabPress = useCallback(
    (tabId: HubTabId) => {
      setActiveTab(tabId);
      router.setParams({ tab: tabId, assessmentId: "", section: "" });
    },
    [router],
  );

  const handleClearInitialAssessment = useCallback(() => {
    router.setParams({ assessmentId: "" });
  }, [router]);

  const myHubMembership = myHubs?.find(
    (m) => m.hubId === hubId || m.hub?.id === hubId,
  );
  const myUserId = currentUser?.id || myHubMembership?.userId;

  const memberFromDetails = hubDetails?.members?.find(
    (m) => m.userId === myUserId || m.user?.id === myUserId,
  );

  const myRole = useMemo(() => {
    const memberProfile = memberFromDetails?.user?.studentProfile as
      | { isCR?: boolean }
      | null
      | undefined;
    const currentUserWithCr = currentUser as
      | { isCR?: boolean; studentProfile?: { isCR?: boolean } | null }
      | null
      | undefined;

    return resolveEffectiveClientHubRole(
      memberFromDetails?.role ?? myHubMembership?.role,
      userGlobalRole,
      memberProfile?.isCR ??
        currentUserWithCr?.studentProfile?.isCR ??
        currentUserWithCr?.isCR,
    );
  }, [
    memberFromDetails?.role,
    memberFromDetails?.user?.studentProfile,
    myHubMembership?.role,
    userGlobalRole,
    currentUser,
  ]);

  const isTeacher =
    !isAdmin &&
    (userGlobalRole === "TEACHER" ||
      myRole === "TEACHER" ||
      hubDetails?.teacherId === myUserId);

  const isCR =
    !isAdmin &&
    (myRole === "CR" || currentUser?.studentProfile?.isCR === true);

  const isArchived = Boolean(hubDetails?.isArchived);
  const canPostAnnouncement =
    !isAdmin && canUserEditHub(userGlobalRole, myRole, isArchived);
  const canEditClassLink =
    !isAdmin && canUserEditHub(userGlobalRole, myRole, isArchived);
  const canManage = canPostAnnouncement;
  const canArchive = canUserArchiveHub(userGlobalRole, myRole);
  const canDelete = canUserDeleteHub(userGlobalRole, myRole);

  const teacherCount = useMemo(
    () =>
      Array.isArray(hubDetails?.members)
        ? hubDetails.members.filter((m: { role?: string }) => m.role === "TEACHER")
            .length
        : 1,
    [hubDetails?.members],
  );
  const canLeave =
    !isAdmin && canUserLeaveHub(userGlobalRole, myRole, teacherCount);

  const handleBack = useCallback(() => {
    router.replace(
      resolveHubDetailBackHref({
        fromNotification: searchParams.fromNotification,
        assessmentId: searchParams.assessmentId,
        isAdmin,
      }),
    );
  }, [
    router,
    searchParams.fromNotification,
    searchParams.assessmentId,
    isAdmin,
  ]);

  useEffect(() => {
    const onHardwareBack = () => {
      handleBack();
      return true;
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onHardwareBack);
    return () => sub.remove();
  }, [handleBack]);

  const handleUpdateHub = useCallback(
    async (payload: EditHubPayload) => {
      if (updateHubInFlightRef.current) return;
      if (isOffline) {
        const offlineMsg =
          "You appear to be offline. Check your connection and try again.";
        setEditHubError(offlineMsg);
        Toast.show({
          type: "error",
          text1: "You're Offline",
          text2: offlineMsg,
        });
        return;
      }
      updateHubInFlightRef.current = true;
      setEditHubError(null);
      try {
        await updateHubMutation.mutateAsync(payload);
        setIsEditHubModalVisible(false);
        if (editToastTimerRef.current) {
          clearTimeout(editToastTimerRef.current);
        }
        editToastTimerRef.current = setTimeout(() => {
          Toast.show({
            type: "success",
            text1: "Course Hub Updated!",
            text2: "Your course hub details have been saved.",
          });
        }, 220);
      } catch (err: unknown) {
        const msg = extractApiErrorMessage(
          err,
          "Could not update course hub. Please try again.",
          isOffline,
        );
        setEditHubError(msg);
        Toast.show({
          type: "error",
          text1: "Update Failed",
          text2: msg,
        });
      } finally {
        updateHubInFlightRef.current = false;
      }
    },
    [isOffline, updateHubMutation],
  );

  const handleUpdateClassLink = useCallback(
    async (meetUrl: string | null) => {
      if (actionInFlightRef.current) return;
      if (!canEditClassLink) {
        Toast.show({
          type: "error",
          text1: "Permission Denied",
          text2: isArchived
            ? "Unarchive this Course Hub to modify the class link."
            : "Only Teachers and student CRs can edit the class link.",
        });
        return;
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You are offline",
          text2: "Reconnect to update the class link.",
        });
        return;
      }
      actionInFlightRef.current = true;
      try {
        await updateHubMutation.mutateAsync({ meetUrl });
        Toast.show({
          type: "success",
          text1: meetUrl ? "Class Link Saved!" : "Class Link Removed",
        });
        setIsEditClassLinkModalVisible(false);
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Failed to Update Link",
          text2: extractApiErrorMessage(
            err,
            "Could not update class link",
            isOffline,
          ),
        });
      } finally {
        actionInFlightRef.current = false;
      }
    },
    [canEditClassLink, isArchived, isOffline, updateHubMutation],
  );

  const handleArchiveHub = useCallback(async () => {
    if (actionInFlightRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to update archive status.",
      });
      return;
    }
    actionInFlightRef.current = true;
    try {
      const nextArchived = !hubDetails?.isArchived;
      await archiveHubMutation.mutateAsync(nextArchived);
      Toast.show({
        type: "success",
        text1: nextArchived ? "Course Hub Archived" : "Course Hub Restored",
      });
      setIsHubOptionsVisible(false);
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Archive Failed",
        text2: extractApiErrorMessage(
          err,
          "Could not update archive status.",
          isOffline,
        ),
      });
    } finally {
      actionInFlightRef.current = false;
    }
  }, [archiveHubMutation, hubDetails?.isArchived, isOffline]);

  const handleDeleteHub = useCallback(async () => {
    if (actionInFlightRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to delete this course hub.",
      });
      return;
    }
    actionInFlightRef.current = true;
    try {
      setIsExiting(true);
      await deleteHubMutation.mutateAsync(hubId);
      setIsHubOptionsVisible(false);
      Toast.show({ type: "success", text1: "Course Hub Deleted" });
      router.replace(isAdmin ? "/(tabs)/admin_course_hubs" : "/(tabs)/hubs");
    } catch (err: unknown) {
      setIsExiting(false);
      Toast.show({
        type: "error",
        text1: "Deletion Failed",
        text2: extractApiErrorMessage(
          err,
          "Could not delete this course hub.",
          isOffline,
        ),
      });
    } finally {
      actionInFlightRef.current = false;
    }
  }, [deleteHubMutation, hubId, isAdmin, isOffline, router]);

  const handleLeaveHub = useCallback(async () => {
    if (actionInFlightRef.current) return;
    const membershipId =
      resolveLeaveMembershipId(hubDetails?.members, myUserId) ??
      myHubMembership?.id;
    if (!membershipId) {
      Toast.show({
        type: "error",
        text1: "Unable to Leave",
        text2: "Could not find your active membership in this hub.",
      });
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to leave this course hub.",
      });
      return;
    }
    actionInFlightRef.current = true;
    try {
      setIsExiting(true);
      await removeMemberMutation.mutateAsync({ memberId: membershipId, isSelf: true });
      setIsHubOptionsVisible(false);
      Toast.show({ type: "success", text1: "You left this Course Hub" });
      router.replace("/(tabs)/hubs");
    } catch (err: unknown) {
      setIsExiting(false);
      Toast.show({
        type: "error",
        text1: "Failed to Leave",
        text2: extractApiErrorMessage(
          err,
          "Could not leave this course hub.",
          isOffline,
        ),
      });
    } finally {
      actionInFlightRef.current = false;
    }
  }, [
    hubDetails?.members,
    isOffline,
    myHubMembership?.id,
    myUserId,
    removeMemberMutation,
    router,
  ]);

  const handleToggleLive = useCallback(
    async (isLive: boolean, meetUrl?: string) => {
      if (actionInFlightRef.current) return;
      if (!canEditClassLink) {
        Toast.show({
          type: "error",
          text1: "Permission Denied",
          text2: isArchived
            ? "Unarchive this Course Hub to start a live class."
            : "Only Teachers and student CRs can toggle live classes.",
        });
        return;
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You are offline",
          text2: "Reconnect to update live class status.",
        });
        return;
      }
      actionInFlightRef.current = true;
      try {
        await toggleLiveClassMutation.mutateAsync({ isLive, meetUrl });
        Toast.show({
          type: "success",
          text1: isLive ? "Class is Now Live!" : "Live Class Ended",
          text2: isLive ? "Students can now 1-tap join the class." : undefined,
        });
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Status Update Failed",
          text2: extractApiErrorMessage(
            err,
            "Could not update live class status.",
            isOffline,
          ),
        });
      } finally {
        actionInFlightRef.current = false;
      }
    },
    [canEditClassLink, isArchived, isOffline, toggleLiveClassMutation],
  );

  return {
    activeTab,
    handleTabPress,
    handleClearInitialAssessment,
    searchParams,
    isOffline,
    isAdmin,
    hubDetails,
    isLoadingHub,
    isHubError,
    hubError,
    refetchHub,
    isRefetchingHub,
    isExiting,
    hubTheme,
    myUserId,
    myRole,
    isTeacher,
    isCR,
    isArchived,
    canManage,
    canPostAnnouncement,
    canEditClassLink,
    canArchive,
    canDelete,
    canLeave,
    handleBack,
    handleUpdateHub,
    handleUpdateClassLink,
    handleArchiveHub,
    handleDeleteHub,
    handleLeaveHub,
    handleToggleLive,
    isEditHubModalVisible,
    setIsEditHubModalVisible,
    editHubError,
    setEditHubError,
    isHubOptionsVisible,
    setIsHubOptionsVisible,
    isEditClassLinkModalVisible,
    setIsEditClassLinkModalVisible,
    isUpdateHubPending: updateHubMutation.isPending,
    isToggleLivePending: toggleLiveClassMutation.isPending,
    isOptionsActionPending:
      archiveHubMutation.isPending ||
      deleteHubMutation.isPending ||
      removeMemberMutation.isPending,
  };
}
