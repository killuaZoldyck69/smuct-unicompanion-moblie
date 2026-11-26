import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Toast from "react-native-toast-message";
import * as DocumentPicker from "expo-document-picker";

import {
  AssessmentData,
  AssessmentSubmission,
  AssessmentAttachment,
} from "../types";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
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
  onSubmit: (payload: StudentSubmissionPayload) => void;
  courseTitle?: string;
}

function getGoogleDriveFileId(url: string): string | undefined {
  const pathMatch = url.match(/\/(?:file|document|spreadsheets|presentation)\/d\/([^/]+)/);
  if (pathMatch?.[1]) return pathMatch[1];
  try {
    return new URL(url).searchParams.get("id") || undefined;
  } catch {
    return undefined;
  }
}

export function useStudentSubmissionForm({
  assessment,
  mySub,
  isSubmitting,
  readOnly = false,
  onSubmit,
  courseTitle,
}: UseStudentSubmissionFormProps) {
  const { isOffline } = useNetworkStatus();
  const { ensureConnected, uploadFiles } = useGoogleDrive();
  const inFlightRef = useRef(false);

  const isOfflineAssessment =
    assessment.submissionType === "HAND" ||
    assessment.submissionType === "OFFLINE";

  const allowOnline = !isOfflineAssessment;
  const allowOffline = isOfflineAssessment;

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

      const subLinks = (mySub as AssessmentSubmission & { links?: SubmissionLink[] }).links;
      if (Array.isArray(subLinks) && subLinks.length > 0) {
        setLinks(subLinks);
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
    if (readOnly) return;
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
  }, [files.length, readOnly]);

  const handleRemoveFile = useCallback((idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleRemoveLink = useCallback((idx: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleRemoveNote = useCallback(() => {
    setNoteContent("");
  }, []);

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
      onSubmit({
        status: "HAND_SUBMISSION",
        isLate,
      });
      return;
    }

    inFlightRef.current = true;
    setIsUploadingFiles(true);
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
          }),
        );
      }

      onSubmit({
        submittedUrl: links.length > 0 ? links[0].url : undefined,
        content: noteContent || undefined,
        attachments: finalAttachments.length > 0 ? finalAttachments : undefined,
        links: links.length > 0 ? links : undefined,
        status: "SUBMITTED",
        isLate,
      });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Upload Failed",
        text2: extractApiErrorMessage(err, "Failed to upload files. Please try again."),
      });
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
