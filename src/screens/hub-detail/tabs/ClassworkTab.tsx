import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  extractAttachmentDriveFileIds,
  formatCourseFolderName,
} from "@/services/google-drive-service";
import Toast from "react-native-toast-message";
import { colors } from "@/theme/colors";
import type { UpdateAssessmentInput } from "@/features/hubs/types";

import {
  useAssessments,
  useCreateAssessment,
  useUpdateAssessment,
  useDeleteAssessment,
} from "@/features/hubs/useHubs";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";

import CreateCourseworkModal from "../components/create-coursework-modal";
import CourseHubSkeleton from "../components/course-hub-skeleton";
import EditCourseworkModal from "../components/edit-coursework-modal";
import AssessmentDetailsModal from "../components/assessment-details-modal";
import { CreateCourseworkPayload } from "../components/create-coursework";

import {
  ClassworkTabProps,
  AssessmentData,
  ClassworkCard,
  ClassworkEmptyState,
  DeleteCourseworkModal,
  canManageAssessmentItem,
  classifyClassworkError,
  resolveClassworkPermissions,
} from "../components/classwork";
import { fontFamily, titleFontFamily } from "@/theme/typography";

const assessmentKeyExtractor = (item: AssessmentData) => item.id;

function getDeletableCourseworkDriveIds(
  item: AssessmentData,
  userId?: string,
): string[] {
  if (!userId) return [];
  const ids = new Set<string>();
  const ownerId = item.creatorId || item.creator?.id;
  if (!ownerId || ownerId === userId) {
    for (const id of extractAttachmentDriveFileIds(item.attachments)) {
      ids.add(id);
    }
  }

  if (userId) {
    const ownSubmission =
      (item.mySubmission &&
      (item.mySubmission.studentId === userId ||
        item.mySubmission.student?.id === userId)
        ? item.mySubmission
        : undefined) ||
      item.submissions?.find(
        (sub) => sub.studentId === userId || sub.student?.id === userId,
      );
    if (ownSubmission?.attachments) {
      for (const id of extractAttachmentDriveFileIds(
        ownSubmission.attachments,
      )) {
        ids.add(id);
      }
    }
  }

  return Array.from(ids);
}

export default function ClassworkTab({
  hubId,
  hubDetails,
  canManage,
  canSubmit = true,
  isTeacher,
  isCR,
  isAdmin,
  isArchived,
  myRole,
  readOnly,
  currentUserId,
  initialAssessmentId,
  fromNotification,
  onClearInitialAssessment,
}: ClassworkTabProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const { user: authUser } = useCurrentUser();
  const effectiveUserId = currentUserId || authUser?.id;
  const hasAutoOpenedRef = useRef<string | null>(null);
  const mutationInFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleteDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const permissions = useMemo(
    () =>
      resolveClassworkPermissions({
        myRole,
        isTeacher:
          typeof isTeacher === "boolean"
            ? isTeacher
            : Boolean(
                (hubDetails?.teacherId &&
                  effectiveUserId &&
                  hubDetails.teacherId === effectiveUserId) ||
                  hubDetails?.members?.some(
                    (m: { userId?: string; id?: string; role?: string }) =>
                      (m.userId === effectiveUserId || m.id === effectiveUserId) &&
                      m.role === "TEACHER",
                  ),
              ),
        isCR:
          typeof isCR === "boolean"
            ? isCR
            : Boolean(
                hubDetails?.members?.some(
                  (m: { userId?: string; id?: string; role?: string }) =>
                    (m.userId === effectiveUserId || m.id === effectiveUserId) &&
                    m.role === "CR",
                ),
              ),
        isAdmin,
        isArchived: Boolean(isArchived || readOnly || hubDetails?.isArchived),
      }),
    [myRole, isTeacher, isCR, isAdmin, isArchived, readOnly, hubDetails, effectiveUserId],
  );

  const effectiveCanCreate = Boolean(canManage && permissions.canCreateAssessment);
  const effectiveCanSubmit = Boolean(canSubmit && permissions.canSubmit);
  const { deleteFiles } = useGoogleDrive({
    enabled: !permissions.isReadOnly && permissions.canCreateAssessment,
  });

  const courseTitle = useMemo(() => formatCourseFolderName(hubDetails), [hubDetails]);

  const {
    data: assessments,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useAssessments(hubId);
  const createMutation = useCreateAssessment(hubId);
  const updateMutation = useUpdateAssessment(hubId);
  const deleteMutation = useDeleteAssessment(hubId);
  const { mutateAsync: createAssessmentAsync } = createMutation;
  const { mutateAsync: updateAssessmentAsync } = updateMutation;
  const { mutateAsync: deleteAssessmentAsync } = deleteMutation;

  const [isCreateModalVisible, setIsCreateModalVisible] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<AssessmentData | null>(null);
  const [selectedAssessment, setSelectedAssessment] = useState<AssessmentData | null>(null);
  const [deletingAssessment, setDeletingAssessment] = useState<AssessmentData | null>(null);
  const [isDeletingDriveFiles, setIsDeletingDriveFiles] = useState(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (editDelayTimerRef.current) clearTimeout(editDelayTimerRef.current);
      if (deleteDelayTimerRef.current) clearTimeout(deleteDelayTimerRef.current);
    };
  }, []);

  const schedulePostModalToast = useCallback(
    (type: "success" | "info", text1: string, text2: string) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        Toast.show({ type, text1, text2 });
      }, 350);
    },
    [],
  );

  const assessmentList: AssessmentData[] = useMemo(
    () => (Array.isArray(assessments) ? assessments : []),
    [assessments]
  );

  const currentSelectedAssessment = useMemo(() => {
    if (!selectedAssessment) return null;
    return (
      assessmentList.find((a) => a.id === selectedAssessment.id) ||
      selectedAssessment
    );
  }, [assessmentList, selectedAssessment]);

  const displayedAssessments = useMemo(() => {
    return [...assessmentList].sort((a, b) => {
      const timeA = new Date(a.createdAt || a.deadline || 0).getTime();
      const timeB = new Date(b.createdAt || b.deadline || 0).getTime();
      return timeB - timeA;
    });
  }, [assessmentList]);

  useEffect(() => {
    if (
      initialAssessmentId &&
      !isLoading &&
      !isError &&
      hasAutoOpenedRef.current !== initialAssessmentId
    ) {
      const match = displayedAssessments.find((a) => a.id === initialAssessmentId);
      hasAutoOpenedRef.current = initialAssessmentId;
      if (match) {
        setSelectedAssessment(match);
      } else {
        Toast.show({
          type: "info",
          text1: "Coursework Unavailable",
          text2: "This coursework may have been deleted.",
        });
        onClearInitialAssessment?.();
      }
    }
  }, [
    initialAssessmentId,
    isLoading,
    isError,
    displayedAssessments,
    onClearInitialAssessment,
  ]);

  const handleCloseDetailsModal = useCallback(() => {
    setSelectedAssessment(null);
    if (initialAssessmentId || fromNotification) {
      onClearInitialAssessment?.();
    }
  }, [initialAssessmentId, fromNotification, onClearInitialAssessment]);

  const handleCreateSubmit = useCallback(
    async (payload: CreateCourseworkPayload) => {
      if (mutationInFlightRef.current) return;
      if (!effectiveCanCreate) {
        Toast.show({
          type: "error",
          text1: "Read-Only Mode",
          text2: "Coursework cannot be created right now.",
        });
        throw new Error("Read-Only Mode");
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect to publish coursework.",
        });
        throw new Error("Offline");
      }

      mutationInFlightRef.current = true;
      try {
        await createAssessmentAsync(payload);
        setIsCreateModalVisible(false);
        schedulePostModalToast(
          "success",
          "Coursework Published!",
          "Your coursework has been published successfully.",
        );
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [effectiveCanCreate, isOffline, createAssessmentAsync, schedulePostModalToast]
  );

  const handleEditSubmit = useCallback(
    async (payload: UpdateAssessmentInput) => {
      if (!editingAssessment || mutationInFlightRef.current) return;
      if (permissions.isReadOnly) {
        Toast.show({
          type: "error",
          text1: "Read-Only Mode",
          text2: "Coursework cannot be modified right now.",
        });
        throw new Error("Read-Only Mode");
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect to save changes.",
        });
        throw new Error("Offline");
      }

      const previousAssessment = editingAssessment;
      const ownerId =
        previousAssessment.creatorId || previousAssessment.creator?.id;
      const canCleanupDrive =
        Boolean(effectiveUserId) && (!ownerId || ownerId === effectiveUserId);

      mutationInFlightRef.current = true;
      try {
        await updateAssessmentAsync({
          assessmentId: previousAssessment.id,
          payload,
        });

        const previousIds = canCleanupDrive
          ? extractAttachmentDriveFileIds(previousAssessment.attachments)
          : [];
        const nextAttachments = Array.isArray(payload.attachments)
          ? (payload.attachments as { url?: string | null }[])
          : [];
        const nextIdSet = new Set(extractAttachmentDriveFileIds(nextAttachments));
        const removedDriveIds = previousIds.filter((id) => !nextIdSet.has(id));
        let driveCleanupFailed = false;
        if (removedDriveIds.length > 0) {
          try {
            await deleteFiles(removedDriveIds);
          } catch {
            driveCleanupFailed = true;
          }
        }

        setEditingAssessment(null);
        if (driveCleanupFailed) {
          schedulePostModalToast(
            "info",
            "Coursework Updated",
            "Changes saved, but removed Google Drive file(s) could not be deleted.",
          );
        } else {
          schedulePostModalToast(
            "success",
            "Coursework Updated!",
            "Your changes have been saved successfully.",
          );
        }
      } finally {
        mutationInFlightRef.current = false;
      }
    },
    [
      deleteFiles,
      editingAssessment,
      effectiveUserId,
      isOffline,
      permissions.isReadOnly,
      schedulePostModalToast,
      updateAssessmentAsync,
    ]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingAssessment || mutationInFlightRef.current) return;
    if (permissions.isReadOnly) {
      setDeletingAssessment(null);
      Toast.show({
        type: "error",
        text1: "Read-Only Mode",
        text2: "Coursework cannot be deleted right now.",
      });
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect before deleting coursework.",
      });
      return;
    }

    const target = deletingAssessment;

    mutationInFlightRef.current = true;
    try {
      await deleteAssessmentAsync(target.id);
      const driveIds = getDeletableCourseworkDriveIds(target, effectiveUserId);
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

      setDeletingAssessment(null);
      if (driveIds.length === 0) {
        schedulePostModalToast(
          "success",
          "Coursework Deleted",
          "The coursework has been removed.",
        );
      } else if (driveCleanupFailed) {
        schedulePostModalToast(
          "info",
          "Coursework Deleted",
          "The coursework was removed, but some Google Drive file(s) could not be deleted.",
        );
      } else {
        schedulePostModalToast(
          "success",
          "Coursework Deleted",
          "The coursework and its Google Drive file(s) have been removed.",
        );
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: extractApiErrorMessage(err, "Failed to delete coursework."),
      });
    } finally {
      mutationInFlightRef.current = false;
    }
  }, [
    deleteFiles,
    deleteAssessmentAsync,
    deletingAssessment,
    effectiveUserId,
    isOffline,
    permissions.isReadOnly,
    schedulePostModalToast,
  ]);

  const handleCardPress = useCallback((item: AssessmentData) => {
    setSelectedAssessment(item);
  }, []);

  const handleEditFromCard = useCallback((item: AssessmentData) => {
    setEditingAssessment(item);
  }, []);

  const handleDeleteFromCard = useCallback((item: AssessmentData) => {
    setDeletingAssessment(item);
  }, []);

  const handleRefresh = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You are offline",
        text2: "Reconnect to refresh coursework.",
      });
      return;
    }
    void refetch();
  }, [isOffline, refetch]);

  const renderItem = useCallback(
    ({ item }: { item: AssessmentData }) => {
      const canManageItem = canManageAssessmentItem({
        isReadOnly: permissions.isReadOnly,
        effectiveIsTeacher: permissions.effectiveIsTeacher,
        effectiveIsCR: permissions.effectiveIsCR,
        currentUserId: effectiveUserId,
        creatorId: item.creatorId || item.creator?.id,
      });

      return (
        <ClassworkCard
          item={item}
          canManage={canManageItem}
          currentUserId={effectiveUserId}
          isTeacher={permissions.canViewAllSubmissions}
          onPress={handleCardPress}
          onEdit={handleEditFromCard}
          onDelete={handleDeleteFromCard}
        />
      );
    },
    [
      permissions.isReadOnly,
      permissions.effectiveIsTeacher,
      permissions.effectiveIsCR,
      permissions.canViewAllSubmissions,
      effectiveUserId,
      handleCardPress,
      handleEditFromCard,
      handleDeleteFromCard,
    ]
  );

  const errorInfo = isError ? classifyClassworkError(error, isOffline) : null;

  return (
    <View style={styles.container}>
      {isLoading ? (
        <CourseHubSkeleton variant="classwork" />
      ) : errorInfo && assessmentList.length === 0 ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={28}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.errorTitle}>{errorInfo.title}</Text>
          <Text style={styles.errorSubtitle}>{errorInfo.message}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={handleRefresh}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading coursework"
          >
            <Feather
              name="refresh-cw"
              size={14}
              color={colors.white}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : displayedAssessments.length === 0 ? (
        <ClassworkEmptyState
          canManage={effectiveCanCreate}
          onCreatePress={() => setIsCreateModalVisible(true)}
        />
      ) : (
        <FlatList
          data={displayedAssessments}
          keyExtractor={assessmentKeyExtractor}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          renderItem={renderItem}
          ListHeaderComponent={
            <>
              {errorInfo && assessmentList.length > 0 ? (
                <View
                  style={styles.refreshErrorBanner}
                  accessibilityRole="alert"
                >
                  <Text style={styles.refreshErrorText} numberOfLines={2}>
                    {errorInfo.message}
                  </Text>
                  <TouchableOpacity
                    style={styles.refreshRetryBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={handleRefresh}
                    accessibilityRole="button"
                    accessibilityLabel="Retry refreshing coursework"
                  >
                    <Text style={styles.refreshRetryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {effectiveCanCreate ? (
                <View style={styles.headerActionRow}>
                  <TouchableOpacity
                    style={styles.createBtn}
                    onPress={() => setIsCreateModalVisible(true)}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Create Classwork"
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={colors.white}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.createBtnText}>Create Classwork</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </>
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          showsVerticalScrollIndicator={false}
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

      {/* Create Coursework Modal */}
      {isCreateModalVisible && effectiveCanCreate && (
        <CreateCourseworkModal
          isVisible={isCreateModalVisible}
          onClose={() => setIsCreateModalVisible(false)}
          onSubmit={handleCreateSubmit}
          isPending={createMutation.isPending}
          courseTitle={courseTitle}
        />
      )}

      {/* Edit Coursework Modal */}
      {editingAssessment && !permissions.isReadOnly && (
        <EditCourseworkModal
          isVisible={!!editingAssessment}
          onClose={() => setEditingAssessment(null)}
          onSubmit={handleEditSubmit}
          isPending={updateMutation.isPending}
          assessment={editingAssessment}
          courseTitle={courseTitle}
        />
      )}

      {/* Assessment Details & Submission Modal */}
      {currentSelectedAssessment && (
        <AssessmentDetailsModal
          isVisible={!!currentSelectedAssessment}
          onClose={handleCloseDetailsModal}
          assessment={currentSelectedAssessment}
          hubId={hubId}
          courseTitle={courseTitle}
          canManage={canManageAssessmentItem({
            isReadOnly: permissions.isReadOnly,
            effectiveIsTeacher: permissions.effectiveIsTeacher,
            effectiveIsCR: permissions.effectiveIsCR,
            currentUserId: effectiveUserId,
            creatorId:
              currentSelectedAssessment.creatorId ||
              currentSelectedAssessment.creator?.id,
          })}
          canSubmit={effectiveCanSubmit}
          isTeacher={permissions.effectiveIsTeacher}
          isCR={permissions.effectiveIsCR}
          isAdmin={permissions.isAdmin}
          isArchived={Boolean(isArchived || readOnly || hubDetails?.isArchived)}
          myRole={myRole}
          currentUserId={effectiveUserId}
          hubMembers={hubDetails?.members || []}
          onEdit={(item) => {
            setSelectedAssessment(null);
            if (editDelayTimerRef.current) clearTimeout(editDelayTimerRef.current);
            editDelayTimerRef.current = setTimeout(() => {
              setEditingAssessment(item);
            }, 120);
          }}
          onDelete={(id) => {
            const item =
              assessmentList.find((a) => a.id === id) ||
              currentSelectedAssessment;
            setSelectedAssessment(null);
            if (item) {
              if (deleteDelayTimerRef.current) {
                clearTimeout(deleteDelayTimerRef.current);
              }
              deleteDelayTimerRef.current = setTimeout(() => {
                setDeletingAssessment(item);
              }, 120);
            }
          }}
        />
      )}

      {/* Soft Campus Bento Delete Confirmation Modal */}
      {!permissions.isReadOnly && deletingAssessment && (
        <DeleteCourseworkModal
          isVisible={!!deletingAssessment}
          onClose={() => setDeletingAssessment(null)}
          onConfirm={handleConfirmDelete}
          assessment={deletingAssessment}
          isPending={deleteMutation.isPending || isDeletingDriveFiles}
          willDeleteFromDrive={Boolean(
            getDeletableCourseworkDriveIds(deletingAssessment, effectiveUserId)
              .length > 0,
          )}
        />
      )}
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
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  createBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: -0.1,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
    marginTop: 4,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.darkText,
    marginRight: 8,
  },
  refreshRetryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.semantic.red.softBorder,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.red.darkText,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  errorIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.semantic.red.tint,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 6,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
