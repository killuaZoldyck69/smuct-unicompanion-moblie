import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";

import HubHeader from "./components/hub-header";
import StreamTab from "./tabs/StreamTab";
import ClassworkTab from "./tabs/ClassworkTab";
import MaterialsTab from "./tabs/MaterialsTab";
import ReviewTab from "./tabs/ReviewTab";
import MembersTab from "./tabs/MembersTab";

import { EditHubModal } from "./components/edit-hub";
import HubOptionsModal from "./components/hub-options-modal";
import EditClassLinkModal from "./components/edit-class-link-modal";
import CourseHubSkeleton from "./components/course-hub-skeleton";

import { classifyHubDetailError } from "@/features/hubs/hub-core-logic";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { useHubDetailController, type HubTabId } from "./useHubDetailController";

export type { HubTabId };

const BENTO_COLORS = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  white: colors.white,
  subtleText: colors.slate500,
  pillRadius: 9999,
  border: colors.navyAlpha08,
};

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
  const {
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
    isUpdateHubPending,
    isToggleLivePending,
    isOptionsActionPending,
  } = useHubDetailController(hubId);

  if (isLoadingHub || isExiting) {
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
            {classified.kind !== "not_found" &&
            classified.kind !== "forbidden" ? (
              <TouchableOpacity
                style={styles.recoveryPrimaryBtn}
                onPress={() => void refetchHub()}
                activeOpacity={0.8}
              >
                <Feather
                  name="refresh-cw"
                  size={15}
                  color={colors.white}
                  style={styles.recoveryBtnIcon}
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
                style={styles.recoveryBtnIcon}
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
          onOptionsPress={() => setIsHubOptionsVisible(true)}
          onLiveClassPress={
            canEditClassLink
              ? () => setIsEditClassLinkModalVisible(true)
              : undefined
          }
          onEditClassLink={
            canEditClassLink
              ? () => setIsEditClassLinkModalVisible(true)
              : undefined
          }
          onBack={handleBack}
          theme={hubTheme}
        />
      </View>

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
            You are offline. Changes are disabled until you reconnect.
          </Text>
        </View>
      )}

      {isArchived && (
        <View
          style={styles.archivedBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="archive"
            size={14}
            color={colors.semantic.amber.darkText}
            importantForAccessibility="no"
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
                  pressed && Platform.OS === "ios" && styles.tabPressed,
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
                  style={styles.tabIcon}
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
            fromNotification={Boolean(
              searchParams.fromNotification === "true" ||
                searchParams.assessmentId,
            )}
            onClearInitialAssessment={handleClearInitialAssessment}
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
            initialSection={searchParams.section}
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

      <EditClassLinkModal
        isVisible={isEditClassLinkModalVisible}
        onClose={() => setIsEditClassLinkModalVisible(false)}
        currentMeetUrl={hubDetails?.meetUrl}
        courseName={hubDetails?.courseName ?? undefined}
        isClassLive={Boolean(hubDetails?.isClassLive)}
        isArchived={isArchived}
        onSave={handleUpdateClassLink}
        onToggleLive={handleToggleLive}
        isPending={isUpdateHubPending}
        isTogglePending={isToggleLivePending}
      />

      <EditHubModal
        isVisible={isEditHubModalVisible}
        onClose={() => {
          setEditHubError(null);
          setIsEditHubModalVisible(false);
        }}
        onSubmit={handleUpdateHub}
        isPending={isUpdateHubPending}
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
        isPending={isOptionsActionPending}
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
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  recoveryPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    paddingHorizontal: 18,
    minHeight: 48,
    borderRadius: 9999,
  },
  recoveryBtnIcon: {
    marginRight: 6,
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
    justifyContent: "center",
    backgroundColor: colors.slate100,
    paddingHorizontal: 18,
    minHeight: 48,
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
  tabPressed: {
    opacity: 0.8,
  },
  tabIcon: {
    marginRight: 6,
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
