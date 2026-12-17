import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Toast from "react-native-toast-message";
import * as DocumentPicker from "expo-document-picker";

import {
  AssessmentData,
  AssessmentSubmission,
  AssessmentAttachment,
} from "../types";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { extractGoogleDriveFileId } from "@/services/google-drive-service";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { UnsubmitAssessmentInput } from "@/services/hub-service";
import {
  MAX_SUBMISSION_ATTACHMENTS,
  MAX_SUBMISSION_LINKS,
  normalizeSafeClassworkUrl,
} from "../../classwork/classwork-logic";
import {
  SubmissionLink,
  SubmissionMethod,
  ActiveDrawerType,
  StudentSubmissionPayload,
  StagedSubmissionAttachment,
} from "./types";

interface UseStudentSubmissionFormProps {
  assessment: AssessmentData;
  mySub?: AssessmentSubmission;
  isSubmitting: boolean;
  readOnly?: boolean;
  onSubmit: (payload: StudentSubmissionPayload) => Promise<void> | void;
  onSyncDraft?: (payload: UnsubmitAssessmentInput) => Promise<void>;
  courseTitle?: string;
}

export function getGoogleDriveFileId(url: string): string | undefined {
  return extractGoogleDriveFileId(url);
}

export function useStudentSubmissionForm({
  assessment,
  mySub,
  isSubmitting,
  readOnly = false,
  onSubmit,
  onSyncDraft,
  courseTitle,
}: UseStudentSubmissionFormProps) {
  const isOfflineAssessment =
    assessment.submissionType === "HAND" ||
    assessment.submissionType === "OFFLINE";

  const allowOnline = !isOfflineAssessment;
  const allowOffline = isOfflineAssessment;

  const { isOffline } = useNetworkStatus();
  const googleDrive = useGoogleDrive({ enabled: !readOnly && allowOnline });
  const { ensureConnected, uploadFiles, deleteFiles, uploadProgress } =
    googleDrive;
  const inFlightRef = useRef(false);
  const removeLockRef = useRef(false);
  const unsavedDriveFileIdsRef = useRef<Set<string>>(new Set());
  const deleteFilesRef = useRef(deleteFiles);

  useEffect(() => {
    deleteFilesRef.current = deleteFiles;
  }, [deleteFiles]);

  useEffect(() => {
    const unsavedIds = unsavedDriveFileIdsRef.current;
    return () => {
      const orphanIds = Array.from(unsavedIds);
      if (orphanIds.length > 0) {
        unsavedIds.clear();
        void deleteFilesRef.current(orphanIds).catch(() => {});
      }
    };
  }, []);

  const initialMethod: SubmissionMethod =
    allowOffline && !allowOnline
      ? "OFFLINE"
      : allowOnline && !allowOffline
      ? "ONLINE"
      : mySub?.status === "HAND_SUBMISSION"
      ? "OFFLINE"
      : "ONLINE";

  const [submissionMethod, setSubmissionMethodRaw] = useState<SubmissionMethod>(initialMethod);

  const setSubmissionMethod = useCallback(
    (next: SubmissionMethod) => {
      if (readOnly) return;
      if (next === "ONLINE" && !allowOnline) return;
      if (next === "OFFLINE" && !allowOffline) return;
      setSubmissionMethodRaw(next);
    },
    [allowOnline, allowOffline, readOnly]
  );

  const [files, setFiles] = useState<StagedSubmissionAttachment[]>([]);
  const [links, setLinks] = useState<SubmissionLink[]>([]);
  const [noteContent, setNoteContent] = useState("");

  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawerType>(null);
  const [tempLinkUrl, setTempLinkUrl] = useState("");
  const [tempLinkTitle, setTempLinkTitle] = useState("");
  const [tempNoteText, setTempNoteText] = useState("");
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [removingFileIndex, setRemovingFileIndex] = useState<number | null>(null);

  useEffect(() => {
    if (mySub) {
      if (mySub.status === "HAND_SUBMISSION" && allowOffline) {
        setSubmissionMethodRaw("OFFLINE");
      } else if (allowOnline) {
        setSubmissionMethodRaw("ONLINE");
      }

      if (Array.isArray(mySub.attachments) && mySub.attachments.length > 0) {
        setFiles(
          mySub.attachments.map((attachment) => ({
            ...attachment,
            driveFileId: getGoogleDriveFileId(attachment.url),
          }))
        );
      } else {
        setFiles([]);
      }

      const subLinks = mySub.links;
      if (Array.isArray(subLinks) && subLinks.length > 0) {
        setLinks(
          subLinks.map((lnk) => ({
            title: lnk.title || lnk.url,
            url: lnk.url,
          })),
        );
      } else if (mySub.submittedUrl) {
        setLinks([{ title: "Submitted Link", url: mySub.submittedUrl }]);
      } else {
        setLinks([]);
      }

      setNoteContent(mySub.content || "");
    } else {
      setFiles([]);
      setLinks([]);
      setNoteContent("");
      if (allowOffline && !allowOnline) {
        setSubmissionMethodRaw("OFFLINE");
      } else if (allowOnline && !allowOffline) {
        setSubmissionMethodRaw("ONLINE");
      }
    }
  }, [assessment.id, mySub, allowOffline, allowOnline]);

  const handlePickFiles = useCallback(async () => {
    if (readOnly || isUploadingFiles || isSubmitting) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      if (files.length + res.assets.length > MAX_SUBMISSION_ATTACHMENTS) {
        Toast.show({
          type: "error",
          text1: `Maximum ${MAX_SUBMISSION_ATTACHMENTS} files`,
          text2: `You can attach up to ${MAX_SUBMISSION_ATTACHMENTS} files to a submission.`,
        });
        return;
      }

      const newStaged: StagedSubmissionAttachment[] = res.assets.map((asset) => {
        const ext = asset.name.split(".").pop()?.toLowerCase();
        return {
          name: asset.name,
          localUri: asset.uri,
          size: asset.size || undefined,
          mimeType: asset.mimeType || undefined,
          type: ext || "file",
        };
      });

      setFiles((prev) => [...prev, ...newStaged]);
      Toast.show({ type: "success", text1: "Files Attached Successfully!" });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Pick Error",
        text2: extractApiErrorMessage(err, "Failed to select file"),
      });
    }
    }, [files.length, isSubmitting, isUploadingFiles, readOnly]);

  const syncDraftChanges = useCallback(
    async (
      nextFiles: StagedSubmissionAttachment[],
      nextLinks: SubmissionLink[],
      nextNote: string,
    ) => {
      if (mySub?.status !== "UNSUBMITTED" || !onSyncDraft) return;
      const remainingUploaded = nextFiles
        .filter((file) => Boolean(file.url))
        .map((file) => ({
          name: file.name,
          url: file.url!,
          size: file.size,
          type: file.type,
        }));
      const hasRemainingUploaded = remainingUploaded.length > 0;
      const hasRemainingLinks = nextLinks.length > 0;
      const trimmedNote = nextNote.trim();
      const hasRemainingNote = Boolean(trimmedNote);

      if (!hasRemainingUploaded && !hasRemainingLinks && !hasRemainingNote) {
        await onSyncDraft({ clearWork: true });
        return;
      }

      await onSyncDraft({
        attachments: remainingUploaded,
        links: nextLinks,
        submittedUrl: hasRemainingLinks ? nextLinks[0].url : "",
        content: hasRemainingNote ? trimmedNote : null,
      });
    },
    [mySub?.status, onSyncDraft],
  );

  const handleRemoveFile = useCallback(
    async (idx: number) => {
      if (
        readOnly ||
        removeLockRef.current ||
        isUploadingFiles ||
        isSubmitting
      ) {
        return;
      }

      const target = files[idx];
      if (!target) return;

      const driveId =
        target.driveFileId ||
        (target.url ? getGoogleDriveFileId(target.url) : undefined);

      if (driveId && isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: "Reconnect to delete uploaded files from Google Drive.",
        });
        return;
      }

      removeLockRef.current = true;
      setRemovingFileIndex(idx);
      let driveDeleteError: string | null = null;
      try {
        const nextFiles = files.filter((_, i) => i !== idx);
        if (mySub?.status === "UNSUBMITTED" && onSyncDraft) {
          try {
            await syncDraftChanges(nextFiles, links, noteContent);
          } catch (syncErr: unknown) {
            Toast.show({
              type: "error",
              text1: "Draft Sync Failed",
              text2: extractApiErrorMessage(
                syncErr,
                "Could not update submission draft. Try again.",
              ),
            });
            return;
          }
        }

        setFiles(nextFiles);
        if (driveId) {
          unsavedDriveFileIdsRef.current.delete(driveId);
          try {
            await deleteFiles([driveId]);
          } catch (err: unknown) {
            driveDeleteError = extractApiErrorMessage(
              err,
              "Could not delete file from Google Drive.",
            );
          }
        }

        if (driveDeleteError) {
          Toast.show({
            type: "info",
            text1: "Removed from submission",
            text2: `${driveDeleteError} Please check your Google Drive if needed.`,
          });
        } else if (driveId) {
          Toast.show({
            type: "success",
            text1: "File deleted from Google Drive",
          });
        } else {
          Toast.show({
            type: "info",
            text1: "Attachment removed",
          });
        }
      } finally {
        removeLockRef.current = false;
        setRemovingFileIndex(null);
      }
    },
    [
      readOnly,
      isUploadingFiles,
      isSubmitting,
      files,
      isOffline,
      deleteFiles,
      mySub?.status,
      onSyncDraft,
      syncDraftChanges,
      links,
      noteContent,
    ],
  );

  const handleRemoveLink = useCallback(
    async (idx: number) => {
      if (readOnly || isUploadingFiles || isSubmitting) return;
      const previousLinks = links;
      const nextLinks = links.filter((_, i) => i !== idx);
      setLinks(nextLinks);
      if (mySub?.status === "UNSUBMITTED" && onSyncDraft) {
        try {
          await syncDraftChanges(files, nextLinks, noteContent);
        } catch (err: unknown) {
          setLinks(previousLinks);
          Toast.show({
            type: "error",
            text1: "Draft Sync Failed",
            text2: extractApiErrorMessage(err, "Could not update submission draft."),
          });
        }
      }
    },
    [
      readOnly,
      isUploadingFiles,
      isSubmitting,
      links,
      mySub?.status,
      onSyncDraft,
      syncDraftChanges,
      files,
      noteContent,
    ],
  );

  const handleRemoveNote = useCallback(async () => {
    if (readOnly || isUploadingFiles || isSubmitting) return;
    const previousNote = noteContent;
    setNoteContent("");
    if (mySub?.status === "UNSUBMITTED" && onSyncDraft) {
      try {
        await syncDraftChanges(files, links, "");
      } catch (err: unknown) {
        setNoteContent(previousNote);
        Toast.show({
          type: "error",
          text1: "Draft Sync Failed",
          text2: extractApiErrorMessage(err, "Could not update submission draft."),
        });
      }
    }
  }, [
    readOnly,
    isUploadingFiles,
    isSubmitting,
    noteContent,
    mySub?.status,
    onSyncDraft,
    syncDraftChanges,
    files,
    links,
  ]);

  const handleSaveLink = useCallback(() => {
    if (links.length >= MAX_SUBMISSION_LINKS) {
      Toast.show({
        type: "error",
        text1: `Maximum ${MAX_SUBMISSION_LINKS} links`,
        text2: `You can attach up to ${MAX_SUBMISSION_LINKS} links to a submission.`,
      });
      return;
    }

    const safeUrl = normalizeSafeClassworkUrl(tempLinkUrl);
    if (!safeUrl) {
      Toast.show({
        type: "error",
        text1: "Invalid Link",
        text2: "Please enter a valid http:// or https:// URL.",
      });
      return;
    }

    setLinks((prev) => [
      ...prev,
      {
        title: tempLinkTitle.trim() || safeUrl,
        url: safeUrl,
      },
    ]);
    setTempLinkUrl("");
    setTempLinkTitle("");
    setActiveDrawer(null);
  }, [links.length, tempLinkUrl, tempLinkTitle]);

  const handleSaveNote = useCallback(() => {
    setNoteContent(tempNoteText.trim());
    setActiveDrawer(null);
  }, [tempNoteText]);

  const handleOpenTextDrawer = useCallback(() => {
    setTempNoteText(noteContent);
    setActiveDrawer((prev) => (prev === "TEXT" ? null : "TEXT"));
  }, [noteContent]);

  const isOverdue = useMemo(() => {
    return Boolean(
      assessment.deadline &&
        new Date().getTime() > new Date(assessment.deadline).getTime()
    );
  }, [assessment.deadline]);

  const allowLate = Boolean(assessment.allowLateSubmission);
  const isNotPublished = Boolean(
    assessment.status && assessment.status !== "PUBLISHED"
  );
  const isGraded = Boolean(
    mySub && ((mySub.marks !== null && mySub.marks !== undefined) || mySub.status === "GRADED")
  );
  const isClosed = (isOverdue && !allowLate) || isNotPublished;
  const isLateActive = isOverdue && allowLate && !isNotPublished;

  const handleFormSubmit = useCallback(async () => {
    if (isSubmitting || isUploadingFiles || inFlightRef.current) return;

    if (readOnly) {
      Toast.show({
        type: "error",
        text1: "Read-Only Mode",
        text2: "Submissions cannot be changed right now.",
      });
      return;
    }

    if (isGraded) {
      Toast.show({
        type: "error",
        text1: "Already Graded",
        text2: "Graded submissions can no longer be modified.",
      });
      return;
    }

    if (isClosed) {
      Toast.show({
        type: "error",
        text1: "Submissions Closed",
        text2: isNotPublished
          ? "Submissions are only accepted while coursework is published."
          : "The deadline for this coursework has passed and late submissions are not allowed.",
      });
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Reconnect to the internet before submitting coursework.",
      });
      return;
    }

    const isLate = isOverdue;

    if (submissionMethod === "OFFLINE") {
      inFlightRef.current = true;
      try {
        await onSubmit({
          status: "HAND_SUBMISSION",
          isLate,
        });
      } catch {
        // Error toast already surfaced by handleStudentSubmit.
      } finally {
        inFlightRef.current = false;
      }
      return;
    }

    inFlightRef.current = true;
    setIsUploadingFiles(true);
    let driveUploadCompleted = false;
    try {
      const finalAttachments: AssessmentAttachment[] = [];
      const pendingUploads: StagedSubmissionAttachment[] = [];

      for (const f of files) {
        if (f.url) {
          finalAttachments.push({
            name: f.name,
            url: f.url,
            size: f.size,
            type: f.type,
          });
        } else if (f.localUri) {
          pendingUploads.push(f);
        }
      }

      if (pendingUploads.length > 0) {
        const connected = await ensureConnected();
        if (!connected) {
          Toast.show({
            type: "error",
            text1: "Google Drive Required",
            text2: "Please connect Google Drive to upload your submission.",
          });
          return;
        }
        const courseFolder = courseTitle || "Course Hub";
        const classworkFolder = assessment.title || "Untitled Classwork";
        const folderPath = [
          "SMUCT UniCompanion - Course Hub",
          courseFolder,
          "Classwork",
          classworkFolder,
        ];
        const uploaded = await uploadFiles(
          pendingUploads.map((item) => ({
            uri: item.localUri!,
            name: item.name,
            mimeType: item.mimeType,
            size: item.size,
          })),
          { folderPath }
        );

        for (const uploadedFile of uploaded) {
          if (uploadedFile.id) {
            unsavedDriveFileIdsRef.current.add(uploadedFile.id);
          }
        }

        for (const [index, u] of uploaded.entries()) {
          finalAttachments.push({
            name: u.name,
            url: u.url,
            size: u.size,
            type: pendingUploads[index]?.type || u.type,
          });
        }

        setFiles((previous) =>
          previous.map((file) => {
            if (!file.url && file.localUri) {
              const index = pendingUploads.findIndex(
                (pending) => pending.localUri === file.localUri,
              );
              const uploadedFile = index >= 0 ? uploaded[index] : undefined;
              return uploadedFile
                ? {
                    ...file,
                    url: uploadedFile.url,
                    driveFileId: uploadedFile.id,
                    localUri: undefined,
                  }
                : file;
            }
            return file;
          }),
        );
      }

      driveUploadCompleted = true;
      await onSubmit({
        submittedUrl: links.length > 0 ? links[0].url : undefined,
        content: noteContent || undefined,
        attachments: finalAttachments.length > 0 ? finalAttachments : undefined,
        links: links.length > 0 ? links : undefined,
        status: "SUBMITTED",
        isLate,
      });
      unsavedDriveFileIdsRef.current.clear();
    } catch (err: unknown) {
      if (!driveUploadCompleted) {
        Toast.show({
          type: "error",
          text1: "Upload Failed",
          text2: extractApiErrorMessage(err, "Failed to upload files. Please try again."),
        });
      }
    } finally {
      inFlightRef.current = false;
      setIsUploadingFiles(false);
    }
  }, [
    isSubmitting,
    isUploadingFiles,
    readOnly,
    isGraded,
    isClosed,
    isNotPublished,
    isOffline,
    isOverdue,
    submissionMethod,
    links,
    noteContent,
    files,
    assessment.title,
    courseTitle,
    onSubmit,
    ensureConnected,
    uploadFiles,
  ]);

  const isOnlineEmpty = useMemo(() => {
    return (
      submissionMethod === "ONLINE" &&
      files.length === 0 &&
      links.length === 0 &&
      !noteContent.trim()
    );
  }, [submissionMethod, files.length, links.length, noteContent]);

  const isSubmitDisabled =
    readOnly ||
    isGraded ||
    isClosed ||
    isSubmitting ||
    isUploadingFiles ||
    isOnlineEmpty;

  return {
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
    allowLate,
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
  };
}
