import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  RefreshControl,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { validateJoinCode } from "@/features/hubs/hub-core-logic";
import { useMyHubsList, useJoinHub, useCreateHub } from "@/features/hubs/useHubs";
import type { HubListMembership } from "@/features/hubs/types";
import { getStudentProfile } from "@/services/student-service";
import { getTeacherProfile } from "@/services/teacher-service";
import { PROFILE_CACHE_CONFIG } from "@/screens/profile/constants";
import { colors } from "@/theme/colors";

import { BENTO_COLORS, fontFamily } from "./constants";
import { CourseHubsHeader } from "./components/course-hubs-header";
import { CourseTabs, HubTab } from "./components/course-tabs";
import { CourseCard } from "./components/course-card";
import { CourseHubsSkeleton } from "./components/course-hubs-skeleton";
import CreateHubModal from "./components/create-hub-modal";
import { HubsSettingsModal } from "./components/hubs-settings-modal";
import { JoinHubModal } from "./components/join-hub-modal";

export function Hubs() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    status?: string;
  }>();

  // Active Tab State ("ACTIVE" | "ARCHIVED")
  const [activeTab, setActiveTab] = useState<HubTab>(
    params.status?.toUpperCase() === "ARCHIVED" ? "ARCHIVED" : "ACTIVE",
  );
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [isJoinModalVisible, setIsJoinModalVisible] = useState(false);
  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const createSuccessToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (createSuccessToastTimerRef.current) {
        clearTimeout(createSuccessToastTimerRef.current);
      }
    };
  }, []);

  // Sync state with router params if changed externally
  useEffect(() => {
    if (
      params.status &&
      (params.status.toUpperCase() === "ACTIVE" ||
        params.status.toUpperCase() === "ARCHIVED")
    ) {
      setActiveTab(params.status.toUpperCase() as HubTab);
    }
  }, [params.status]);

  // Sync state back to router params
  const handleSelectTab = useCallback(
    (tab: HubTab) => {
      setActiveTab(tab);
      router.setParams({
        status: tab.toLowerCase(),
      });
    },
    [router],
  );

  const { user, role, isPending: isSessionPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = role === "ADMIN";

  const { data: studentProfile, isLoading: isLoadingStudent } = useQuery({
    queryKey: ["studentProfile", user?.id ?? "current"],
    queryFn: getStudentProfile,
    enabled: Boolean(user?.id) && role === "STUDENT",
    ...PROFILE_CACHE_CONFIG,
  });

  const { data: teacherProfile, isLoading: isLoadingTeacher } = useQuery({
    queryKey: ["teacherProfile", user?.id ?? "current"],
    queryFn: getTeacherProfile,
    enabled: Boolean(user?.id) && role === "TEACHER",
    ...PROFILE_CACHE_CONFIG,
  });

  const {
    data: myHubs,
    isLoading: isLoadingHubs,
    isRefetching,
    isError: isHubsError,
    error: hubsError,
    refetch,
  } = useMyHubsList(!isAdmin);

  const fallbackTeacherImage = useMemo(() => {
    if (!Array.isArray(myHubs) || !user?.id) return null;
    for (const item of myHubs) {
      const teacherMember = item.hub?.members?.find((m) => m.role === "TEACHER");
      const t = teacherMember?.user;
      if (t && t.id === user.id && t.image) {
        return t.image;
      }
    }
    return null;
  }, [myHubs, user?.id]);

  const currentUser = user
    ? {
        ...user,
        image:
          teacherProfile?.image ||
          teacherProfile?.user?.image ||
          (studentProfile as { image?: string | null } | null)?.image ||
          user.image ||
          fallbackTeacherImage ||
          null,
        studentProfile: studentProfile || null,
        teacherProfile: teacherProfile || null,
      }
    : null;

  const canCreateHub =
    !isAdmin &&
    (currentUser?.role === "TEACHER" ||
      currentUser?.studentProfile?.isCR === true);

  const isLoadingScreen =
    isSessionPending || isLoadingHubs || isLoadingStudent || isLoadingTeacher;

  const hubsErrorMessage = useMemo(() => {
    if (!isHubsError) return null;
    return extractApiErrorMessage(
      hubsError,
      "Unable to load your Course Hubs right now.",
      isOffline,
    );
  }, [isHubsError, hubsError, isOffline]);

  // Dynamic counts for active and archived hubs
  const { activeCount, archivedCount } = useMemo(() => {
    if (!Array.isArray(myHubs)) return { activeCount: 0, archivedCount: 0 };
    let active = 0;
    let archived = 0;
    for (const item of myHubs) {
      if (item.hub?.isArchived) {
        archived++;
      } else {
        active++;
      }
    }
    return { activeCount: active, archivedCount: archived };
  }, [myHubs]);

  // Filter hubs according to the active tab
  const displayedHubs = useMemo(() => {
    if (!Array.isArray(myHubs)) return [];

    return myHubs.filter((item) =>
      activeTab === "ACTIVE" ? !item.hub?.isArchived : item.hub?.isArchived,
    );
  }, [myHubs, activeTab]);

  const joinHubMutation = useJoinHub();
  const createHubMutation = useCreateHub();

  const openJoinModal = useCallback(() => {
    setJoinError(null);
    setIsJoinModalVisible(true);
  }, []);

  const closeJoinModal = useCallback(() => {
    setJoinError(null);
    setIsJoinModalVisible(false);
  }, []);

  const openCreateModal = useCallback(() => {
    setCreateError(null);
    setIsCreateModalVisible(true);
  }, []);

  const closeCreateModal = useCallback(() => {
    setCreateError(null);
    setIsCreateModalVisible(false);
  }, []);

  const handleJoinCourse = () => {
    if (joinHubMutation.isPending) return;
    if (isOffline) {
      setJoinError(
        "You appear to be offline. Check your connection and try again.",
      );
      return;
    }

    const validation = validateJoinCode(joinCode);
    if (!validation.valid) {
      setJoinError(validation.error || "Invalid course join code.");
      return;
    }

    setJoinError(null);
    joinHubMutation.mutate(validation.code, {
      onSuccess: () => {
        setIsJoinModalVisible(false);
        setJoinCode("");
        setJoinError(null);
      },
      onError: (err) => {
        setJoinError(
          extractApiErrorMessage(
            err,
            "Could not join course hub. Please verify the code.",
            isOffline,
          ),
        );
      },
    });
  };

  const handleCreateCourse = (payload: Parameters<typeof createHubMutation.mutate>[0]) => {
    if (createHubMutation.isPending) return;
    if (isOffline) {
      const offlineMsg =
        "You appear to be offline. Reconnect to create a course hub.";
      setCreateError(offlineMsg);
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: offlineMsg,
      });
      return;
    }

    setCreateError(null);
    createHubMutation.mutate(payload, {
      onSuccess: () => {
        setCreateError(null);
        setIsCreateModalVisible(false);
        if (createSuccessToastTimerRef.current) {
          clearTimeout(createSuccessToastTimerRef.current);
        }
        createSuccessToastTimerRef.current = setTimeout(() => {
          Toast.show({
            type: "success",
            text1: "Course Hub Created!",
            text2: `${payload.courseName} is ready for your class.`,
          });
        }, 220);
      },
      onError: (err) => {
        const msg = extractApiErrorMessage(
          err,
          "Could not create course hub. Please try again.",
          isOffline,
        );
        setCreateError(msg);
        Toast.show({
          type: "error",
          text1: "Could Not Create Hub",
          text2: msg,
        });
      },
    });
  };

  const renderHubItem = useCallback(
    ({ item, index }: { item: HubListMembership; index: number }) => (
      <CourseCard item={item} index={index} />
    ),
    [],
  );

  const hubKeyExtractor = useCallback(
    (item: HubListMembership) => item.id,
    [],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ExpoStatusBar style="dark" />

      <CourseHubsHeader
        onOpenSettings={() => setIsSettingsModalVisible(true)}
      />

      <CourseTabs
        activeTab={activeTab}
        activeCount={activeCount}
        archivedCount={archivedCount}
        onSelectTab={handleSelectTab}
      />

      {isOffline && (
        <View
          style={styles.offlineBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="wifi-off"
            size={14}
            color={colors.semantic.amber.darkText}
            importantForAccessibility="no"
          />
          <Text style={styles.offlineBannerText}>
            You are offline. Showing cached courses if available.
          </Text>
        </View>
      )}

      {isHubsError && Array.isArray(myHubs) && myHubs.length > 0 && hubsErrorMessage && (
        <View
          style={styles.refreshErrorBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.refreshErrorText} numberOfLines={2}>
            {hubsErrorMessage}
          </Text>
          <TouchableOpacity
            onPress={() => void refetch()}
            hitSlop={10}
            activeOpacity={0.7}
            style={styles.inlineRetryBtn}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading course hubs"
          >
            <Text style={styles.inlineRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {isLoadingScreen ? (
        <CourseHubsSkeleton />
      ) : isHubsError && (!myHubs || myHubs.length === 0) ? (
        <View style={styles.centerContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={36}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {isOffline ? "You are offline" : "Could Not Load Courses"}
          </Text>
          <Text style={styles.emptySubtitle}>{hubsErrorMessage}</Text>
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={() => void refetch()}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Try again loading courses"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={colors.white}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.primaryActionText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : !myHubs || myHubs.length === 0 ? (
        // Entirely empty (no courses enrolled)
        <View style={styles.centerContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name="school-outline"
              size={42}
              color={BENTO_COLORS.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>No active courses yet</Text>
          <Text style={styles.emptySubtitle}>
            Your enrolled courses and academic hubs will appear here.
          </Text>

          {!isAdmin && (
            <View style={styles.emptyActionsRow}>
              <TouchableOpacity
                style={styles.primaryActionButton}
                onPress={openJoinModal}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Join a course using join code"
              >
                <Feather
                  name="plus-circle"
                  size={16}
                  color={colors.white}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.primaryActionText}>Join with Code</Text>
              </TouchableOpacity>

              {canCreateHub && (
                <TouchableOpacity
                  style={styles.secondaryActionButton}
                  onPress={openCreateModal}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Create a new course hub"
                >
                  <Feather
                    name="edit-3"
                    size={16}
                    color={BENTO_COLORS.deepNavy}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.secondaryActionText}>Create Hub</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      ) : displayedHubs.length === 0 ? (
        // Empty tab state (e.g. 0 archived courses)
        <View style={styles.centerContainer}>
          <View style={styles.emptyIconCircle}>
            <Feather
              name={activeTab === "ACTIVE" ? "book-open" : "archive"}
              size={36}
              color={BENTO_COLORS.textSecondary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {activeTab === "ACTIVE"
              ? "No active courses yet"
              : "No Archived Classes"}
          </Text>
          <Text style={styles.emptySubtitle}>
            {activeTab === "ACTIVE"
              ? "Your enrolled courses will appear here."
              : "You don't have any past classes archived."}
          </Text>

          {activeTab === "ACTIVE" && !isAdmin && (
            <View style={styles.emptyActionsRow}>
              <TouchableOpacity
                style={styles.primaryActionButton}
                onPress={openJoinModal}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Join course hub with code"
              >
                <Feather
                  name="plus-circle"
                  size={16}
                  color={colors.white}
                  style={{ marginRight: 6 }}
                  importantForAccessibility="no"
                />
                <Text style={styles.primaryActionText}>Join with Code</Text>
              </TouchableOpacity>
              {canCreateHub && (
                <TouchableOpacity
                  style={styles.secondaryActionButton}
                  onPress={openCreateModal}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Create new course hub"
                >
                  <Feather
                    name="folder-plus"
                    size={16}
                    color={BENTO_COLORS.deepNavy}
                    style={{ marginRight: 6 }}
                    importantForAccessibility="no"
                  />
                  <Text style={styles.secondaryActionText}>Create Hub</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      ) : (
        <FlatList
          data={displayedHubs}
          keyExtractor={hubKeyExtractor}
          renderItem={renderHubItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 120 },
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              colors={[BENTO_COLORS.deepNavy]}
              progressBackgroundColor={colors.white}
              tintColor={BENTO_COLORS.deepNavy}
            />
          }
        />
      )}

      <JoinHubModal
        visible={isJoinModalVisible}
        joinCode={joinCode}
        joinError={joinError}
        isPending={joinHubMutation.isPending}
        onChangeJoinCode={(code) => {
          setJoinError(null);
          setJoinCode(code);
        }}
        onSubmit={handleJoinCourse}
        onClose={closeJoinModal}
      />

      <CreateHubModal
        isVisible={isCreateModalVisible}
        onClose={closeCreateModal}
        onSubmit={handleCreateCourse}
        isPending={createHubMutation.isPending}
        submitError={createError}
        currentUser={currentUser}
      />

      <HubsSettingsModal
        isVisible={isSettingsModalVisible}
        onClose={() => setIsSettingsModalVisible(false)}
        canCreateHub={canCreateHub}
        onJoinHub={() => {
          setIsSettingsModalVisible(false);
          openJoinModal();
        }}
        onCreateHub={() => {
          setIsSettingsModalVisible(false);
          openCreateModal();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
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
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.red.darkText,
  },
  inlineRetryBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
    backgroundColor: colors.semantic.red.accent,
  },
  inlineRetryText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.white,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 4,
  },

  // Empty & Placeholder States
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
    paddingBottom: 80,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    borderWidth: 1,
    borderColor: BENTO_COLORS.border,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 14,
    elevation: 2,
  },
  errorIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 14,
    color: BENTO_COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyActionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    marginTop: 6,
  },
  primaryActionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingHorizontal: 20,
    minHeight: 48,
    borderRadius: BENTO_COLORS.pillRadius,
    shadowColor: BENTO_COLORS.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  primaryActionText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.white,
  },
  secondaryActionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: BENTO_COLORS.pillRadius,
    borderWidth: 1,
    borderColor: BENTO_COLORS.border,
  },
  secondaryActionText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
  },
});
