import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  BackHandler,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";

// Header
import HubHeader from "./components/hub-header";
import { getHubTheme } from "@/features/hubs/hub-themes";

// 5 Bento Content Tabs
import StreamTab from "./tabs/StreamTab";
import ClassworkTab from "./tabs/ClassworkTab";
import MaterialsTab from "./tabs/MaterialsTab";
import ReviewTab from "./tabs/ReviewTab";
import MembersTab from "./tabs/MembersTab";

// Options & Management Modals
import { EditHubModal, type EditHubPayload } from "./components/edit-hub";
import HubOptionsModal from "./components/hub-options-modal";
import EditClassLinkModal from "./components/edit-class-link-modal";
import CourseHubSkeleton from "./components/course-hub-skeleton";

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
  classifyHubDetailError,
  resolveHubDetailBackHref,
  resolveLeaveMembershipId,
} from "@/features/hubs/hub-core-logic";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  white: colors.white,
  neutralText: colors.onSurface,
  subtleText: colors.slate500,
  cardRadius: 20,
  pillRadius: 9999,
  border: colors.navyAlpha08,
};

export type HubTabId = "stream" | "classwork" | "materials" | "review" | "members";

interface TabDefinition {
  id: HubTabId;
  label: string;
  icon: keyof typeof Feather.glyphMap;
}

const TABS: TabDefinition[] = [
  { id: "stream", label: "Stream", icon: "activity" },
  { id: "classwork", label: "Classwork", icon: "clipboard" },
  { id: "materials", label: "Materials", icon: "folder" },
  { id: "review", label: "Review", icon: "star" },
  { id: "members", label: "Members", icon: "users" },
];

export interface HubDetailProps {
  hubId: string;
}

export function HubDetail({ hubId }: HubDetailProps) {
  const router = useRouter();
  const searchParams = useLocalSearchParams<{
    id?: string;
    tab?: string;
    colorIndex?: string;
    assessmentId?: string;
    fromNotification?: string;
  }>();

  // Deep-linkable tab state
  const initialTab = (
    searchParams.assessmentId
      ? "classwork"
      : searchParams.tab &&
          ["stream", "classwork", "materials", "review", "members"].includes(
            searchParams.tab,
          )
        ? searchParams.tab
        : "stream"
  ) as HubTabId;

  const [activeTab, setActiveTab] = useState<HubTabId>(initialTab);

  // Modals state
  const [isEditHubModalVisible, setIsEditHubModalVisible] = useState(false);
  const [editHubError, setEditHubError] = useState<string | null>(null);
  const updateHubInFlightRef = useRef(false);
  const editToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isHubOptionsVisible, setIsHubOptionsVisible] = useState(false);

  useEffect(() => {
    return () => {
      if (editToastTimerRef.current) {
        clearTimeout(editToastTimerRef.current);
      }
    };
  }, []);
  const [isEditClassLinkModalVisible, setIsEditClassLinkModalVisible] = useState(false);

  const { user: currentUser, role: userGlobalRole } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin =
    userGlobalRole === "ADMIN" || (currentUser as { role?: string } | null)?.role === "ADMIN";

  const {
    data: hubDetails,
    isLoading: isLoadingHub,
    isError: isHubError,
    error: hubError,
    refetch: refetchHub,
    isRefetching: isRefetchingHub,
  } = useHubDetails(hubId);

  const { data: myHubs } = useMyHubsList(!isAdmin);

  // Resolve matching theme from Course Hubs card list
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

  // Keep state synced with URL parameter if it changes externally
  useEffect(() => {
    if (searchParams.assessmentId) {
      if (activeTab !== "classwork") {
        setActiveTab("classwork");
      }
    } else if (
      searchParams.tab &&
      ["stream", "classwork", "materials", "review", "members"].includes(searchParams.tab) &&
      searchParams.tab !== activeTab
    ) {
      setActiveTab(searchParams.tab as HubTabId);
    }
  }, [searchParams.tab, searchParams.assessmentId, activeTab]);

  const handleTabPress = (tabId: HubTabId) => {
    setActiveTab(tabId);
    router.setParams({ tab: tabId, assessmentId: "" });
  };

  // User membership & role resolution
  const myHubMembership = myHubs?.find(
    (m) => m.hubId === hubId || m.hub?.id === hubId,
  );
  const myUserId = currentUser?.id || myHubMembership?.userId;

  const memberFromDetails = hubDetails?.members?.find(
    (m) => m.userId === myUserId || m.user?.id === myUserId,
  );

  const myRole = isAdmin
    ? "ADMIN"
    : memberFromDetails?.role ||
      myHubMembership?.role ||
      (userGlobalRole === "TEACHER" ? "TEACHER" : "STUDENT");

  const isTeacher =
    !isAdmin &&
    (userGlobalRole === "TEACHER" ||
      myRole === "TEACHER" ||
      hubDetails?.teacherId === myUserId);

  const isCR =
    !isAdmin &&
    (myRole === "CR" ||
      currentUser?.studentProfile?.isCR === true);

  const isArchived = Boolean(hubDetails?.isArchived);
  const canPostAnnouncement = !isAdmin && canUserEditHub(userGlobalRole, myRole, isArchived);
  const canEditClassLink = !isAdmin && canUserEditHub(userGlobalRole, myRole, isArchived);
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

  const handleUpdateHub = async (payload: EditHubPayload) => {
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
  };

  const handleUpdateClassLink = async (meetUrl: string | null) => {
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
    }
  };

  const handleArchiveHub = async () => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to update archive status.",
      });
      return;
    }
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
    }
  };

  const handleDeleteHub = async () => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to delete this course hub.",
      });
      return;
    }
    try {
      await deleteHubMutation.mutateAsync(hubId);
      Toast.show({ type: "success", text1: "Course Hub Deleted" });
      if (isAdmin) {
        router.replace("/(tabs)/admin_course_hubs");
      } else {
        router.replace("/(tabs)/hubs");
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Deletion Failed",
        text2: extractApiErrorMessage(
          err,
          "Could not delete this course hub.",
          isOffline,
        ),
      });
    }
  };

  const handleLeaveHub = async () => {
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
    try {
      await removeMemberMutation.mutateAsync(membershipId);
      Toast.show({ type: "success", text1: "You left this Course Hub" });
      router.replace("/(tabs)/hubs");
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Failed to Leave",
        text2: extractApiErrorMessage(
          err,
          "Could not leave this course hub.",
          isOffline,
        ),
      });
    }
  };

  const handleToggleLive = async (isLive: boolean, meetUrl?: string) => {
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
    }
  };

  if (isLoadingHub) {
    return (
      <View style={styles.container}>
        <ExpoStatusBar style="dark" />
        <CourseHubSkeleton />
      </View>
    );
  }

  if (isHubError || !hubDetails) {
    const classified = classifyHubDetailError(hubError, isOffline);
    return (
      <View style={styles.recoveryContainer}>
        <ExpoStatusBar style="dark" />
        <View style={styles.recoveryCard}>
          <View style={styles.recoveryIconCircle}>
            <Feather
              name={classified.kind === "offline" ? "wifi-off" : "alert-circle"}
              size={32}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.recoveryTitle}>{classified.title}</Text>
          <Text style={styles.recoveryMessage}>{classified.message}</Text>
          <View style={styles.recoveryActionsRow}>
            {classified.kind !== "not_found" && classified.kind !== "forbidden" ? (
              <TouchableOpacity
                style={styles.recoveryPrimaryBtn}
                onPress={() => void refetchHub()}
                activeOpacity={0.8}
              >
                <Feather
                  name="refresh-cw"
                  size={15}
                  color={colors.white}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.recoveryPrimaryText}>Try Again</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              style={styles.recoverySecondaryBtn}
              onPress={handleBack}
              activeOpacity={0.8}
            >
              <Feather
                name="arrow-left"
                size={15}
                color={BENTO_COLORS.deepNavy}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.recoverySecondaryText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ExpoStatusBar style="dark" />
      <View style={styles.headerWrapper}>
        <HubHeader
          hubDetails={hubDetails}
          canManage={canManage}
          canEditClassLink={canEditClassLink}
          isAdmin={isAdmin}
          onOptionsPress={() => setIsHubOptionsVisible(true)}
          onLiveClassPress={() => setIsEditClassLinkModalVisible(true)}
          onEditClassLink={() => setIsEditClassLinkModalVisible(true)}
          onBack={handleBack}
          theme={hubTheme}
        />
      </View>

      {isOffline && (
        <View style={styles.offlineBanner}>
          <Feather
            name="wifi-off"
            size={14}
            color={colors.semantic.amber.darkText}
          />
          <Text style={styles.offlineBannerText}>
            You are offline. Changes are disabled until you reconnect.
          </Text>
        </View>
      )}

      {isArchived && (
        <View style={styles.archivedBanner}>
          <Feather
            name="archive"
            size={14}
            color={colors.semantic.amber.darkText}
          />
          <Text style={styles.archivedBannerText}>
            This Course Hub is archived and in read-only mode.
          </Text>
        </View>
      )}

      <View style={styles.tabsWrapper} accessibilityRole="tablist">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={({ pressed }) => [
                  styles.tabButton,
                  isActive && styles.tabButtonActive,
                  pressed && Platform.OS === "ios" && { opacity: 0.8 },
                ]}
                hitSlop={4}
                android_ripple={{
                  color: isActive ? colors.whiteAlpha20 : colors.navyAlpha08,
                  borderless: false,
                }}
                onPress={() => handleTabPress(tab.id)}
                accessible={true}
                accessibilityRole="tab"
                accessibilityLabel={`${tab.label} tab`}
                accessibilityState={{ selected: isActive }}
              >
                <Feather
                  name={tab.icon}
                  size={14}
                  color={isActive ? colors.white : BENTO_COLORS.subtleText}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                  maxFontSizeMultiplier={1.2}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.tabContentContainer}>
        {activeTab === "stream" && (
          <StreamTab
            hubId={hubId}
            hubDetails={hubDetails}
            canManage={canManage}
            canPostAnnouncement={canPostAnnouncement}
            currentUserId={myUserId}
            myRole={myRole}
            isTeacher={isTeacher}
            isCR={isCR}
            isArchived={isArchived}
            isAdmin={isAdmin}
          />
        )}

        {activeTab === "classwork" && (
          <ClassworkTab
            hubId={hubId}
            hubDetails={hubDetails}
            canManage={canManage}
            canSubmit={!isTeacher && !isAdmin && !isArchived}
            isTeacher={isTeacher}
            isCR={isCR}
            isAdmin={isAdmin}
            isArchived={isArchived}
            myRole={myRole}
            readOnly={isAdmin || isArchived}
            currentUserId={myUserId}
            initialAssessmentId={searchParams.assessmentId}
            fromNotification={Boolean(searchParams.fromNotification === "true" || searchParams.assessmentId)}
          />
        )}

        {activeTab === "materials" && (
          <MaterialsTab
            hubId={hubId}
            hubDetails={hubDetails}
            canManage={canManage}
            currentUserId={myUserId}
            readOnly={isAdmin || isArchived}
            myRole={myRole}
            isTeacher={isTeacher}
            isCR={isCR}
            isArchived={isArchived}
            isAdmin={isAdmin}
          />
        )}

        {activeTab === "review" && (
          <ReviewTab
            hubId={hubId}
            isTeacher={isTeacher}
            isAdmin={isAdmin}
            isArchived={isArchived}
            myRole={myRole}
            readOnly={isAdmin || isArchived}
            canManage={!isAdmin && !isArchived && isTeacher}
            canSubmit={!isTeacher && !isAdmin && !isArchived}
            currentUserId={myUserId}
          />
        )}

        {activeTab === "members" && (
          <MembersTab
            hubId={hubId}
            members={hubDetails?.members || []}
            isLoading={isLoadingHub}
            myRole={myRole}
            myUserId={myUserId}
            isArchived={isArchived}
            onRefresh={refetchHub}
            isRefreshing={isRefetchingHub}
          />
        )}
      </View>

      {/* --- MODALS --- */}
      <EditClassLinkModal
        isVisible={isEditClassLinkModalVisible}
        onClose={() => setIsEditClassLinkModalVisible(false)}
        currentMeetUrl={hubDetails?.meetUrl}
        courseName={hubDetails?.courseName ?? undefined}
        isClassLive={Boolean(hubDetails?.isClassLive)}
        isArchived={isArchived}
        onSave={handleUpdateClassLink}
        onToggleLive={handleToggleLive}
        isPending={updateHubMutation.isPending}
        isTogglePending={toggleLiveClassMutation.isPending}
      />

      <EditHubModal
        isVisible={isEditHubModalVisible}
        onClose={() => {
          setEditHubError(null);
          setIsEditHubModalVisible(false);
        }}
        onSubmit={handleUpdateHub}
        isPending={updateHubMutation.isPending}
        hubDetails={hubDetails}
        submitError={editHubError}
      />

      <HubOptionsModal
        isVisible={isHubOptionsVisible}
        onClose={() => setIsHubOptionsVisible(false)}
        canManage={canManage}
        canArchive={canArchive}
        canDelete={canDelete}
        canLeave={canLeave}
        isAdmin={isAdmin}
        isArchived={isArchived}
        isTeacher={isTeacher}
        hubDetails={hubDetails}
        isPending={
          archiveHubMutation.isPending ||
          deleteHubMutation.isPending ||
          removeMemberMutation.isPending
        }
        onViewMembers={() => {
          setIsHubOptionsVisible(false);
          handleTabPress("members");
        }}
        onEditHub={() => {
          setEditHubError(null);
          setIsHubOptionsVisible(false);
          setIsEditHubModalVisible(true);
        }}
        onArchiveHub={handleArchiveHub}
        onDeleteHub={handleDeleteHub}
        onLeaveHub={handleLeaveHub}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
  },
  recoveryContainer: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  recoveryCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BENTO_COLORS.border,
  },
  recoveryIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  recoveryTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    textAlign: "center",
    marginBottom: 8,
  },
  recoveryMessage: {
    fontFamily,
    fontSize: 13.5,
    color: BENTO_COLORS.subtleText,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  recoveryActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  recoveryPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9999,
  },
  recoveryPrimaryText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
  recoverySecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate100,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 9999,
  },
  recoverySecondaryText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 2,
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
  archivedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 2,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.amber.softSurface,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  archivedBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
  },
  headerWrapper: {
    zIndex: 20,
  },

  tabsWrapper: {
    backgroundColor: BENTO_COLORS.background,
    paddingVertical: 4,
    zIndex: 1,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  tabsContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
    alignItems: "center",
  },
  tabButton: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: BENTO_COLORS.pillRadius,
    backgroundColor: BENTO_COLORS.white,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    elevation: 1,
    overflow: "hidden",
  },
  tabButtonActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
    elevation: 2,
  },
  tabText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_COLORS.subtleText,
    includeFontPadding: false,
  },
  tabTextActive: {
    color: colors.white,
  },

  tabContentContainer: {
    flex: 1,
    zIndex: 1,
  },
});
