import { useCallback, useEffect, useRef, useState } from "react";
import Toast from "react-native-toast-message";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { UpdateAssessmentInput } from "@/features/hubs/types";
import type { AssessmentData } from "../assessment-details/types";
import { parseDateSafe } from "../assessment-details/utils";
import {
  MAX_CLASSWORK_TOTAL_MARKS,
  parseValidTotalMarks,
} from "../classwork/classwork-logic";
import type {
  AssessmentType,
  AttachmentItem,
  CourseworkFormData,
  CreateCourseworkPayload,
  LinkItem,
  SubmissionType,
  UploadedCourseworkAttachment,
} from "./types";
import { getInitialDeadline } from "./utils";

type UseCourseworkFormParams =
  | {
      mode: "create";
      isVisible: boolean;
      isPending: boolean;
      courseTitle?: string;
      onClose: () => void;
      onSubmit: (payload: CreateCourseworkPayload) => void | Promise<void>;
    }
  | {
      mode: "edit";
      isVisible: boolean;
      isPending: boolean;
      courseTitle?: string;
      assessment: AssessmentData | null;
      onClose: () => void;
      onSubmit: (payload: UpdateAssessmentInput) => void | Promise<void>;
    };

const DEFAULT_FORM_STATE: CourseworkFormData = {
  title: "",
  description: "",
  type: "ASSIGNMENT",
  submissionType: "ONLINE",
  totalMarks: "100",
  allowLateSubmission: false,
};

const normalizeAssessmentType = (raw?: string): AssessmentType => {
  const upper = (raw || "ASSIGNMENT").toUpperCase();
  if (upper === "QUIZ" || upper === "CT") return "QUIZ";
  if (upper === "PRESENTATION") return "PRESENTATION";
  return "ASSIGNMENT";
};

const normalizeSubmissionType = (raw?: string): SubmissionType => {
  const upper = (raw || "ONLINE").toUpperCase();
  return upper === "HAND" || upper === "OFFLINE" ? "HAND" : "ONLINE";
};

export function useCourseworkForm(params: UseCourseworkFormParams) {
  const { mode, isVisible, isPending, courseTitle, onClose } = params;
  const assessment = mode === "edit" ? params.assessment : null;

  const { isOffline } = useNetworkStatus();
  const googleDrive = useGoogleDrive({ enabled: isVisible });
  const { ensureConnected, uploadFiles, deleteFiles, uploadProgress } =
    googleDrive;

  const inFlightRef = useRef(false);
  const unsavedDriveIdsRef = useRef<Set<string>>(new Set());
  const deleteFilesRef = useRef(deleteFiles);

  const [form, setForm] = useState<CourseworkFormData>(DEFAULT_FORM_STATE);
  const [deadline, setDeadline] = useState<Date>(getInitialDeadline);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    deleteFilesRef.current = deleteFiles;
  }, [deleteFiles]);

  const cleanupOrphanDriveFiles = useCallback(() => {
    const orphanIds = Array.from(unsavedDriveIdsRef.current);
    if (orphanIds.length === 0) return;
    unsavedDriveIdsRef.current.clear();
    void deleteFilesRef.current(orphanIds).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isVisible) {
      cleanupOrphanDriveFiles();
    }
  }, [isVisible, cleanupOrphanDriveFiles]);

  useEffect(() => {
    return () => {
      cleanupOrphanDriveFiles();
    };
  }, [cleanupOrphanDriveFiles]);

  useEffect(() => {
    if (mode !== "edit" || !assessment || !isVisible) return;

    setForm({
      title: assessment.title || "",
      description: assessment.description || "",
      type: normalizeAssessmentType(assessment.type),
      submissionType: normalizeSubmissionType(assessment.submissionType),
      totalMarks:
        assessment.totalMarks != null ? String(assessment.totalMarks) : "100",
      allowLateSubmission: Boolean(assessment.allowLateSubmission),
    });

    setDeadline(parseDateSafe(assessment.deadline) ?? getInitialDeadline());

    setAttachments(
      Array.isArray(assessment.attachments)
        ? assessment.attachments.map((att, index) => ({
            id: `init-${index}-${att.url || att.name}`,
            name: att.name || `Attachment ${index + 1}`,
            url: att.url,
            size: att.size,
            type: att.type,
          }))
        : [],
    );

    setLinks(
      Array.isArray(assessment.links)
        ? assessment.links.map((lnk) => ({
            title: lnk.title || lnk.url,
            url: lnk.url,
          }))
        : [],
    );
  }, [mode, assessment, isVisible]);

  const handleClose = useCallback(() => {
    if (isPending || isUploading) return;
    cleanupOrphanDriveFiles();
    onClose();
  }, [cleanupOrphanDriveFiles, isPending, isUploading, onClose]);

  const handleAddAttachments = useCallback((newItems: AttachmentItem[]) => {
    setAttachments((prev) => [...prev, ...newItems]);
  }, []);

  const handleRemoveAttachment = useCallback(
    (idx: number) => {
      if (isPending || isUploading) return;
      const target = attachments[idx];
      if (target?.driveFileId) {
        const driveId = target.driveFileId;
        unsavedDriveIdsRef.current.delete(driveId);
        void deleteFiles([driveId]).catch((err: unknown) => {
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

  const handleSubmit = useCallback(async () => {
    if (!form.title.trim() || isPending || isUploading || inFlightRef.current) {
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2:
          mode === "edit"
            ? "Reconnect to the internet before saving changes."
            : "Reconnect to the internet before publishing coursework.",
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
    let driveUploadCompleted = false;
    try {
      let finalAttachments: UploadedCourseworkAttachment[] = [];

      if (attachments.length > 0) {
        const filesNeedingUpload = attachments.filter(
          (a) => !a.url && a.localUri,
        );
        const alreadyUploaded = attachments.filter((a) => Boolean(a.url));

        let newUploaded: UploadedCourseworkAttachment[] = [];
        if (filesNeedingUpload.length > 0) {
          setIsUploading(true);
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
          const classworkFolder =
            form.title.trim() || assessment?.title || "Untitled Classwork";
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
            { folderPath },
          );

          for (const uploadedFile of uploaded) {
            if (uploadedFile.id) {
              unsavedDriveIdsRef.current.add(uploadedFile.id);
            }
          }

          setAttachments((prev) =>
            prev.map((item) => {
              const idx = filesNeedingUpload.findIndex(
                (file) => file.id === item.id,
              );
              const match = idx >= 0 ? uploaded[idx] : undefined;
              return match
                ? { ...item, url: match.url, driveFileId: match.id }
                : item;
            }),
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

      if (params.mode === "edit") {
        await params.onSubmit({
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
        unsavedDriveIdsRef.current.clear();
      } else {
        await params.onSubmit({
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          type: form.type,
          submissionType: form.submissionType,
          totalMarks: validTotalMarks,
          deadline: deadline.toISOString(),
          allowLateSubmission: form.allowLateSubmission,
          attachments: finalAttachments.length > 0 ? finalAttachments : undefined,
          links: links.length > 0 ? links : undefined,
        });
        unsavedDriveIdsRef.current.clear();

        setForm(DEFAULT_FORM_STATE);
        setAttachments([]);
        setLinks([]);
        setDeadline(getInitialDeadline());
      }
    } catch (err: unknown) {
      const isEarlyGuard =
        err instanceof Error &&
        (err.message === "Read-Only Mode" || err.message === "Offline");
      if (!isEarlyGuard) {
        Toast.show({
          type: "error",
          text1: mode === "edit" ? "Update Failed" : "Publish Failed",
          text2: extractApiErrorMessage(
            err,
            driveUploadCompleted
              ? mode === "edit"
                ? "Attachments uploaded, but changes could not be saved."
                : "Files uploaded, but coursework could not be saved."
              : mode === "edit"
                ? "Failed to upload attachments or update coursework."
                : "Failed to upload attachments or create coursework.",
          ),
        });
      }
    } finally {
      inFlightRef.current = false;
      setIsUploading(false);
    }
  }, [
    assessment?.title,
    attachments,
    courseTitle,
    deadline,
    ensureConnected,
    form,
    isOffline,
    isPending,
    isUploading,
    links,
    mode,
    params,
    uploadFiles,
  ]);

  const isFormValid =
    form.title.trim().length > 0 &&
    parseValidTotalMarks(form.totalMarks) !== null &&
    !isUploading;

  return {
    form,
    setForm,
    deadline,
    setDeadline,
    attachments,
    links,
    isUploading,
    uploadProgress,
    googleDrive,
    isFormValid,
    handleClose,
    handleSubmit,
    handleAddAttachments,
    handleRemoveAttachment,
    handleAddLink,
    handleRemoveLink,
  };
}
