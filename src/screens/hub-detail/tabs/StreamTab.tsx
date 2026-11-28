import React, { useState, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  extractAttachmentDriveFileIds,
  formatCourseFolderName,
} from "@/services/google-drive-service";
import Toast from "react-native-toast-message";
import { colors } from "@/theme/colors";

import AnnouncementCard from "../components/announcement-card";
import CreateAnnouncementModal from "../components/create-announcement-modal";
import DeleteAnnouncementModal from "../components/delete-announcement-modal";
import CourseHubSkeleton from "../components/course-hub-skeleton";
import {
  classifyStreamError,
  resolveStreamPermissions,
} from "../components/stream/stream-logic";
import {
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  useAddAnnouncementComment,
  useUpdateAnnouncementComment,
  useDeleteAnnouncementComment,
} from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import type {
  CourseHubDetails,
  CreateAnnouncementInput,
  HubAnnouncementItem,
} from "@/features/hubs/types";

interface StreamTabProps {
  hubId: string;
  canManage: boolean;
  canPostAnnouncement?: boolean;
  currentUserId?: string;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  hubDetails?: CourseHubDetails | null;
}

export default function StreamTab({
  hubId,
  canManage,
  canPostAnnouncement,
  currentUserId,
  myRole,
  isTeacher,
  isCR,
  isArchived = false,
  isAdmin = false,
  hubDetails,
}: StreamTabProps) {
  const insets = useSafeAreaInsets();
  const courseTitle = formatCourseFolderName(hubDetails);
  const { isOffline } = useNetworkStatus();
  const { user: authUser } = useCurrentUser();
  const effectiveUserId = currentUserId || authUser?.id;
  const { deleteFiles } = useGoogleDrive();
  const effectiveArchived = Boolean(isArchived || hubDetails?.isArchived);
  const permissions = resolveStreamPermissions({
    myRole,
    isTeacher,
    isCR,
    isAdmin,
    isArchived: effectiveArchived,
  });

  const canPost =
    !permissions.isReadOnly &&
    (canPostAnnouncement !== undefined
      ? canPostAnnouncement && canManage
      : permissions.canPostAnnouncement);

  const {
    data: announcements,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useAnnouncements(hubId);
  const createMutation = useCreateAnnouncement(hubId);
  const updateMutation = useUpdateAnnouncement(hubId);
  const deleteMutation = useDeleteAnnouncement(hubId);
  const commentMutation = useAddAnnouncementComment(hubId);
  const updateCommentMutation = useUpdateAnnouncementComment(hubId);
  const deleteCommentMutation = useDeleteAnnouncementComment(hubId);

  const [isComposerVisible, setIsComposerVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<HubAnnouncementItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<HubAnnouncementItem | null>(null);
  const [isDeletingDriveFiles, setIsDeletingDriveFiles] = useState(false);
  const mutationInFlightRef = useRef(false);

  const canCleanupAnnouncementDriveFiles = useCallback(
    (item: HubAnnouncementItem) => {
      const ownerId = item.creatorId || item.creator?.id;
      return !ownerId || !effectiveUserId || ownerId === effectiveUserId;
    },
    [effectiveUserId],
  );

  const showReadOnlyError = useCallback(() => {
    Toast.show({
      type: "error",
      text1: "Read-Only Course Hub",
      text2: effectiveArchived
        ? "Archived Course Hubs cannot be modified."
        : "Administrators have read-only access.",
    });
  }, [effectiveArchived]);

  const showOfflineError = useCallback(() => {
    Toast.show({
      type: "error",
      text1: "You are offline",
      text2: "Check your internet connection and try again.",
    });
  }, []);

  const handleCreateAnnouncement = async (payload: CreateAnnouncementInput) => {
    if (mutationInFlightRef.current) return;
    if (permissions.isReadOnly) {
      showReadOnlyError();
      throw new Error("Course Hub is read-only");
    }
    if (!canPost) {
      Toast.show({
        type: "error",
        text1: "Permission Denied",
        text2: "Only Teachers and student CRs can post announcements.",
      });
      throw new Error("Permission Denied");
    }
    if (isOffline) {
      showOfflineError();
      throw new Error("Offline");
    }

    mutationInFlightRef.current = true;
    try {
      await createMutation.mutateAsync(payload);
      setIsComposerVisible(false);
      Toast.show({ type: "success", text1: "Announcement Posted" });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Failed to post announcement",
        text2: extractApiErrorMessage(err, "Could not publish announcement."),
      });
      throw err;
    } finally {
      mutationInFlightRef.current = false;
    }
  };

  const handleUpdateAnnouncement = async (
    payload: Partial<CreateAnnouncementInput>,
  ) => {
    if (!editingItem || mutationInFlightRef.current) return;
    if (permissions.isReadOnly) {
      showReadOnlyError();
      throw new Error("Course Hub is read-only");
    }
    if (isOffline) {
      showOfflineError();
      throw new Error("Offline");
    }

    const previousItem = editingItem;
    mutationInFlightRef.current = true;
    try {
      await updateMutation.mutateAsync({
        announcementId: previousItem.id,
        data: payload,
      });

      const previousIds = canCleanupAnnouncementDriveFiles(previousItem)
        ? extractAttachmentDriveFileIds(previousItem.attachments)
        : [];
      const nextIdSet = new Set(
        extractAttachmentDriveFileIds(payload.attachments),
      );
      const removedDriveIds = previousIds.filter((id) => !nextIdSet.has(id));
      let driveCleanupFailed = false;
      if (removedDriveIds.length > 0) {
        try {
          await deleteFiles(removedDriveIds);
        } catch {
          driveCleanupFailed = true;
        }
      }

      setEditingItem(null);
      setIsComposerVisible(false);
      if (driveCleanupFailed) {
        Toast.show({
          type: "info",
          text1: "Announcement Updated",
          text2:
            "Changes saved, but removed Google Drive file(s) could not be deleted.",
        });
      } else {
        Toast.show({ type: "success", text1: "Announcement Updated" });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: extractApiErrorMessage(err, "Could not update announcement."),
      });
      throw err;
    } finally {
      mutationInFlightRef.current = false;
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem || mutationInFlightRef.current) return;
    if (permissions.isReadOnly) {
      showReadOnlyError();
      return;
    }
    if (isOffline) {
      showOfflineError();
      return;
    }

    const targetItem = deletingItem;
    mutationInFlightRef.current = true;
    try {
      await deleteMutation.mutateAsync(targetItem.id);

      const driveIds = canCleanupAnnouncementDriveFiles(targetItem)
        ? extractAttachmentDriveFileIds(targetItem.attachments)
        : [];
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

      setDeletingItem(null);
      if (driveIds.length === 0) {
        Toast.show({ type: "success", text1: "Announcement Deleted" });
      } else if (driveCleanupFailed) {
        Toast.show({
          type: "info",
          text1: "Announcement Deleted",
          text2:
            "Announcement removed, but some Google Drive file(s) could not be deleted.",
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Announcement Deleted",
          text2: "Attached file(s) were also removed from Google Drive.",
        });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: extractApiErrorMessage(err, "Could not delete announcement."),
      });
    } finally {
      mutationInFlightRef.current = false;
    }
  };

  const handleAddComment = useCallback(
    async (
      announcementId: string,
      content: string,
      parentId?: string | null,
    ): Promise<boolean> => {
      if (mutationInFlightRef.current) return false;
      if (permissions.isReadOnly) {
        showReadOnlyError();
        return false;
      }
      if (isOffline) {
        showOfflineError();
        return false;
      }

      mutationInFlightRef.current = true;
      try {
        await commentMutation.mutateAsync({
          announcementId,
          content,
          parentId,
        });
        Toast.show({
          type: "success",
          text1: parentId ? "Reply posted" : "Comment added",
        });
        return true;
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: parentId ? "Failed to post reply" : "Failed to add comment",
          text2: extractApiErrorMessage(err, "Could not post your comment."),
        });
        return false;
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [
      commentMutation,
      isOffline,
      permissions.isReadOnly,
      showReadOnlyError,
      showOfflineError,
    ],
  );

  const handleEditComment = useCallback(
    async (
      announcementId: string,
      commentId: string,
      content: string,
    ): Promise<boolean> => {
      if (mutationInFlightRef.current) return false;
      if (permissions.isReadOnly) {
        showReadOnlyError();
        return false;
      }
      if (isOffline) {
        showOfflineError();
        return false;
      }

      mutationInFlightRef.current = true;
      try {
        await updateCommentMutation.mutateAsync({
          announcementId,
          commentId,
          content,
        });
        Toast.show({ type: "success", text1: "Comment updated" });
        return true;
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Failed to update comment",
          text2: extractApiErrorMessage(err, "Could not update comment."),
        });
        return false;
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [
      updateCommentMutation,
      isOffline,
      permissions.isReadOnly,
      showReadOnlyError,
      showOfflineError,
    ],
  );

  const handleDeleteComment = useCallback(
    async (announcementId: string, commentId: string): Promise<boolean> => {
      if (mutationInFlightRef.current) return false;
      if (permissions.isReadOnly) {
        showReadOnlyError();
        return false;
      }
      if (isOffline) {
        showOfflineError();
        return false;
      }

      mutationInFlightRef.current = true;
      try {
        await deleteCommentMutation.mutateAsync({
          announcementId,
          commentId,
        });
        Toast.show({ type: "success", text1: "Comment deleted" });
        return true;
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Failed to delete comment",
          text2: extractApiErrorMessage(err, "Could not delete comment."),
        });
        return false;
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [
      deleteCommentMutation,
      isOffline,
      permissions.isReadOnly,
      showReadOnlyError,
      showOfflineError,
    ],
  );

  const announcementList = Array.isArray(announcements) ? announcements : [];
  const isCommentBusy =
    commentMutation.isPending ||
    updateCommentMutation.isPending ||
    deleteCommentMutation.isPending;

  const renderAnnouncementItem = useCallback(
    ({ item }: { item: HubAnnouncementItem }) => (
      <AnnouncementCard
        item={item}
        currentUserId={currentUserId}
        myRole={myRole}
        isTeacher={permissions.effectiveIsTeacher}
        isCR={permissions.effectiveIsCR}
        isArchived={effectiveArchived}
        isAdmin={isAdmin}
        onAddComment={handleAddComment}
        onEditComment={handleEditComment}
        onDeleteComment={handleDeleteComment}
        isAddingComment={isCommentBusy}
        onEditPress={(ann) => {
          setEditingItem(ann);
          setIsComposerVisible(true);
        }}
        onDeletePress={(ann) => setDeletingItem(ann)}
      />
    ),
    [
      currentUserId,
      myRole,
      permissions.effectiveIsTeacher,
      permissions.effectiveIsCR,
      effectiveArchived,
      isAdmin,
      handleAddComment,
      handleEditComment,
      handleDeleteComment,
      isCommentBusy,
    ],
  );

  const streamErrorInfo = isError ? classifyStreamError(error, isOffline) : null;

  return (
    <View style={styles.container}>
      {/* Stream Feed */}
      {isLoading ? (
        <CourseHubSkeleton variant="stream" />
      ) : streamErrorInfo && announcementList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconBox, styles.errorIconBox]}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={30}
              color="#dc2626"
            />
          </View>
          <Text style={styles.emptyTitle}>{streamErrorInfo.title}</Text>
          <Text style={styles.emptySubtitle}>{streamErrorInfo.message}</Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => refetch()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading announcements"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color="#ffffff"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : announcementList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Feather name="bell" size={32} color="#94a3b8" />
          </View>
          <Text style={styles.emptyTitle}>No Announcements Yet</Text>
          <Text style={styles.emptySubtitle}>
            {canPost
              ? "Keep students informed by posting lecture updates, notices, and routine changes."
              : "Faculty and CRs will broadcast urgent updates, schedule notices, and exam routines here."}
          </Text>
          {canPost && (
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={() => {
                setEditingItem(null);
                setIsComposerVisible(true);
              }}
            >
              <Feather
                name="plus"
                size={16}
                color="#ffffff"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.emptyActionText}>Create Announcement</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={announcementList}
          keyExtractor={(item) => item.id}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          ListHeaderComponent={
            canPost ? (
              <View style={styles.headerActionRow}>
                <TouchableOpacity
                  style={styles.newAnnouncementBtn}
                  onPress={() => {
                    setEditingItem(null);
                    setIsComposerVisible(true);
                  }}
                  activeOpacity={0.85}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="New Announcement"
                >
                  <Feather
                    name="plus"
                    size={15}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.newAnnouncementBtnText}>
                    New Announcement
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
          renderItem={renderAnnouncementItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
        />
      )}

      {/* Composer Modal */}
      <CreateAnnouncementModal
        isVisible={isComposerVisible}
        onClose={() => {
          setIsComposerVisible(false);
          setEditingItem(null);
        }}
        onSubmit={
          editingItem ? handleUpdateAnnouncement : handleCreateAnnouncement
        }
        isPending={createMutation.isPending || updateMutation.isPending}
        initialData={editingItem}
        courseTitle={courseTitle}
      />

      {/* Delete Confirmation Modal */}
      <DeleteAnnouncementModal
        isVisible={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        announcementContent={deletingItem?.content}
        isPending={deleteMutation.isPending || isDeletingDriveFiles}
        willDeleteFromDrive={Boolean(
          deletingItem &&
            canCleanupAnnouncementDriveFiles(deletingItem) &&
            extractAttachmentDriveFileIds(deletingItem.attachments).length > 0,
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 8,
  },
  headerActionRow: {
    marginBottom: 12,
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  newAnnouncementBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  newAnnouncementBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: -0.1,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  errorIconBox: {
    backgroundColor: "#fee2e2",
  },
  emptyTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  emptyActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  emptyActionText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: "#ffffff",
  },
});
