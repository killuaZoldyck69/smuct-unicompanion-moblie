import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  StyleSheet,
  Modal,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";

import {
  CourseworkFormData,
  AttachmentItem,
  LinkItem,
  AssessmentType,
  SubmissionType,
  BENTO,
  getInitialDeadline,
  CourseworkHeader,
  CourseworkHeroBanner,
  CourseworkTitleInput,
  CourseworkTypeSelector,
  CourseworkSubmissionMethod,
  CourseworkMarksInput,
  CourseworkDeadlineSection,
  CourseworkLateSubmissionToggle,
  CourseworkAttachmentsSection,
  CourseworkInstructionsInput,
  CourseworkSubmitBar,
} from "./create-coursework";
import {
  MAX_CLASSWORK_TOTAL_MARKS,
  parseValidTotalMarks,
} from "./classwork/classwork-logic";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { useGoogleDrive } from "@/hooks/use-google-drive";

interface Props {
  isVisible: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void | Promise<void>;
  isPending: boolean;
  assessment: any | null;
  courseTitle?: string;
}

export default function EditCourseworkModal({
  isVisible,
  onClose,
  onSubmit,
  isPending,
  assessment,
  courseTitle,
}: Props) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const { ensureConnected, uploadFiles, deleteFiles, uploadProgress } =
    useGoogleDrive();
  const inFlightRef = useRef(false);

  const [form, setForm] = useState<CourseworkFormData>({
    title: "",
    description: "",
    type: "ASSIGNMENT",
    submissionType: "ONLINE",
    totalMarks: "100",
    allowLateSubmission: false,
  });

  const [deadline, setDeadline] = useState<Date>(getInitialDeadline);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // Synchronize form when assessment changes
  useEffect(() => {
    if (assessment && isVisible) {
      setForm({
        title: assessment.title || "",
        description: assessment.description || "",
        type: (assessment.type || "ASSIGNMENT").toUpperCase() as AssessmentType,
        submissionType: (
          assessment.submissionType || "ONLINE"
        ).toUpperCase() as SubmissionType,
        totalMarks:
          assessment.totalMarks != null ? String(assessment.totalMarks) : "100",
        allowLateSubmission: Boolean(assessment.allowLateSubmission),
      });

      if (assessment.deadline) {
        setDeadline(new Date(assessment.deadline));
      } else {
        setDeadline(getInitialDeadline());
      }

      setAttachments(
        Array.isArray(assessment.attachments)
          ? assessment.attachments.map((a: any, i: number) => ({
              id: `init-${i}-${a.url || a.name}`,
              name: a.name || `Attachment ${i + 1}`,
              url: a.url,
              size: a.size,
              type: a.type,
            }))
          : []
      );
      setLinks(
        Array.isArray(assessment.links) ? [...assessment.links] : []
      );
    }
  }, [assessment, isVisible]);

  const handleClose = useCallback(() => {
    if (isPending || isUploading) return;
    const orphanIds = attachments
      .map((item) => item.driveFileId)
      .filter((id): id is string => Boolean(id));
    if (orphanIds.length > 0) {
      void deleteFiles(orphanIds).catch(() => {});
    }
    onClose();
  }, [attachments, deleteFiles, isPending, isUploading, onClose]);

  const handleSubmit = useCallback(async () => {
    if (!form.title.trim() || isPending || isUploading || inFlightRef.current) {
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect to the internet before saving changes.",
      });
      return;
    }

    const validTotalMarks = parseValidTotalMarks(form.totalMarks);
    if (validTotalMarks === null) {
      Toast.show({
        type: "error",
        text1: "Invalid Total Marks",
        text2: `Enter a mark value between 1 and ${MAX_CLASSWORK_TOTAL_MARKS}.`,
      });
      return;
    }

    inFlightRef.current = true;
    setIsUploading(true);
    let driveUploadCompleted = false;
    try {
      let finalAttachments: AttachmentItem[] = [];

      if (attachments.length > 0) {
        const filesNeedingUpload = attachments.filter((a) => !a.url && a.localUri);
        const alreadyUploaded = attachments.filter((a) => Boolean(a.url));

        let newUploaded: AttachmentItem[] = [];
        if (filesNeedingUpload.length > 0) {
          const connected = await ensureConnected();
          if (!connected) {
            Toast.show({
              type: "error",
              text1: "Google Drive Required",
              text2: "Please connect Google Drive to upload attachments.",
            });
            return;
          }
          const courseFolder = courseTitle || "Course Hub";
          const classworkFolder = form.title.trim() || assessment?.title || "Untitled Classwork";
          const folderPath = [
            "SMUCT UniCompanion - Course Hub",
            courseFolder,
            "Classwork",
            classworkFolder,
          ];
          const uploaded = await uploadFiles(
            filesNeedingUpload.map((f) => ({
              uri: f.localUri!,
              name: f.name,
              mimeType: f.mimeType,
              size: f.size,
            })),
            { folderPath }
          );

          setAttachments((prev) =>
            prev.map((item) => {
              const idx = filesNeedingUpload.findIndex(
                (file) => file.id === item.id,
              );
              const match = idx >= 0 ? uploaded[idx] : undefined;
              return match
                ? { ...item, url: match.url, driveFileId: match.id }
                : item;
            })
          );

          newUploaded = uploaded.map((u, idx) => ({
            name: u.name,
            url: u.url,
            size: u.size,
            type: filesNeedingUpload[idx]?.type || u.type,
          }));
        }

        finalAttachments = [
          ...alreadyUploaded.map((a) => ({
            name: a.name,
            url: a.url!,
            size: a.size,
            type: a.type,
          })),
          ...newUploaded,
        ];
      }

      driveUploadCompleted = true;
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim() || null,
        type: form.type,
        submissionType: form.submissionType,
        totalMarks: validTotalMarks,
        deadline: deadline.toISOString(),
        allowLateSubmission: form.allowLateSubmission,
        attachments: finalAttachments,
        links,
      });
    } catch (err: unknown) {
      const isEarlyGuard =
        err instanceof Error &&
        (err.message === "Read-Only Mode" || err.message === "Offline");
      if (!isEarlyGuard) {
        Toast.show({
          type: "error",
          text1: "Update Failed",
          text2: extractApiErrorMessage(
            err,
            driveUploadCompleted
              ? "Attachments uploaded, but changes could not be saved."
              : "Failed to upload attachments or update coursework.",
          ),
        });
      }
    } finally {
      inFlightRef.current = false;
      setIsUploading(false);
    }
  }, [
    form,
    deadline,
    attachments,
    links,
    isPending,
    isUploading,
    isOffline,
    assessment?.title,
    courseTitle,
    onSubmit,
    ensureConnected,
    uploadFiles,
  ]);

  const handleAddAttachments = useCallback((newItems: AttachmentItem[]) => {
    setAttachments((prev) => [...prev, ...newItems]);
  }, []);

  const handleRemoveAttachment = useCallback(
    (idx: number) => {
      if (isPending || isUploading) return;
      const target = attachments[idx];
      if (target?.driveFileId) {
        void deleteFiles([target.driveFileId]).catch((err: unknown) => {
          Toast.show({
            type: "error",
            text1: "Drive File Not Removed",
            text2: extractApiErrorMessage(
              err,
              "Could not remove the file from Google Drive.",
            ),
          });
        });
      }
      setAttachments((prev) => prev.filter((_, i) => i !== idx));
    },
    [attachments, deleteFiles, isPending, isUploading],
  );

  const handleAddLink = useCallback((link: LinkItem) => {
    setLinks((prev) => [...prev, link]);
  }, []);

  const handleRemoveLink = useCallback((idx: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const isFormValid =
    form.title.trim().length > 0 &&
    parseValidTotalMarks(form.totalMarks) !== null &&
    !isUploading;

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={handleClose}
    >
      <ExpoStatusBar style="dark" />

      <SafeAreaView style={styles.container} edges={["top"]}>
        <ModalKeyboardAvoidingView
          enabled={isVisible}
          style={styles.keyboardContainer}
        >
          {/* Bento Header */}
          <CourseworkHeader
            title="Edit Coursework"
            onClose={handleClose}
            isPending={isPending}
            isUploading={isUploading}
          />

          {/* Form Scroll Body */}
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <CourseworkHeroBanner
              title="Modify Assessment"
              subtitle="Update coursework criteria, deadlines, and attached materials"
            />

            <CourseworkTypeSelector
              selectedType={form.type}
              onSelectType={(t) => setForm((prev) => ({ ...prev, type: t }))}
            />

            <CourseworkTitleInput
              value={form.title}
              onChangeText={(t) => setForm((prev) => ({ ...prev, title: t }))}
            />

            <CourseworkMarksInput
              value={form.totalMarks}
              onChangeText={(m) => setForm((prev) => ({ ...prev, totalMarks: m }))}
            />

            <CourseworkInstructionsInput
              value={form.description}
              onChangeText={(description) =>
                setForm((prev) => ({ ...prev, description }))
              }
            />

            <CourseworkAttachmentsSection
              attachments={attachments}
              onAddAttachments={handleAddAttachments}
              onRemoveAttachment={handleRemoveAttachment}
              links={links}
              onAddLink={handleAddLink}
              onRemoveLink={handleRemoveLink}
              isUploading={isUploading}
              setIsUploading={setIsUploading}
            />

            <CourseworkSubmissionMethod
              selectedMethod={form.submissionType}
              onSelectMethod={(m) => setForm((prev) => ({ ...prev, submissionType: m }))}
            />

            <CourseworkDeadlineSection
              deadline={deadline}
              onChangeDeadline={setDeadline}
            />

            <CourseworkLateSubmissionToggle
              value={form.allowLateSubmission}
              onToggle={(enabled) =>
                setForm((prev) => ({ ...prev, allowLateSubmission: enabled }))
              }
            />
          </ScrollView>

          {/* Sticky Docked Bottom Action Bar */}
          <CourseworkSubmitBar
            onSubmit={handleSubmit}
            isFormValid={isFormValid}
            isPending={isPending}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            bottomInset={insets.bottom}
            label="Save Changes"
          />
        </ModalKeyboardAvoidingView>
      </SafeAreaView>
      {isVisible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  keyboardContainer: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
});
