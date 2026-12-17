import React, { useMemo, useState, useCallback } from "react";
import { View, ScrollView } from "react-native";

import type { UnsubmitAssessmentInput } from "@/services/hub-service";
import {
  AssessmentData,
  AssessmentTypeConfig,
  AssessmentSubmission,
  AssessmentAttachment,
} from "./types";
import {
  SubmissionLink,
  useStudentSubmissionForm,
  getGoogleDriveFileId,
  StudentHeroSummary,
  SubmissionStatusBanner,
  SubmissionClosedCard,
  SubmissionMethodRadio,
  SubmissionOnlineContent,
  SubmissionOfflineCard,
  SubmissionBottomBar,
  UnsubmitConfirmModal,
  styles,
} from "./student-submission";

interface StudentSubmissionViewProps {
  assessment: AssessmentData;
  typeConfig: AssessmentTypeConfig;
  mySub?: AssessmentSubmission;
  isSubmitting: boolean;
  isUnsubmitting?: boolean;
  readOnly?: boolean;
  onUnsubmit?: (options?: {
    clearWork?: boolean;
    deleteDriveFileIds?: string[];
  }) => Promise<boolean> | Promise<void> | void;
  onSyncDraft?: (payload: UnsubmitAssessmentInput) => Promise<void>;
  onSubmit: (payload: {
    submittedUrl?: string;
    content?: string;
    attachments?: AssessmentAttachment[];
    links?: SubmissionLink[];
    status: "SUBMITTED" | "HAND_SUBMISSION";
    isLate?: boolean;
  }) => Promise<void> | void;
  courseTitle?: string;
}

export const StudentSubmissionView: React.FC<StudentSubmissionViewProps> = React.memo(
  ({
    assessment,
    typeConfig,
    mySub,
    isSubmitting,
    isUnsubmitting = false,
    readOnly = false,
    onSubmit,
    onUnsubmit,
    onSyncDraft,
    courseTitle,
  }) => {
    const [confirmMode, setConfirmMode] = useState<"unsubmit" | "discard" | null>(
      null,
    );
    const isOfflineAssessment =
      assessment.submissionType === "HAND" || assessment.submissionType === "OFFLINE";
    const {
      allowOnline,
      allowOffline,
      submissionMethod,
      setSubmissionMethod,
      files,
      links,
      noteContent,
      activeDrawer,
      setActiveDrawer,
      tempLinkUrl,
      setTempLinkUrl,
      tempLinkTitle,
      setTempLinkTitle,
      tempNoteText,
      setTempNoteText,
      isUploadingFiles,
      uploadProgress,
      googleDrive,
      removingFileIndex,
      isOverdue,
      isClosed,
      isLateActive,
      isSubmitDisabled,
      handlePickFiles,
      handleRemoveFile,
      handleRemoveLink,
      handleRemoveNote,
      handleSaveLink,
      handleSaveNote,
      handleOpenTextDrawer,
      handleFormSubmit,
    } = useStudentSubmissionForm({
      assessment,
      mySub,
      isSubmitting,
      readOnly,
      onSubmit,
      onSyncDraft,
      courseTitle,
    });
    const isUnsubmitted = mySub?.status === "UNSUBMITTED";
    const isGraded = Boolean(
      mySub && ((mySub.marks !== null && mySub.marks !== undefined) || mySub.status === "GRADED")
    );
    const isEditingLocked = Boolean(
      readOnly || isGraded || isClosed || (mySub && !isUnsubmitted),
    );
    const canUnsubmit = Boolean(
      !readOnly &&
      !isClosed &&
      mySub &&
      !isUnsubmitted &&
      !isGraded &&
      (!isOverdue || assessment.allowLateSubmission) &&
      assessment.submissionType !== "HAND" &&
      assessment.submissionType !== "OFFLINE" &&
      ["SUBMITTED", "LATE"].includes(mySub.status || ""),
    );
    const canDiscardDraft = Boolean(
      !readOnly && !isClosed && !isGraded && mySub && isUnsubmitted,
    );

    const uploadedDriveFileIds = useMemo(() => {
      const ids = new Set<string>();
      for (const file of files) {
        const id =
          file.driveFileId ||
          (file.url ? getGoogleDriveFileId(file.url) : undefined);
        if (id) ids.add(id);
      }
      if (Array.isArray(mySub?.attachments)) {
        for (const att of mySub.attachments) {
          const id = att?.url ? getGoogleDriveFileId(att.url) : undefined;
          if (id) ids.add(id);
        }
      }
      return Array.from(ids);
    }, [files, mySub?.attachments]);

    const handleUnsubmitToEdit = useCallback(async () => {
      const succeeded = await onUnsubmit?.({ clearWork: false });
      if (succeeded !== false) {
        setConfirmMode(null);
      }
    }, [onUnsubmit]);

    const handleUnsubmitAndDeleteAll = useCallback(async () => {
      const succeeded = await onUnsubmit?.({
        clearWork: true,
        deleteDriveFileIds: uploadedDriveFileIds,
      });
      if (succeeded !== false) {
        setConfirmMode(null);
      }
    }, [onUnsubmit, uploadedDriveFileIds]);

    return (
      <View style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <StudentHeroSummary
            assessment={assessment}
            typeConfig={typeConfig}
            mySub={mySub}
          />

          <SubmissionStatusBanner
            assessment={assessment}
            mySub={mySub}
            isClosed={isClosed}
            isLateActive={isLateActive}
            isUnsubmitting={isUnsubmitting}
            onDiscardDraft={
              canDiscardDraft ? () => setConfirmMode("discard") : undefined
            }
          />

          {isClosed && !mySub ? (
            <SubmissionClosedCard deadline={assessment.deadline} />
          ) : (
            <>
              <View>
                {!isOfflineAssessment && (
                  <SubmissionMethodRadio
                    method={submissionMethod}
                    disabled={isEditingLocked}
                    allowOnline={allowOnline}
                    allowOffline={allowOffline}
                    onSelect={setSubmissionMethod}
                  />
                )}

                {submissionMethod === "ONLINE" ? (
                  <SubmissionOnlineContent
                    files={files}
                    links={links}
                    noteContent={noteContent}
                    activeDrawer={activeDrawer}
                    tempLinkUrl={tempLinkUrl}
                    tempLinkTitle={tempLinkTitle}
                    tempNoteText={tempNoteText}
                    isUploadingFiles={isUploadingFiles}
                    isLocked={isEditingLocked}
                    removingFileIndex={removingFileIndex}
                    onPickFiles={handlePickFiles}
                    onOpenDrawer={setActiveDrawer}
                    onOpenTextDrawer={handleOpenTextDrawer}
                    onChangeTempLinkUrl={setTempLinkUrl}
                    onChangeTempLinkTitle={setTempLinkTitle}
                    onChangeTempNoteText={setTempNoteText}
                    onSaveLink={handleSaveLink}
                    onSaveNote={handleSaveNote}
                    onRemoveFile={handleRemoveFile}
                    onRemoveLink={handleRemoveLink}
                    onRemoveNote={handleRemoveNote}
                    driveState={googleDrive}
                  />
                ) : (
                  <SubmissionOfflineCard />
                )}
              </View>
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        {!isOfflineAssessment && !readOnly && !isGraded && (
          <SubmissionBottomBar
            isClosed={isClosed}
            isLateActive={isLateActive}
            isSubmitDisabled={isSubmitDisabled}
            isSubmitting={isSubmitting || isUploadingFiles}
            uploadProgress={uploadProgress}
            hasPreviousSubmission={Boolean(mySub)}
            canUnsubmit={canUnsubmit}
            isUnsubmitting={isUnsubmitting}
            onSubmit={handleFormSubmit}
            onUnsubmit={
              onUnsubmit ? () => setConfirmMode("unsubmit") : undefined
            }
          />
        )}

        {!readOnly && !isOfflineAssessment && !isGraded && confirmMode !== null && (
          <UnsubmitConfirmModal
            visible={confirmMode !== null}
            mode={confirmMode}
            driveFileCount={uploadedDriveFileIds.length}
            isPending={isUnsubmitting}
            onCancel={() => {
              if (!isUnsubmitting) setConfirmMode(null);
            }}
            onUnsubmitToEdit={handleUnsubmitToEdit}
            onUnsubmitAndDeleteAll={handleUnsubmitAndDeleteAll}
          />
        )}
      </View>
    );
  }
);

export default StudentSubmissionView;
