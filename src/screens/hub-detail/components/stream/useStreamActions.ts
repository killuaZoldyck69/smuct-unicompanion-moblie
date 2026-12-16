import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import {
  extractAttachmentDriveFileIds,
  formatCourseFolderName,
} from "@/services/google-drive-service";
import {
  useAddAnnouncementComment,
  useAnnouncementsInfinite,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useDeleteAnnouncementComment,
  useUpdateAnnouncement,
  useUpdateAnnouncementComment,
} from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type {
  CourseHubDetails,
  CreateAnnouncementInput,
  HubAnnouncementItem,
} from "@/features/hubs/types";
import {
  classifyStreamError,
  dedupeAnnouncementsById,
  resolveStreamPermissions,
} from "./stream-logic";

interface UseStreamActionsParams {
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

const STREAM_PAGE_LIMIT = 20;

export function useStreamActions({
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
}: UseStreamActionsParams) {
  const courseTitle = formatCourseFolderName(hubDetails);
  const { isOffline } = useNetworkStatus();
  const { user: authUser } = useCurrentUser();
  const effectiveUserId = currentUserId || authUser?.id;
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

  const { deleteFiles } = useGoogleDrive({ enabled: canPost });

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useAnnouncementsInfinite(hubId, STREAM_PAGE_LIMIT);

  const { mutateAsync: createAnnouncementAsync, isPending: isCreating } =
    useCreateAnnouncement(hubId);
  const { mutateAsync: updateAnnouncementAsync, isPending: isUpdating } =
    useUpdateAnnouncement(hubId);
  const { mutateAsync: deleteAnnouncementAsync, isPending: isDeleting } =
    useDeleteAnnouncement(hubId);
  const { mutateAsync: addCommentAsync, isPending: isAddingComment } =
    useAddAnnouncementComment(hubId);
  const { mutateAsync: updateCommentAsync, isPending: isUpdatingComment } =
    useUpdateAnnouncementComment(hubId);
  const { mutateAsync: deleteCommentAsync, isPending: isDeletingComment } =
    useDeleteAnnouncementComment(hubId);

  const [isComposerVisible, setIsComposerVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<HubAnnouncementItem | null>(
    null,
  );
  const [deletingItem, setDeletingItem] = useState<HubAnnouncementItem | null>(
    null,
  );
  const [isDeletingDriveFiles, setIsDeletingDriveFiles] = useState(false);
  const mutationInFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const schedulePostModalToast = useCallback(
    (params: Parameters<typeof Toast.show>[0]) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = setTimeout(() => {
        toastTimerRef.current = null;
        Toast.show(params);
      }, 150);
    },
    [],
  );

  const announcementList = useMemo(
    () => dedupeAnnouncementsById(data?.pages.flatMap((page) => page.data) ?? []),
    [data],
  );

  const handleLoadMore = useCallback(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      !isOffline
    ) {
      void fetchNextPage();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isOffline,
    fetchNextPage,
  ]);

  const handleRetryNextPage = useCallback(() => {
    if (!isFetchingNextPage && !isOffline) {
      void fetchNextPage();
    }
  }, [isFetchingNextPage, isOffline, fetchNextPage]);

  const canCleanupAnnouncementDriveFiles = useCallback(
    (item: HubAnnouncementItem) => {
      const ownerId = item.creatorId || item.creator?.id;
      return Boolean(ownerId && effectiveUserId && ownerId === effectiveUserId);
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

  const handleCreateAnnouncement = useCallback(
    async (payload: CreateAnnouncementInput) => {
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
        await createAnnouncementAsync(payload);
        setIsComposerVisible(false);
        schedulePostModalToast({ type: "success", text1: "Announcement Posted" });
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
    },
    [
      canPost,
      createAnnouncementAsync,
      isOffline,
      permissions.isReadOnly,
      schedulePostModalToast,
      showOfflineError,
      showReadOnlyError,
    ],
  );

  const handleUpdateAnnouncement = useCallback(
    async (payload: Partial<CreateAnnouncementInput>) => {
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
        await updateAnnouncementAsync({
          announcementId: previousItem.id,
          data: payload,
        });

        const previousIds = canCleanupAnnouncementDriveFiles(previousItem)
          ? extractAttachmentDriveFileIds(previousItem.attachments)
          : [];
        const nextIdSet = new Set(
          extractAttachmentDriveFileIds(payload.attachments),
        );
        const removedDriveIds = previousIds.filter(
          (id) => !nextIdSet.has(id),
        );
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
          schedulePostModalToast({
            type: "info",
            text1: "Announcement Updated",
            text2:
              "Changes saved, but removed Google Drive file(s) could not be deleted.",
          });
        } else {
          schedulePostModalToast({
            type: "success",
            text1: "Announcement Updated",
          });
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
    },
    [
      canCleanupAnnouncementDriveFiles,
      deleteFiles,
      editingItem,
      isOffline,
      permissions.isReadOnly,
      schedulePostModalToast,
      showOfflineError,
      showReadOnlyError,
      updateAnnouncementAsync,
    ],
  );

  const handleConfirmDelete = useCallback(async () => {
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
      await deleteAnnouncementAsync(targetItem.id);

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
        schedulePostModalToast({
          type: "success",
          text1: "Announcement Deleted",
        });
      } else if (driveCleanupFailed) {
        schedulePostModalToast({
          type: "info",
          text1: "Announcement Deleted",
          text2:
            "Announcement removed, but some Google Drive file(s) could not be deleted.",
        });
      } else {
        schedulePostModalToast({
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
  }, [
    canCleanupAnnouncementDriveFiles,
    deleteAnnouncementAsync,
    deleteFiles,
    deletingItem,
    isOffline,
    permissions.isReadOnly,
    schedulePostModalToast,
    showOfflineError,
    showReadOnlyError,
  ]);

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
        await addCommentAsync({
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
      addCommentAsync,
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
        await updateCommentAsync({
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
      updateCommentAsync,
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
        await deleteCommentAsync({
          announcementId,
          commentId,
        });
        schedulePostModalToast({ type: "success", text1: "Comment deleted" });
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
      deleteCommentAsync,
      isOffline,
      permissions.isReadOnly,
      schedulePostModalToast,
      showReadOnlyError,
      showOfflineError,
    ],
  );

  const openCreateComposer = useCallback(() => {
    setEditingItem(null);
    setIsComposerVisible(true);
  }, []);

  const openEditComposer = useCallback((item: HubAnnouncementItem) => {
    setEditingItem(item);
    setIsComposerVisible(true);
  }, []);

  const closeComposer = useCallback(() => {
    setIsComposerVisible(false);
    setEditingItem(null);
  }, []);

  const openDeleteConfirm = useCallback((item: HubAnnouncementItem) => {
    setDeletingItem(item);
  }, []);

  const closeDeleteConfirm = useCallback(() => {
    setDeletingItem(null);
  }, []);

  const isCommentBusy =
    isAddingComment || isUpdatingComment || isDeletingComment;

  const isComposerPending = isCreating || isUpdating;

  const isDeletePending = isDeleting || isDeletingDriveFiles;

  const willDeleteFromDrive = Boolean(
    deletingItem &&
      canCleanupAnnouncementDriveFiles(deletingItem) &&
      extractAttachmentDriveFileIds(deletingItem.attachments).length > 0,
  );

  const streamErrorInfo = isError ? classifyStreamError(error, isOffline) : null;

  return {
    courseTitle,
    isOffline,
    effectiveArchived,
    permissions,
    canPost,
    announcementList,
    isLoading,
    isRefetching,
    isFetchingNextPage,
    isFetchNextPageError,
    streamErrorInfo,
    refetch,
    handleLoadMore,
    handleRetryNextPage,
    isComposerVisible,
    editingItem,
    deletingItem,
    isCommentBusy,
    isComposerPending,
    isDeletePending,
    willDeleteFromDrive,
    openCreateComposer,
    openEditComposer,
    closeComposer,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleCreateAnnouncement,
    handleUpdateAnnouncement,
    handleConfirmDelete,
    handleAddComment,
    handleEditComment,
    handleDeleteComment,
  };
}
