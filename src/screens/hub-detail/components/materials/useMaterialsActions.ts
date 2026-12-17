import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import {
  extractAttachmentDriveFileIds,
  extractGoogleDriveFileIds,
  formatCourseFolderName,
} from "@/services/google-drive-service";
import {
  useCreateResource,
  useDeleteResource,
  useResources,
} from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { CourseHubDetails } from "@/features/hubs/types";
import {
  classifyMaterialsError,
  resolveMaterialPermissions,
} from "./materials-logic";
import type {
  CreateMaterialPayload,
  MaterialItem,
  MaterialSectionTab,
} from "./types";

export function getMaterialDriveFileIds(item: MaterialItem): string[] {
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

interface UseMaterialsActionsParams {
  hubId: string;
  canManage: boolean;
  currentUserId?: string;
  readOnly?: boolean;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  hubDetails?: CourseHubDetails | null;
  initialSection?: string;
}

function resolveInitialMaterialSection(
  initialSection?: string,
): MaterialSectionTab | null {
  const normalized = initialSection?.trim().toLowerCase();
  if (normalized === "student" || normalized === "student_notes") {
    return "STUDENT_NOTES";
  }
  if (normalized === "official") return "OFFICIAL";
  return null;
}

export function useMaterialsActions({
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
  initialSection,
}: UseMaterialsActionsParams) {
  const { isOffline } = useNetworkStatus();
  const { user: authUser } = useCurrentUser();
  const effectiveUserId = currentUserId || authUser?.id;
  const courseTitle = useMemo(
    () => formatCourseFolderName(hubDetails),
    [hubDetails],
  );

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
  const { deleteFiles } = useGoogleDrive({ enabled: !effectiveReadOnly });

  const {
    data: resources,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useResources(hubId);
  const { mutateAsync: createResourceAsync, isPending: isCreating } =
    useCreateResource(hubId);
  const { mutateAsync: deleteResourceAsync, isPending: isDeleting } =
    useDeleteResource(hubId);

  const [activeSection, setActiveSection] = useState<MaterialSectionTab>(
    () => resolveInitialMaterialSection(initialSection) ?? "OFFICIAL",
  );

  useEffect(() => {
    const resolved = resolveInitialMaterialSection(initialSection);
    if (resolved) {
      setActiveSection(resolved);
    }
  }, [initialSection]);
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);
  const [materialToDelete, setMaterialToDelete] =
    useState<MaterialItem | null>(null);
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

  const canCleanupMaterialDriveFiles = useCallback(
    (item: MaterialItem) => {
      const ownerId = item.uploaderId || item.uploader?.id;
      return Boolean(ownerId && effectiveUserId && ownerId === effectiveUserId);
    },
    [effectiveUserId],
  );

  const resourceList: MaterialItem[] = useMemo(
    () => (Array.isArray(resources) ? (resources as MaterialItem[]) : []),
    [resources],
  );

  const displayedResources = useMemo(() => {
    if (activeSection === "OFFICIAL") {
      return resourceList.filter((r) => !r.isStudentNote);
    }
    return resourceList.filter((r) => r.isStudentNote);
  }, [resourceList, activeSection]);

  const handleRefresh = useCallback(() => {
    void refetch();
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
        await createResourceAsync(payload);
        setIsUploadModalVisible(false);
        const isStudentResource = payload.isStudentNote;
        schedulePostModalToast({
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
    [
      createResourceAsync,
      effectiveArchived,
      effectiveReadOnly,
      isOffline,
      schedulePostModalToast,
    ],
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
    const canCleanupDrive = canCleanupMaterialDriveFiles(target);
    mutationInFlightRef.current = true;
    try {
      await deleteResourceAsync(target.id);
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
        schedulePostModalToast({
          type: "success",
          text1: "Material Deleted",
          text2: `"${targetTitle}" was permanently removed from this hub.`,
          visibilityTime: 3500,
        });
      } else if (driveCleanupFailed) {
        schedulePostModalToast({
          type: "info",
          text1: "Material Deleted",
          text2: `"${targetTitle}" was removed from this hub, but its Google Drive file(s) could not be deleted.`,
          visibilityTime: 4000,
        });
      } else {
        schedulePostModalToast({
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
    canCleanupMaterialDriveFiles,
    deleteFiles,
    deleteResourceAsync,
    effectiveReadOnly,
    isOffline,
    materialToDelete,
    schedulePostModalToast,
  ]);

  const openUploadModal = useCallback(() => {
    setIsUploadModalVisible(true);
  }, []);

  const closeUploadModal = useCallback(() => {
    setIsUploadModalVisible(false);
  }, []);

  const switchToStudentUpload = useCallback(() => {
    setActiveSection("STUDENT_NOTES");
    setIsUploadModalVisible(true);
  }, []);

  const closeDeleteModal = useCallback(() => {
    setMaterialToDelete(null);
  }, []);

  const willDeleteFromDrive = Boolean(
    materialToDelete &&
      canCleanupMaterialDriveFiles(materialToDelete) &&
      getMaterialDriveFileIds(materialToDelete).length > 0,
  );

  const errorInfo = isError ? classifyMaterialsError(error, isOffline) : null;

  return {
    courseTitle,
    isOffline,
    permissions,
    effectiveReadOnly,
    effectiveCanManage,
    activeSection,
    setActiveSection,
    resourceList,
    displayedResources,
    isLoading,
    isRefetching,
    errorInfo,
    handleRefresh,
    isUploadModalVisible,
    openUploadModal,
    closeUploadModal,
    switchToStudentUpload,
    handleUploadSubmit,
    isUploadingPending: isCreating,
    materialToDelete,
    closeDeleteModal,
    handleDeletePress,
    handleConfirmDelete,
    isDeletingMaterial: isDeleting || isDeletingDriveFiles,
    willDeleteFromDrive,
  };
}
