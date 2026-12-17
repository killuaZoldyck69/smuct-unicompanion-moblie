import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { toastConfig } from "@/components/ui/toast-config";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";

import {
  useAssessmentSubmissions,
  useSubmitAssessment,
  useUnsubmitAssessment,
  useGradeSubmission,
  useBulkGrade,
} from "@/features/hubs/useHubs";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { UnsubmitAssessmentInput } from "@/services/hub-service";

import {
  AssessmentDetailsModalProps,
  GradingStudentTarget,
  AssessmentSubmission,
  AssessmentData,
  AssessmentAttachment,
} from "./assessment-details/types";
import type { BulkHubMember } from "./assessment-details/bulk-grading/types";
import { getAssessmentTypeConfig } from "./assessment-details/utils";
import { AssessmentHeroCard } from "./assessment-details/AssessmentHeroCard";
import { SubmissionsAnalyticsCard } from "./assessment-details/SubmissionsAnalyticsCard";
import { TeacherSubmissionsList } from "./assessment-details/TeacherSubmissionsList";
import { GradingModalSheet } from "./assessment-details/GradingModalSheet";
import { StudentSubmissionView } from "./assessment-details/StudentSubmissionView";
import { BulkGradingModal, BulkGradeEntry } from "./assessment-details/BulkGradingModal";
import { resolveClassworkPermissions } from "./classwork/classwork-logic";
import { fontFamily } from "@/theme/typography";

interface AssessmentDetailsContentProps {
  onClose: () => void;
  assessment: AssessmentData;
  hubId: string;
  canManage: boolean;
  canSubmit?: boolean;
  isTeacher?: boolean;
  isCR?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  myRole?: string;
  currentUserId?: string;
  hubMembers?: BulkHubMember[];
  onEdit?: (item: AssessmentData) => void;
  onDelete?: (assessmentId: string) => void;
  courseTitle?: string;
}

function AssessmentDetailsContent({
  onClose,
  assessment,
  hubId,
  canManage,
  canSubmit = true,
  isTeacher,
  isCR,
  isAdmin,
  isArchived,
  myRole,
  currentUserId,
  hubMembers = [],
  onEdit,
  onDelete,
  courseTitle,
}: AssessmentDetailsContentProps) {
  const { isOffline } = useNetworkStatus();
  const actionInFlightRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isDeletingDriveFiles, setIsDeletingDriveFiles] = useState(false);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const permissions = useMemo(
    () =>
      resolveClassworkPermissions({
        myRole,
        isTeacher:
          typeof isTeacher === "boolean"
            ? isTeacher
            : Boolean(
                hubMembers?.some(
                  (m: { userId?: string; id?: string; role?: string }) =>
                    (m.userId === currentUserId || m.id === currentUserId) &&
                    m.role === "TEACHER",
                ),
              ),
        isCR:
          typeof isCR === "boolean"
            ? isCR
            : Boolean(
                hubMembers?.some(
                  (m: { userId?: string; id?: string; role?: string }) =>
                    (m.userId === currentUserId || m.id === currentUserId) &&
                    m.role === "CR",
                ),
              ),
        isAdmin,
        isArchived,
      }),
    [myRole, isTeacher, isCR, isAdmin, isArchived, hubMembers, currentUserId],
  );

  // Only teachers & admins can fetch all student submissions
  const { data: serverSubmissions, isLoading: isLoadingSubmissions } =
    useAssessmentSubmissions(
      hubId,
      permissions.canViewAllSubmissions ? assessment.id : "",
    );
  const submitMutation = useSubmitAssessment(hubId, assessment.id);
  const unsubmitMutation = useUnsubmitAssessment(hubId, assessment.id);
  const gradeMutation = useGradeSubmission(hubId, assessment.id);
  const bulkGradeMutation = useBulkGrade(hubId, assessment.id);
  const isOfflineAssessment =
    assessment.submissionType === "HAND" || assessment.submissionType === "OFFLINE";
  const effectiveCanSubmit = Boolean(canSubmit && permissions.canSubmit);
  const { deleteFiles } = useGoogleDrive({
    enabled:
      !permissions.isReadOnly && effectiveCanSubmit && !isOfflineAssessment,
  });

  const [activeTab, setActiveTab] = useState<"DETAILS" | "MY_SUBMISSION">(
    permissions.canViewAllSubmissions ? "DETAILS" : "MY_SUBMISSION",
  );

  const [gradingTarget, setGradingTarget] = useState<GradingStudentTarget | null>(null);
  const [initialGradeMarks, setInitialGradeMarks] = useState<number | null>(null);
  const [initialGradeFeedback, setInitialGradeFeedback] = useState<string | null>(null);
  const [isBulkGradingOpen, setIsBulkGradingOpen] = useState(false);

  const submissionsList: AssessmentSubmission[] = useMemo(() => {
    if (Array.isArray(serverSubmissions) && serverSubmissions.length > 0) {
      return serverSubmissions;
    }
    if (Array.isArray(assessment.submissions)) {
      return assessment.submissions;
    }
    return [];
  }, [serverSubmissions, assessment.submissions]);

  const mySub = useMemo(() => {
    return (
      submissionsList.find(
        (s: AssessmentSubmission) =>
          s.studentId === currentUserId || s.student?.id === currentUserId,
      ) ||
      assessment.mySubmission ||
      undefined
    );
  }, [submissionsList, currentUserId, assessment.mySubmission]);

  const activeSubmissions = useMemo(
    () => submissionsList.filter((s) => s.status !== "UNSUBMITTED"),
    [submissionsList],
  );

  const eligibleStudentCount = useMemo(() => {
    const students = hubMembers.filter((m) =>
      ["STUDENT", "CR"].includes(m.role || "")
    );
    return students.length > 0 ? students.length : activeSubmissions.length;
  }, [hubMembers, activeSubmissions.length]);

  const totalSubmitted = activeSubmissions.length;
  const gradedCount = useMemo(() => {
    return activeSubmissions.filter(
      (s) => s.marks !== null && s.marks !== undefined
    ).length;
  }, [activeSubmissions]);
  const pendingCount = Math.max(0, eligibleStudentCount - totalSubmitted);

  const typeConfig = useMemo(() => {
    return getAssessmentTypeConfig(assessment.type);
  }, [assessment.type]);

  const appBarTitle = useMemo(() => {
    if (!permissions.canViewAllSubmissions) return "Submit Classwork";
    if (activeTab === "DETAILS") return "Classwork Details";
    return "Submit Classwork";
  }, [activeTab, permissions.canViewAllSubmissions]);

  const handleOpenGrading = useCallback(
    (
      target: GradingStudentTarget,
      currentMarks?: number | null,
      currentFeedback?: string | null
    ) => {
      if (!permissions.canGrade) return;
      setGradingTarget(target);
      setInitialGradeMarks(currentMarks ?? null);
      setInitialGradeFeedback(currentFeedback ?? null);
    },
    [permissions.canGrade]
  );

  const handleSaveGrade = useCallback(
    (marks: number, feedback?: string) => {
      if (!gradingTarget || !permissions.canGrade || actionInFlightRef.current) return;
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect to the internet before saving grades.",
        });
        return;
      }

      const isOfflineOrNew =
        isOfflineAssessment ||
        !gradingTarget.submissionId ||
        gradingTarget.submissionId === gradingTarget.userId ||
        gradingTarget.submissionId.startsWith("offline-");

      actionInFlightRef.current = true;
      gradeMutation.mutate(
        {
          submissionId: gradingTarget.submissionId || gradingTarget.userId,
          marks,
          feedback,
          studentId: isOfflineOrNew ? gradingTarget.userId : undefined,
        },
        {
          onSuccess: () => {
            setGradingTarget(null);
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
            toastTimerRef.current = setTimeout(() => {
              Toast.show({ type: "success", text1: "Grade & Feedback Saved!" });
            }, 320);
          },
          onError: (err: unknown) => {
            Toast.show({
              type: "error",
              text1: "Grading Failed",
              text2: extractApiErrorMessage(err, "Failed to save grade."),
            });
          },
          onSettled: () => {
            actionInFlightRef.current = false;
          },
        }
      );
    },
    [gradingTarget, permissions.canGrade, isOffline, isOfflineAssessment, gradeMutation]
  );

  const handleSaveBulk = useCallback(
    async (grades: BulkGradeEntry[]) => {
      if (!permissions.canGrade || actionInFlightRef.current) return;
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect to the internet before saving bulk grades.",
        });
        return;
      }
      actionInFlightRef.current = true;
      try {
        await bulkGradeMutation.mutateAsync(grades);
      } finally {
        actionInFlightRef.current = false;
      }
    },
    [permissions.canGrade, isOffline, bulkGradeMutation]
  );

  const handleStudentSubmit = useCallback(
    async (payload: {
      submittedUrl?: string;
      content?: string;
      attachments?: AssessmentAttachment[];
      links?: { title: string; url: string }[];
      status: "SUBMITTED" | "HAND_SUBMISSION";
      isLate?: boolean;
    }): Promise<void> => {
      if (!effectiveCanSubmit) {
        throw new Error("Read-Only Mode");
      }
      if (actionInFlightRef.current) return;
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect before submitting coursework.",
        });
        throw new Error("Offline");
      }
      actionInFlightRef.current = true;
      try {
        await submitMutation.mutateAsync(payload);
        Toast.show({ type: "success", text1: "Work Submitted Successfully!" });
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Submission Failed",
          text2: extractApiErrorMessage(err, "Failed to submit work."),
        });
        throw err;
      } finally {
        actionInFlightRef.current = false;
      }
    },
    [effectiveCanSubmit, isOffline, submitMutation]
  );

  const handleStudentUnsubmit = useCallback(
    async (options?: {
      clearWork?: boolean;
      deleteDriveFileIds?: string[];
    }): Promise<boolean> => {
      if (!effectiveCanSubmit || actionInFlightRef.current) return false;
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect before modifying your submission.",
        });
        return false;
      }

      actionInFlightRef.current = true;
      let driveDeleteError: string | null = null;
      const shouldClearWork = Boolean(options?.clearWork);
      const fileIdsToDelete = shouldClearWork
        ? options?.deleteDriveFileIds ?? []
        : [];

      try {
        await unsubmitMutation.mutateAsync({ clearWork: shouldClearWork });

        if (fileIdsToDelete.length > 0) {
          setIsDeletingDriveFiles(true);
          try {
            await deleteFiles(fileIdsToDelete);
          } catch (err: unknown) {
            driveDeleteError = extractApiErrorMessage(
              err,
              "Could not delete uploaded files from Google Drive.",
            );
          } finally {
            setIsDeletingDriveFiles(false);
          }
        }

        if (!shouldClearWork) {
          Toast.show({
            type: "success",
            text1: "Coursework unsubmitted",
            text2: "You can now edit or replace your work and resubmit.",
          });
        } else if (driveDeleteError) {
          Toast.show({
            type: "info",
            text1: "Submission cleared",
            text2: driveDeleteError,
          });
        } else if (fileIdsToDelete.length > 0) {
          Toast.show({
            type: "success",
            text1: "Submission & Drive files deleted",
          });
        } else {
          Toast.show({
            type: "success",
            text1: "Submission cleared",
          });
        }
        return true;
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Could not unsubmit coursework",
          text2: extractApiErrorMessage(err, "Failed to unsubmit coursework."),
        });
        return false;
      } finally {
        actionInFlightRef.current = false;
      }
    },
    [effectiveCanSubmit, isOffline, deleteFiles, unsubmitMutation],
  );

  const teacherHeaderComponent = useMemo(
    () => (
      <>
        <AssessmentHeroCard assessment={assessment} typeConfig={typeConfig} />

        <SubmissionsAnalyticsCard
          total={eligibleStudentCount}
          submitted={isOfflineAssessment ? gradedCount : totalSubmitted}
          pending={
            isOfflineAssessment
              ? Math.max(0, eligibleStudentCount - gradedCount)
              : pendingCount
          }
          graded={gradedCount}
          isOffline={isOfflineAssessment}
          readOnly={!permissions.canGrade}
        />

        <View style={styles.submissionsSectionContainer} />
      </>
    ),
    [
      assessment,
      eligibleStudentCount,
      gradedCount,
      isOfflineAssessment,
      pendingCount,
      permissions.canGrade,
      totalSubmitted,
      typeConfig,
    ],
  );

  const handleSyncSubmissionDraft = useCallback(
    async (payload: UnsubmitAssessmentInput) => {
      if (!effectiveCanSubmit || isOffline) return;
      await unsubmitMutation.mutateAsync(payload);
    },
    [effectiveCanSubmit, isOffline, unsubmitMutation],
  );

  return (
    <SafeAreaView
      style={styles.modalRoot}
      edges={["top", "bottom"]}
      accessibilityViewIsModal={true}
    >
      {/* TOP APP BAR */}
      <View style={styles.appBar}>
        <TouchableOpacity
          style={styles.backBtn}
          hitSlop={6}
          onPress={onClose}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Feather name="arrow-left" size={22} color={colors.navyInk} />
        </TouchableOpacity>

        <Text style={styles.appBarTitle} numberOfLines={1} accessibilityRole="header">
          {appBarTitle}
        </Text>

        {/* Management Controls (Owner/Teacher on active non-archived hub) */}
        {(canManage || (permissions.canViewAllSubmissions && effectiveCanSubmit)) && (
          <View style={styles.headerActionsRow}>
            {permissions.canViewAllSubmissions && effectiveCanSubmit && (
              <TouchableOpacity
                style={[
                  styles.modeTogglePill,
                  activeTab === "MY_SUBMISSION" && styles.modeTogglePillActive,
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={
                  activeTab === "MY_SUBMISSION"
                    ? "Switch to classwork overview"
                    : "Switch to my submission"
                }
                onPress={() =>
                  setActiveTab((prev) =>
                    prev === "MY_SUBMISSION" ? "DETAILS" : "MY_SUBMISSION"
                  )
                }
              >
                <Text
                  style={[
                    styles.modeToggleText,
                    activeTab === "MY_SUBMISSION" && styles.modeToggleTextActive,
                  ]}
                >
                  {activeTab === "MY_SUBMISSION" ? "Overview" : "My Submission"}
                </Text>
              </TouchableOpacity>
            )}

            {canManage && onEdit && (
              <TouchableOpacity
                style={styles.iconBtn}
                hitSlop={8}
                onPress={() => onEdit(assessment)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Edit classwork"
              >
                <Feather name="edit-2" size={15} color={colors.slate500} />
              </TouchableOpacity>
            )}

            {canManage && onDelete && (
              <TouchableOpacity
                style={[styles.iconBtn, styles.deleteBtn]}
                hitSlop={8}
                onPress={() => onDelete(assessment.id)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Delete classwork"
              >
                <Feather name="trash-2" size={15} color={colors.semantic.red.solid} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* VIEW 1: TEACHER & ADMIN CLASSWORK DETAILS & SUBMISSIONS */}
      {permissions.canViewAllSubmissions && activeTab === "DETAILS" && (
        <View style={{ flex: 1 }}>
          <TeacherSubmissionsList
            submissions={activeSubmissions}
            totalMarks={assessment.totalMarks}
            isLoading={isLoadingSubmissions}
            hubMembers={hubMembers}
            isOffline={isOfflineAssessment}
            readOnly={!permissions.canGrade}
            listHeaderComponent={teacherHeaderComponent}
            contentContainerStyle={styles.scrollContent}
            onOpenGrading={handleOpenGrading}
            onOpenBulkGrading={
              permissions.canGrade
                ? () => setIsBulkGradingOpen(true)
                : undefined
            }
          />

          {permissions.canGrade && (
            <GradingModalSheet
              target={gradingTarget}
              totalMarks={assessment.totalMarks}
              initialMarks={initialGradeMarks}
              initialFeedback={initialGradeFeedback}
              isPending={gradeMutation.isPending}
              onClose={() => setGradingTarget(null)}
              onSave={handleSaveGrade}
            />
          )}

          {permissions.canGrade && isBulkGradingOpen && (
            <BulkGradingModal
              isVisible={isBulkGradingOpen}
              onClose={() => setIsBulkGradingOpen(false)}
              assessment={assessment}
              submissions={activeSubmissions}
              hubMembers={hubMembers}
              isOffline={isOfflineAssessment}
              isPending={bulkGradeMutation.isPending}
              onSaveBulk={handleSaveBulk}
            />
          )}
        </View>
      )}

      {/* VIEW 2: STUDENT SUBMISSION SCREEN */}
      {(!permissions.canViewAllSubmissions || activeTab === "MY_SUBMISSION") && (
        <View style={{ flex: 1 }}>
          <StudentSubmissionView
            assessment={assessment}
            typeConfig={typeConfig}
            mySub={mySub}
            readOnly={!effectiveCanSubmit}
            isSubmitting={submitMutation.isPending}
            isUnsubmitting={unsubmitMutation.isPending || isDeletingDriveFiles}
            onSubmit={handleStudentSubmit}
            onUnsubmit={handleStudentUnsubmit}
            onSyncDraft={handleSyncSubmissionDraft}
            courseTitle={courseTitle}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

export default function AssessmentDetailsModal(
  props: AssessmentDetailsModalProps & {
    isCR?: boolean;
    isAdmin?: boolean;
    isArchived?: boolean;
    myRole?: string;
  },
) {
  const { isVisible, onClose, assessment } = props;
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  return (
    <Modal
      visible={nativeVisible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      {isVisible && <ExpoStatusBar style="dark" />}
      {assessment ? <AssessmentDetailsContent {...props} assessment={assessment} /> : null}
      {isVisible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: colors.white,
  },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.navyAlpha06,
    backgroundColor: colors.white,
  },
  backBtn: {
    padding: 6,
    marginRight: 10,
  },
  appBarTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    flex: 1,
  },
  headerActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  modeTogglePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: colors.slate100,
  },
  modeTogglePillActive: {
    backgroundColor: colors.navyInk,
  },
  modeToggleText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
  },
  modeToggleTextActive: {
    color: colors.white,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate50,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    backgroundColor: colors.semantic.red.tint,
  },
  scrollContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 18,
    paddingBottom: 60,
  },
  submissionsSectionContainer: {
    marginTop: 16,
  },
});
