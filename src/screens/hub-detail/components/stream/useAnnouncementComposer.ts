import { useCallback, useEffect, useRef, useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import Toast from "react-native-toast-message";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import type { AttachmentItem, HubAnnouncementItem } from "@/features/hubs/types";
import {
  extractPlainTextFromHtml,
  MAX_ANNOUNCEMENT_ATTACHMENTS,
  MAX_ANNOUNCEMENT_PLAIN_LENGTH,
  normalizeSafeStreamUrl,
} from "./stream-logic";
import {
  sanitizeAnnouncementHtml,
  type StagedAnnouncementAttachment,
} from "./create-announcement.constants";

interface UseAnnouncementComposerParams {
  isVisible: boolean;
  isPending: boolean;
  initialData?: HubAnnouncementItem | null;
  courseTitle?: string;
  onSubmit: (payload: {
    content: string;
    attachedLinkUrl?: string | null;
    attachedLinkTitle?: string | null;
    attachments?: AttachmentItem[] | null;
    links?: { title: string; url: string }[] | null;
  }) => Promise<void> | void;
}

export function useAnnouncementComposer({
  isVisible,
  isPending,
  initialData,
  courseTitle,
  onSubmit,
}: UseAnnouncementComposerParams) {
  const googleDrive = useGoogleDrive({ enabled: isVisible });
  const { ensureConnected, uploadFiles, deleteFiles, uploadProgress } =
    googleDrive;
  const { isOffline } = useNetworkStatus();
  const submitInFlightRef = useRef(false);
  const unsavedDriveIdsRef = useRef<Set<string>>(new Set());
  const deleteFilesRef = useRef(deleteFiles);
  deleteFilesRef.current = deleteFiles;
  const [content, setContent] = useState("");
  const [plainTextContent, setPlainTextContent] = useState("");
  const [contentLength, setContentLength] = useState(0);
  const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [tempLinkUrl, setTempLinkUrl] = useState("");
  const [tempLinkTitle, setTempLinkTitle] = useState("");
  const [linkUrlError, setLinkUrlError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<
    StagedAnnouncementAttachment[]
  >([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);

  const isEditing = Boolean(initialData);

  useEffect(() => {
    if (initialData) {
      const initialContent = sanitizeAnnouncementHtml(
        String(initialData.content || ""),
      );
      setContent(initialContent);
      const initialPlainText = extractPlainTextFromHtml(
        String(initialData.content || ""),
        { preserveLineBreaks: true },
      );
      setPlainTextContent(initialPlainText);
      setContentLength(initialPlainText.length);
      const u = initialData.attachedLinkUrl || "";
      const t = initialData.attachedLinkTitle || "";
      setLinkUrl(u);
      setLinkTitle(t);
      setTempLinkUrl(u);
      setTempLinkTitle(t);
      setIsLinkDrawerOpen(false);
      setAttachments(
        Array.isArray(initialData.attachments)
          ? initialData.attachments.map((a: AttachmentItem, i: number) => ({
              id: `init-${i}-${a.url || a.name}`,
              name: a.name || `Attachment ${i + 1}`,
              url: a.url,
              size: a.size,
              type: a.type,
            }))
          : [],
      );
    } else {
      setContent("");
      setPlainTextContent("");
      setContentLength(0);
      setLinkUrl("");
      setLinkTitle("");
      setTempLinkUrl("");
      setTempLinkTitle("");
      setIsLinkDrawerOpen(false);
      setAttachments([]);
    }
  }, [initialData, isVisible]);

  const handleEditorChange = (html: string, plainText: string) => {
    setContent(html);
    setPlainTextContent(plainText);
    setContentLength(plainText.trim().length);
  };

  const handleApplyTag = (prefix: string) => {
    const tag = prefix.trim();
    if (!plainTextContent.trim()) {
      handleEditorChange(`<p><strong>${tag}</strong></p>`, tag);
    } else if (!plainTextContent.includes(tag)) {
      handleEditorChange(
        `<p><strong>${tag}</strong></p>${content}`,
        `${tag}\n${plainTextContent}`,
      );
    }
  };

  const handleOpenLinkDrawer = () => {
    setTempLinkUrl(linkUrl);
    setTempLinkTitle(linkTitle);
    setLinkUrlError(null);
    setIsLinkDrawerOpen(true);
  };

  const handleCancelLink = () => {
    setIsLinkDrawerOpen(false);
    setLinkUrlError(null);
    setTempLinkUrl(linkUrl);
    setTempLinkTitle(linkTitle);
  };

  const handleRemoveLink = () => {
    setLinkUrl("");
    setLinkTitle("");
    setTempLinkUrl("");
    setTempLinkTitle("");
    setLinkUrlError(null);
    setIsLinkDrawerOpen(false);
  };

  // Keep files local until the announcement is submitted.
  const handlePickFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      if (attachments.length + res.assets.length > MAX_ANNOUNCEMENT_ATTACHMENTS) {
        Toast.show({
          type: "error",
          text1: `Maximum ${MAX_ANNOUNCEMENT_ATTACHMENTS} files`,
          text2: `You can attach at most ${MAX_ANNOUNCEMENT_ATTACHMENTS} files to an announcement.`,
        });
        return;
      }

      const newItems: StagedAnnouncementAttachment[] = res.assets.map((asset) => {
        const ext = asset.name.split(".").pop()?.toLowerCase();
        return {
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          localUri: asset.uri,
          name: asset.name,
          size: asset.size || undefined,
          type: ext || asset.mimeType || "file",
          mimeType: asset.mimeType || undefined,
        };
      });

      setAttachments((prev) => [...prev, ...newItems]);
      Toast.show({ type: "success", text1: "Files Attached" });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Selection Failed",
        text2: err instanceof Error ? err.message : "Failed to pick file",
      });
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    const item = attachments[idx];
    if (item?.driveFileId) {
      unsavedDriveIdsRef.current.delete(item.driveFileId);
      deleteFiles([item.driveFileId]).catch((err) => {
        Toast.show({
          type: "error",
          text1: "Drive File Not Removed",
          text2:
            err instanceof Error ? err.message : "Could not remove the file.",
        });
      });
    }
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const cleanupUnsavedDriveFiles = useCallback(() => {
    const orphanIds = Array.from(unsavedDriveIdsRef.current);
    unsavedDriveIdsRef.current.clear();
    if (orphanIds.length > 0) {
      void deleteFilesRef.current(orphanIds).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!isVisible) {
      cleanupUnsavedDriveFiles();
    }
  }, [isVisible, cleanupUnsavedDriveFiles]);

  useEffect(() => {
    return () => {
      cleanupUnsavedDriveFiles();
    };
  }, [cleanupUnsavedDriveFiles]);

  const handleSubmit = async () => {
    if (
      submitInFlightRef.current ||
      !plainTextContent.trim() ||
      contentLength > MAX_ANNOUNCEMENT_PLAIN_LENGTH ||
      isPending ||
      isUploadingFiles
    ) {
      return;
    }

    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Check your internet connection before publishing.",
      });
      return;
    }

    const normalizedLink = linkUrl.trim()
      ? normalizeSafeStreamUrl(linkUrl)
      : null;
    if (linkUrl.trim() && !normalizedLink) {
      Toast.show({
        type: "error",
        text1: "Invalid Link URL",
        text2: "Please fix or remove the reference link before publishing.",
      });
      return;
    }

    submitInFlightRef.current = true;
    let driveUploadedSuccessfully = false;
    try {
      let finalAttachments: AttachmentItem[] = [];

      if (attachments.length > 0) {
        const filesNeedingUpload = attachments.filter(
          (a) => !a.url && a.localUri,
        );
        const alreadyUploaded = attachments.filter((a) => Boolean(a.url));

        let newUploaded: AttachmentItem[] = [];
        if (filesNeedingUpload.length > 0) {
          setIsUploadingFiles(true);
          try {
            const connected = await ensureConnected();
            if (!connected) return;
            const courseFolder = courseTitle || "Course Hub";
            const folderPath = [
              "SMUCT UniCompanion - Course Hub",
              courseFolder,
              "Stream",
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

            for (const uploadedItem of uploaded) {
              if (uploadedItem.id) {
                unsavedDriveIdsRef.current.add(uploadedItem.id);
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
          } finally {
            setIsUploadingFiles(false);
          }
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

      driveUploadedSuccessfully = true;
      await onSubmit({
        content: sanitizeAnnouncementHtml(content).trim(),
        attachedLinkUrl: isEditing
          ? normalizedLink
          : normalizedLink || undefined,
        attachedLinkTitle: isEditing
          ? linkTitle.trim() || null
          : linkTitle.trim() || undefined,
        attachments: isEditing
          ? finalAttachments.length > 0
            ? finalAttachments
            : null
          : finalAttachments.length > 0
            ? finalAttachments
            : undefined,
      });
      unsavedDriveIdsRef.current.clear();
    } catch (err: unknown) {
      // StreamTab shows API mutation toasts when mutateAsync rejects; only toast Drive failures here.
      if (!driveUploadedSuccessfully) {
        Toast.show({
          type: "error",
          text1: "Upload Failed",
          text2: extractApiErrorMessage(
            err,
            "Failed to upload attachments. Please try again.",
          ),
        });
      }
    } finally {
      submitInFlightRef.current = false;
    }
  };

  const canSubmit =
    plainTextContent.trim().length > 0 &&
    contentLength <= MAX_ANNOUNCEMENT_PLAIN_LENGTH &&
    !isUploadingFiles;

  return {
    content,
    plainTextContent,
    contentLength,
    setContentLength,
    isLinkDrawerOpen,
    setIsLinkDrawerOpen,
    linkUrl,
    setLinkUrl,
    linkTitle,
    setLinkTitle,
    tempLinkUrl,
    setTempLinkUrl,
    tempLinkTitle,
    setTempLinkTitle,
    linkUrlError,
    setLinkUrlError,
    attachments,
    isUploadingFiles,
    uploadProgress,
    googleDrive,
    isEditing,
    canSubmit,
    handleEditorChange,
    handleApplyTag,
    handleOpenLinkDrawer,
    handleCancelLink,
    handleRemoveLink,
    handlePickFiles,
    handleRemoveAttachment,
    cleanupUnsavedDriveFiles,
    handleSubmit,
  };
}
