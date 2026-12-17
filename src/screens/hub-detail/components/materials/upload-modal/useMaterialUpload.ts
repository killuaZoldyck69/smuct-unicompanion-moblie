import { useCallback, useEffect, useRef, useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import Toast from "react-native-toast-message";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import {
  MAX_MATERIAL_ATTACHMENTS,
  MAX_RESOURCE_FILE_SIZE_BYTES,
} from "../materials-logic";
import type {
  CreateMaterialPayload,
  MaterialAttachment,
  MaterialLink,
  MaterialSectionTab,
} from "../types";
import type { StagedMaterialAttachment } from "./types";

interface UseMaterialUploadParams {
  isVisible: boolean;
  isPending: boolean;
  canManage: boolean;
  initialTab: MaterialSectionTab;
  courseTitle?: string;
  onClose: () => void;
  onSubmit: (payload: CreateMaterialPayload) => Promise<void> | void;
}

export function useMaterialUpload({
  isVisible,
  isPending,
  canManage,
  initialTab,
  courseTitle,
  onClose,
  onSubmit,
}: UseMaterialUploadParams) {
  const googleDrive = useGoogleDrive({ enabled: isVisible });
  const { isOffline } = useNetworkStatus();
  const submitInFlightRef = useRef(false);
  const unsavedDriveIdsRef = useRef<Set<string>>(new Set());
  const deleteFilesRef = useRef(googleDrive.deleteFiles);
  deleteFilesRef.current = googleDrive.deleteFiles;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isStudentNote, setIsStudentNote] = useState(
    !canManage || initialTab === "STUDENT_NOTES",
  );
  const [attachedFiles, setAttachedFiles] = useState<
    StagedMaterialAttachment[]
  >([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(
    null,
  );
  const [links, setLinks] = useState<MaterialLink[]>([]);
  const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
  const [tempLinkUrl, setTempLinkUrl] = useState("");
  const [tempLinkTitle, setTempLinkTitle] = useState("");
  const [linkUrlError, setLinkUrlError] = useState<string | null>(null);

  const cleanupUnsavedDriveFiles = useCallback(() => {
    const orphanIds = Array.from(unsavedDriveIdsRef.current);
    unsavedDriveIdsRef.current.clear();
    if (orphanIds.length > 0) {
      void deleteFilesRef.current(orphanIds).catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isVisible) {
      setIsStudentNote(!canManage || initialTab === "STUDENT_NOTES");
      setTitle("");
      setDescription("");
      setAttachedFiles([]);
      setLinks([]);
      setIsLinkDrawerOpen(false);
      setTempLinkUrl("");
      setTempLinkTitle("");
      setLinkUrlError(null);
      setUploadProgressText(null);
    } else {
      cleanupUnsavedDriveFiles();
    }
  }, [isVisible, canManage, initialTab, cleanupUnsavedDriveFiles]);

  useEffect(() => {
    return () => {
      cleanupUnsavedDriveFiles();
    };
  }, [cleanupUnsavedDriveFiles]);

  const handleClose = useCallback(() => {
    if (isPending || isUploadingFiles) return;
    cleanupUnsavedDriveFiles();
    onClose();
  }, [cleanupUnsavedDriveFiles, isPending, isUploadingFiles, onClose]);

  // Keep files local until the material is submitted.
  const handlePickFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) return;

      if (
        attachedFiles.length + res.assets.length >
        MAX_MATERIAL_ATTACHMENTS
      ) {
        Toast.show({
          type: "error",
          text1: `Maximum ${MAX_MATERIAL_ATTACHMENTS} files`,
          text2: `You can attach at most ${MAX_MATERIAL_ATTACHMENTS} files per material.`,
          visibilityTime: 3500,
        });
        return;
      }

      const newItems: StagedMaterialAttachment[] = res.assets.map((asset) => {
        const ext = asset.name.split(".").pop()?.toLowerCase();
        return {
          id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          localUri: asset.uri,
          name: asset.name,
          size: asset.size || undefined,
          type: ext || "file",
          mimeType: asset.mimeType || undefined,
        };
      });

      setAttachedFiles((prev) => [...prev, ...newItems]);
      Toast.show({
        type: "success",
        text1: `${newItems.length} File${newItems.length > 1 ? "s" : ""} Attached`,
        text2: "Added to your upload attachments.",
        visibilityTime: 3000,
      });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "File Selection Incomplete",
        text2:
          err instanceof Error
            ? err.message
            : "Failed to select document or file.",
        visibilityTime: 3500,
      });
    }
  };

  const handleRemoveFile = (idx: number) => {
    const file = attachedFiles[idx];
    if (file?.driveFileId) {
      unsavedDriveIdsRef.current.delete(file.driveFileId);
      googleDrive.deleteFiles([file.driveFileId]).catch((err) => {
        Toast.show({
          type: "error",
          text1: "Drive Sync Notice",
          text2:
            err instanceof Error
              ? err.message
              : "Temporary file could not be cleaned from storage.",
          visibilityTime: 3500,
        });
      });
    }
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRemoveLink = (idx: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (submitInFlightRef.current || isPending || isUploadingFiles) {
      return;
    }
    if (!title.trim()) {
      Toast.show({
        type: "error",
        text1: "Material Title Required",
        text2: "Please enter a clear, descriptive title before publishing.",
        visibilityTime: 3500,
      });
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Connect to the internet before uploading or publishing.",
        visibilityTime: 3500,
      });
      return;
    }

    submitInFlightRef.current = true;
    let driveUploadCompleted = false;
    try {
      let finalAttachments: MaterialAttachment[] = [];

      if (attachedFiles.length > 0) {
        const filesNeedingUpload = attachedFiles.filter((f) => !f.uploadedUrl);
        const alreadyUploaded = attachedFiles.filter((f) =>
          Boolean(f.uploadedUrl),
        );

        let newUploadedResults: MaterialAttachment[] = [];
        if (filesNeedingUpload.length > 0) {
          setIsUploadingFiles(true);
          try {
            const connected = await googleDrive.ensureConnected();
            if (!connected) return;
            setUploadProgressText(
              `Uploading ${filesNeedingUpload.length} file${filesNeedingUpload.length > 1 ? "s" : ""} to Google Drive...`,
            );
            const courseFolder = courseTitle || "Course Hub";
            const subFolder = isStudentNote
              ? "Student Resources"
              : "Course Materials";
            const folderPath = [
              "SMUCT UniCompanion - Course Hub",
              courseFolder,
              "Materials",
              subFolder,
            ];
            const uploadedDrive = await googleDrive.uploadFiles(
              filesNeedingUpload.map((f) => ({
                uri: f.localUri,
                name: f.name,
                mimeType: f.mimeType,
                size: f.size,
              })),
              {
                folderPath,
                onProgressUpdate: (progress) => setUploadProgressText(progress),
              },
            );

            for (const uploadedItem of uploadedDrive) {
              if (uploadedItem.id) {
                unsavedDriveIdsRef.current.add(uploadedItem.id);
              }
            }

            const driveFilesById = new Map(
              filesNeedingUpload.map((file, idx) => [file.id, uploadedDrive[idx]]),
            );
            setAttachedFiles((prev) =>
              prev.map((item) => {
                const uploaded = driveFilesById.get(item.id);
                return uploaded
                  ? {
                      ...item,
                      uploadedUrl: uploaded.url,
                      driveFileId: uploaded.id,
                    }
                  : item;
              }),
            );

            newUploadedResults = uploadedDrive.map((uploaded, idx) => ({
              name: uploaded.name,
              url: uploaded.url,
              size: uploaded.size,
              type:
                filesNeedingUpload[idx]?.name.split(".").pop()?.toLowerCase() ||
                uploaded.type,
            }));
          } finally {
            setIsUploadingFiles(false);
          }
        }

        finalAttachments = [
          ...alreadyUploaded.map((f) => ({
            name: f.name,
            url: f.uploadedUrl!,
            size: f.size,
            type: f.type,
          })),
          ...newUploadedResults,
        ];
      }

      const primaryUrl =
        links[0]?.url || finalAttachments[0]?.url || "https://drive.google.com";

      const totalBytes = Math.min(
        MAX_RESOURCE_FILE_SIZE_BYTES,
        Math.round(
          finalAttachments.reduce((acc, a) => acc + (a.size || 0), 0),
        ),
      );
      const derivedType =
        finalAttachments.length === 1
          ? finalAttachments[0].type
          : finalAttachments.length > 1
          ? "multi"
          : links.length > 0
          ? "link"
          : undefined;

      driveUploadCompleted = true;
      setUploadProgressText("Publishing material...");
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        driveUrl: primaryUrl,
        fileType: derivedType,
        fileSize: totalBytes > 0 ? totalBytes : undefined,
        isStudentNote: canManage ? isStudentNote : true,
        attachments: finalAttachments.length > 0 ? finalAttachments : undefined,
        links: links.length > 0 ? links : undefined,
      });
      unsavedDriveIdsRef.current.clear();
    } catch (err: unknown) {
      if (!driveUploadCompleted) {
        Toast.show({
          type: "error",
          text1: "Upload Failed",
          text2: extractApiErrorMessage(
            err,
            "Unable to upload files to Google Drive. Please try again.",
          ),
          visibilityTime: 4000,
        });
      }
    } finally {
      submitInFlightRef.current = false;
      setUploadProgressText(null);
    }
  };

  return {
    googleDrive,
    title,
    setTitle,
    description,
    setDescription,
    isStudentNote,
    setIsStudentNote,
    attachedFiles,
    isUploadingFiles,
    uploadProgressText,
    uploadProgress: googleDrive.uploadProgress,
    links,
    setLinks,
    isLinkDrawerOpen,
    setIsLinkDrawerOpen,
    tempLinkUrl,
    setTempLinkUrl,
    tempLinkTitle,
    setTempLinkTitle,
    linkUrlError,
    setLinkUrlError,
    totalAttached: attachedFiles.length + links.length,
    handleClose,
    handlePickFiles,
    handleRemoveFile,
    handleRemoveLink,
    handleSubmit,
  };
}
