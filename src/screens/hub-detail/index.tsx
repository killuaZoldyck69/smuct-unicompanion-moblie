import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  BackHandler,
  StatusBar,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";

// Header
import HubHeader from "./components/hub-header";
import { getHubTheme } from "@/features/hubs/hub-themes";
import { resolveCourseTheme } from "@/screens/hubs/theme/course-theme-resolver";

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
  useMyHubs,
  useUpdateHub,
  useArchiveHub,
  useDeleteHub,
  useRemoveMember,
  useToggleLiveClass,
} from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { fontFamily, titleFontFamily } from "@/theme/typography";

// ==================================================
// 1. SOFT CAMPUS BENTO DESIGN SYSTEM CONSTANTS
// ==================================================
const BENTO_COLORS = {
  background: "#f7f9fb",
  deepNavy: "#131b2e",
  white: "#ffffff",
  neutralText: "#191c1d",
  subtleText: "#64748b",
  cardRadius: 20,
  pillRadius: 9999,
  border: "rgba(19, 27, 46, 0.08)",
  shadow: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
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
  const [isHubOptionsVisible, setIsHubOptionsVisible] = useState(false);
  const [isEditClassLinkModalVisible, setIsEditClassLinkModalVisible] = useState(false);

  // --- Data Fetching ---
  const {
    data: hubDetails,
    isLoading: isLoadingHub,
    refetch: refetchHub,
    isRefetching: isRefetchingHub,
  } = useHubDetails(hubId);

  const { data: myHubs } = useMyHubs();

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
        (m: any) => m.hubId === hubId || m.hub?.id === hubId,
      );
      if (idx !== -1) {
        colorIdx = idx;
      }
    }
    return getHubTheme(hubId, colorIdx);
  }, [searchParams.colorIndex, myHubs, hubId]);

  const resolvedVisualTheme = useMemo(
    () => resolveCourseTheme(hubDetails),
    [hubDetails]
  );
  const headerBg = hubTheme?.bg || resolvedVisualTheme?.bg || "#d1fae5";

  // Restore transparent status bar on unmount
  useEffect(() => {
    return () => {
      if (Platform.OS === "android") {
        StatusBar.setBackgroundColor("transparent", true);
      }
    };
  }, []);

  // --- Mutations ---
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

  const { user: currentUser, role: userGlobalRole } = useCurrentUser();
  const isAdmin =
    userGlobalRole === "ADMIN" || (currentUser as any)?.role === "ADMIN";

  // User membership & role resolution
  const myHubMembership = myHubs?.find(
    (m: any) => m.hubId === hubId || m.hub?.id === hubId
  );
  const myUserId = currentUser?.id || myHubMembership?.userId;

  const memberFromDetails = hubDetails?.members?.find(
    (m: any) => m.userId === myUserId || m.user?.id === myUserId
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
      (currentUser?.studentProfile as any)?.isCR === true);

  const canPostAnnouncement = !isAdmin && (isTeacher || isCR);
  const canEditClassLink = !isAdmin && (isTeacher || isCR);
  const canManage = !isAdmin && canPostAnnouncement;

  const handleBack = useCallback(() => {
    if (searchParams.fromNotification === "true" || searchParams.assessmentId) {
      router.replace("/(tabs)/notifications");
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/hubs");
    }
  }, [router, searchParams.fromNotification, searchParams.assessmentId]);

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
    updateHubInFlightRef.current = true;
    setEditHubError(null);
    try {
      await updateHubMutation.mutateAsync(payload);
      setIsEditHubModalVisible(false);
      Toast.show({ type: "success", text1: "Course Hub Updated" });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      setEditHubError(
        apiErr?.response?.data?.message ||
          apiErr?.message ||
          "Could not update course hub. Please try again.",
      );
    } finally {
      updateHubInFlightRef.current = false;
    }
  };

  const handleUpdateClassLink = async (meetUrl: string | null) => {
    if (!canEditClassLink) {
      Toast.show({
        type: "error",
        text1: "Permission Denied",
        text2: "Only Teachers and student CRs can edit the class link.",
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
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Failed to Update Link",
        text2: err?.response?.data?.message || err.message || "Could not update class link",
      });
    }
  };

  const handleArchiveHub = async () => {
    try {
      const nextArchived = !hubDetails?.isArchived;
      await archiveHubMutation.mutateAsync(nextArchived);
      Toast.show({
        type: "success",
        text1: nextArchived ? "Course Hub Archived" : "Course Hub Restored",
      });
      setIsHubOptionsVisible(false);
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Archive Failed",
        text2: err?.response?.data?.message || err.message,
      });
    }
  };

  const handleDeleteHub = async () => {
    try {
      await deleteHubMutation.mutateAsync(hubId);
      Toast.show({ type: "success", text1: "Course Hub Deleted" });
      if (isAdmin) {
        router.replace("/(tabs)/admin_course_hubs");
      } else {
        router.replace("/(tabs)/hubs");
      }
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Deletion Failed",
        text2: err?.response?.data?.message || err.message,
      });
    }
  };

  const handleLeaveHub = async () => {
    if (!myHubMembership?.id) return;
    try {
      await removeMemberMutation.mutateAsync(myHubMembership.id);
      Toast.show({ type: "success", text1: "You left this Course Hub" });
      router.replace("/(tabs)/hubs");
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Failed to Leave",
        text2: err?.response?.data?.message || err.message,
      });
    }
  };

  const handleToggleLive = async (isLive: boolean, meetUrl?: string) => {
    try {
      await toggleLiveClassMutation.mutateAsync({ isLive, meetUrl });
      Toast.show({
        type: "success",
        text1: isLive ? "Class is Now Live! 🟢" : "Live Class Ended",
        text2: isLive ? "Students can now 1-tap join Google Meet." : undefined,
      });
    } catch (err: any) {
      Toast.show({
        type: "error",
        text1: "Status Update Failed",
        text2: err?.response?.data?.message || err.message,
      });
    }
  };

  if (isLoadingHub) {
    return (
      <View style={styles.container}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={headerBg}
          translucent={true}
        />
        <CourseHubSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={headerBg}
        translucent={true}
      />
      {/* 1. COMPACT BENTO COURSE HEADER */}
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

      {/* 2. THE 5 SOFT BENTO PRIMARY TABS */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContainer}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => handleTabPress(tab.id)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="tab"
                accessibilityLabel={`${tab.label} tab`}
                accessibilityState={{ selected: isActive }}
              >
                <Feather
                  name={tab.icon}
                  size={14}
                  color={isActive ? "#ffffff" : BENTO_COLORS.subtleText}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 3. PRIMARY CONTENT TAB VIEW */}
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
          />
        )}

        {activeTab === "classwork" && (
          <ClassworkTab
            hubId={hubId}
            hubDetails={hubDetails}
            canManage={canManage}
            canSubmit={!isTeacher && !isAdmin}
            isTeacher={isTeacher}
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
            readOnly={isAdmin}
          />
        )}

        {activeTab === "review" && (
          <ReviewTab
            hubId={hubId}
            isTeacher={isTeacher}
            canManage={!isAdmin && isTeacher}
            canSubmit={!isTeacher && !isAdmin}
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
        courseName={hubDetails?.courseName}
        onSave={handleUpdateClassLink}
        isPending={updateHubMutation.isPending}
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
        isAdmin={isAdmin}
        isArchived={hubDetails?.isArchived}
        isTeacher={myRole === "TEACHER"}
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
  // --- HEADER WRAPPER (ELEVATES SHADOW OVER TABS) ---
  headerWrapper: {
    zIndex: 20,
    elevation: 6,
  },

  // --- 5 TABS NAVIGATION ---
  tabsWrapper: {
    backgroundColor: BENTO_COLORS.background,
    paddingVertical: 4,
    zIndex: 1,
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
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: BENTO_COLORS.pillRadius,
    backgroundColor: BENTO_COLORS.white,
    borderWidth: 1,
    borderColor: "rgba(19, 27, 46, 0.08)",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  tabButtonActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
    shadowColor: "#131b2e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_COLORS.subtleText,
  },
  tabTextActive: {
    color: "#ffffff",
  },

  // --- CONTENT CONTAINER ---
  tabContentContainer: {
    flex: 1,
    zIndex: 1,
  },
});
