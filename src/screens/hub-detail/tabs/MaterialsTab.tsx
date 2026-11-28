import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  extractAttachmentDriveFileIds,
  extractGoogleDriveFileIds,
  formatCourseFolderName,
} from "@/services/google-drive-service";
import Toast from "react-native-toast-message";
import CourseHubSkeleton from "../components/course-hub-skeleton";
import { colors } from "@/theme/colors";

import { useResources, useCreateResource, useDeleteResource } from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import {
  MaterialSectionTab,
  MaterialItem,
  CreateMaterialPayload,
  MaterialsHeaderAction,
  MaterialsFilterTabs,
  MaterialCard,
  MaterialsEmptyState,
  UploadMaterialModal,
  DeleteMaterialModal,
  classifyMaterialsError,
  resolveMaterialPermissions,
} from "../components/materials";

interface MaterialsTabProps {
  hubId: string;
  canManage: boolean;
  currentUserId?: string;
  readOnly?: boolean;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  hubDetails?: any;
}

function getMaterialDriveFileIds(item: MaterialItem): string[] {
  const fromAttachments = extractAttachmentDriveFileIds(item.attachments);
  if (fromAttachments.length > 0) {
    return fromAttachments;
  }
  const linkUrls = new Set(
    (item.links ?? []).map((l) => l.url?.trim()).filter(Boolean),
  );
  const candidate = item.driveUrl?.trim();
  if (!candidate || linkUrls.has(candidate)) {
    return [];
  }
  return extractGoogleDriveFileIds([candidate]);
}

export default function MaterialsTab({
  hubId,
  canManage,
  currentUserId,
  readOnly = false,
  myRole,
  isTeacher,
  isCR,
  isArchived = false,
  isAdmin = false,
  hubDetails,
}: MaterialsTabProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const { user: authUser } = useCurrentUser();
  const effectiveUserId = currentUserId || authUser?.id;
  const { deleteFiles } = useGoogleDrive();
  const courseTitle = useMemo(() => formatCourseFolderName(hubDetails), [hubDetails]);

  const effectiveArchived = Boolean(isArchived || hubDetails?.isArchived);
  const permissions = useMemo(
    () =>
      resolveMaterialPermissions({
        myRole,
        isTeacher,
        isCR,
        isAdmin: isAdmin || (readOnly && !effectiveArchived),
        isArchived: effectiveArchived,
      }),
    [myRole, isTeacher, isCR, isAdmin, readOnly, effectiveArchived],
  );
  const effectiveReadOnly = Boolean(readOnly || permissions.isReadOnly);
  const effectiveCanManage =
    !effectiveReadOnly && (canManage || permissions.canUploadOfficial);

  const {
    data: resources,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useResources(hubId);
  const createMutation = useCreateResource(hubId);
  const deleteMutation = useDeleteResource(hubId);

  // Filter state: strictly "Course Material" (OFFICIAL) vs "Student Resources" (STUDENT_NOTES)
  const [activeSection, setActiveSection] = useState<MaterialSectionTab>("OFFICIAL");
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<MaterialItem | null>(null);
  const [isDeletingDriveFiles, setIsDeletingDriveFiles] = useState(false);
  const mutationInFlightRef = useRef(false);

  const resourceList: MaterialItem[] = useMemo(() => {
    return Array.isArray(resources) ? (resources as MaterialItem[]) : [];
  }, [resources]);

  // Filtered resources for the active tab
  const displayedResources = useMemo(() => {
    if (activeSection === "OFFICIAL") {
      return resourceList.filter((r) => !r.isStudentNote);
    }
    return resourceList.filter((r) => r.isStudentNote);
  }, [resourceList, activeSection]);

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleUploadSubmit = useCallback(
    async (payload: CreateMaterialPayload) => {
      if (mutationInFlightRef.current) return;
      if (effectiveReadOnly) {
        Toast.show({
          type: "error",
          text1: "Read-Only Course Hub",
          text2: effectiveArchived
            ? "Archived Course Hubs cannot receive new materials."
            : "Administrators have read-only access.",
        });
        throw new Error("Course Hub is read-only");
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You are offline",
          text2: "Check your internet connection and try again.",
        });
        throw new Error("Offline");
      }

      mutationInFlightRef.current = true;
      try {
        await createMutation.mutateAsync(payload as any);
        setIsUploadModalVisible(false);
        const isStudentResource = payload.isStudentNote;
        Toast.show({
          type: "success",
          text1: isStudentResource
            ? "Student Resource Shared"
            : "Course Material Published",
          text2: `"${payload.title}" is now available in this hub.`,
          visibilityTime: 3500,
        });
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Publish Failed",
          text2: extractApiErrorMessage(
            err,
            "Unable to publish material. Please check your network and try again.",
          ),
          visibilityTime: 4000,
        });
        throw err;
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [createMutation, effectiveArchived, effectiveReadOnly, isOffline],
  );

  const handleDeletePress = useCallback(
    (resourceId: string, itemTitle: string, item?: MaterialItem) => {
      if (effectiveReadOnly) return;
      setMaterialToDelete(
        item || ({ id: resourceId, title: itemTitle } as MaterialItem),
      );
    },
    [effectiveReadOnly],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!materialToDelete || mutationInFlightRef.current) return;
    if (effectiveReadOnly) {
      Toast.show({
        type: "error",
        text1: "Read-Only Course Hub",
        text2: "Archived or audited Course Hubs cannot delete materials.",
      });
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Check your internet connection and try again.",
      });
      return;
    }

    const target = materialToDelete;
    const targetTitle = target.title;
    const ownerId = target.uploaderId || target.uploader?.id;
    const canCleanupDrive =
      !ownerId || !effectiveUserId || ownerId === effectiveUserId;
    mutationInFlightRef.current = true;
    try {
      await deleteMutation.mutateAsync(target.id);
      const driveIds = canCleanupDrive ? getMaterialDriveFileIds(target) : [];
      let driveCleanupFailed = false;
      if (driveIds.length > 0) {
        setIsDeletingDriveFiles(true);
        try {
          await deleteFiles(driveIds);
        } catch {
          driveCleanupFailed = true;
        } finally {
          setIsDeletingDriveFiles(false);
        }
      }
      setMaterialToDelete(null);
      if (driveIds.length === 0) {
        Toast.show({
          type: "success",
          text1: "Material Deleted",
          text2: `"${targetTitle}" was permanently removed from this hub.`,
          visibilityTime: 3500,
        });
      } else if (driveCleanupFailed) {
        Toast.show({
          type: "info",
          text1: "Material Deleted",
          text2: `"${targetTitle}" was removed from this hub, but its Google Drive file(s) could not be deleted.`,
          visibilityTime: 4000,
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Material Deleted",
          text2: `"${targetTitle}" and its Google Drive file(s) were permanently removed.`,
          visibilityTime: 3500,
        });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: extractApiErrorMessage(
          err,
          "Could not remove this material. Please try again.",
        ),
        visibilityTime: 4000,
      });
    } finally {
      mutationInFlightRef.current = false;
    }
  }, [
    deleteFiles,
    deleteMutation,
    effectiveReadOnly,
    effectiveUserId,
    isOffline,
    materialToDelete,
  ]);

  const renderItem = useCallback(
    ({ item, index }: { item: MaterialItem; index: number }) => (
      <MaterialCard
        item={item}
        canManage={effectiveCanManage}
        currentUserId={currentUserId}
        isReadOnly={effectiveReadOnly}
        isTeacher={permissions.effectiveIsTeacher}
        isCR={permissions.effectiveIsCR}
        onDelete={handleDeletePress}
        isFirst={index === 0}
        isLast={index === displayedResources.length - 1}
      />
    ),
    [
      effectiveCanManage,
      currentUserId,
      effectiveReadOnly,
      permissions.effectiveIsTeacher,
      permissions.effectiveIsCR,
      handleDeletePress,
      displayedResources.length,
    ],
  );

  const errorInfo = isError ? classifyMaterialsError(error, isOffline) : null;

  return (
    <View style={styles.container}>
      {/* 1. Dual Filter Tabs: "Course Material" and "Student Resources" */}
      <MaterialsFilterTabs
        activeTab={activeSection}
        onTabChange={setActiveSection}
      />

      {/* 2. Materials List with Section Header */}
      {isLoading ? (
        <CourseHubSkeleton variant="materials" />
      ) : errorInfo && resourceList.length === 0 ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={28}
              color="#dc2626"
            />
          </View>
          <Text style={styles.errorTitle}>{errorInfo.title}</Text>
          <Text style={styles.errorSubtitle}>{errorInfo.message}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={handleRefresh}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading materials"
          >
            <Feather
              name="refresh-cw"
              size={14}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedResources}
          keyExtractor={(item) => item.id}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <MaterialsHeaderAction
              canManage={effectiveCanManage}
              activeTab={activeSection}
              onUploadPress={() => setIsUploadModalVisible(true)}
              readOnly={effectiveReadOnly}
            />
          }
          ListEmptyComponent={
            <MaterialsEmptyState
              activeTab={activeSection}
              canManage={effectiveCanManage}
              onUploadPress={() => setIsUploadModalVisible(true)}
              readOnly={effectiveReadOnly}
              onSwitchToStudentNotes={() => {
                setActiveSection("STUDENT_NOTES");
                setIsUploadModalVisible(true);
              }}
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
        />
      )}

      {/* 4. Upload Material Modal */}
      <UploadMaterialModal
        isVisible={isUploadModalVisible && !effectiveReadOnly}
        onClose={() => setIsUploadModalVisible(false)}
        onSubmit={handleUploadSubmit}
        isPending={createMutation.isPending}
        canManage={effectiveCanManage}
        initialTab={activeSection}
        courseTitle={courseTitle}
      />

      {/* 5. Delete Material Modal */}
      <DeleteMaterialModal
        isVisible={Boolean(materialToDelete) && !effectiveReadOnly}
        item={materialToDelete}
        isDeleting={deleteMutation.isPending || isDeletingDriveFiles}
        willDeleteFromDrive={Boolean(
          materialToDelete &&
            (!(materialToDelete.uploaderId || materialToDelete.uploader?.id) ||
              !effectiveUserId ||
              (materialToDelete.uploaderId || materialToDelete.uploader?.id) ===
                effectiveUserId) &&
            getMaterialDriveFileIds(materialToDelete).length > 0,
        )}
        onClose={() => setMaterialToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 10,
    backgroundColor: colors.homeBackground,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  errorIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  errorTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
  },
});
