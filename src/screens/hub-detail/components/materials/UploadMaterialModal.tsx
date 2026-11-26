import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import * as DocumentPicker from "expo-document-picker";

import { useGoogleDrive } from "@/hooks/use-google-drive";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { GoogleDriveConnectPrompt } from "./GoogleDriveConnectPrompt";
import {
  MAX_MATERIAL_ATTACHMENTS,
  MAX_MATERIAL_DESCRIPTION_LENGTH,
  MAX_MATERIAL_LINKS,
  MAX_MATERIAL_TITLE_LENGTH,
  normalizeSafeMaterialUrl,
} from "./materials-logic";
import {
  CreateMaterialPayload,
  MaterialAttachment,
  MaterialLink,
  MaterialSectionTab,
} from "./types";
import { formatFileSize, getFileIcon } from "./utils";
import { fontFamily } from "@/theme/typography";

interface StagedAttachment {
  id: string;
  localUri: string;
  name: string;
  size?: number;
  type?: string;
  mimeType?: string;
  uploadedUrl?: string;
  driveFileId?: string;
}

interface UploadMaterialModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateMaterialPayload) => Promise<void> | void;
  isPending: boolean;
  canManage: boolean;
  initialTab: MaterialSectionTab;
  courseTitle?: string;
}

export const UploadMaterialModal: React.FC<UploadMaterialModalProps> = React.memo(
  ({ isVisible, onClose, onSubmit, isPending, canManage, initialTab, courseTitle }) => {
    const insets = useSafeAreaInsets();
    const googleDrive = useGoogleDrive();
    const { isOffline } = useNetworkStatus();
    const submitInFlightRef = useRef(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [isStudentNote, setIsStudentNote] = useState(!canManage || initialTab === "STUDENT_NOTES");
    const [attachedFiles, setAttachedFiles] = useState<StagedAttachment[]>([]);
    const [isUploadingFiles, setIsUploadingFiles] = useState(false);
    const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);
    const [links, setLinks] = useState<MaterialLink[]>([]);
    const [isLinkDrawerOpen, setIsLinkDrawerOpen] = useState(false);
    const [tempLinkUrl, setTempLinkUrl] = useState("");
    const [tempLinkTitle, setTempLinkTitle] = useState("");
    const [linkUrlError, setLinkUrlError] = useState<string | null>(null);

    // Sync state when modal visibility changes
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
      }
    }, [isVisible, canManage, initialTab]);

    const handleClose = useCallback(() => {
      if (isPending || isUploadingFiles) return;
      onClose();
    }, [isPending, isUploadingFiles, onClose]);

    // Keep files local until the material is submitted.
    const handlePickFiles = async () => {
      try {
        const res = await DocumentPicker.getDocumentAsync({
          multiple: true,
          copyToCacheDirectory: true,
        });

        if (res.canceled || !res.assets || res.assets.length === 0) return;

        if (attachedFiles.length + res.assets.length > MAX_MATERIAL_ATTACHMENTS) {
          Toast.show({
            type: "error",
            text1: `Maximum ${MAX_MATERIAL_ATTACHMENTS} files`,
            text2: `You can attach at most ${MAX_MATERIAL_ATTACHMENTS} files per material.`,
            visibilityTime: 3500,
          });
          return;
        }

        const newItems: StagedAttachment[] = res.assets.map((asset) => {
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
      } catch (err: any) {
        Toast.show({
          type: "error",
          text1: "File Selection Incomplete",
          text2: err.message || "Failed to select document or file.",
          visibilityTime: 3500,
        });
      }
    };

    // Remove files that have not yet been included in a published material.
    const handleRemoveFile = (idx: number) => {
      const file = attachedFiles[idx];
      if (file?.driveFileId) {
        googleDrive.deleteFiles([file.driveFileId]).catch((err) => {
          Toast.show({
            type: "error",
            text1: "Drive Sync Notice",
            text2: err instanceof Error ? err.message : "Temporary file could not be cleaned from storage.",
            visibilityTime: 3500,
          });
        });
      }
      setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleAddLink = () => {
      if (links.length >= MAX_MATERIAL_LINKS) {
        Toast.show({
          type: "error",
          text1: `Maximum ${MAX_MATERIAL_LINKS} links`,
          text2: `You can attach at most ${MAX_MATERIAL_LINKS} links per material.`,
          visibilityTime: 3000,
        });
        return;
      }

      const normalizedUrl = normalizeSafeMaterialUrl(tempLinkUrl);
      if (!normalizedUrl) {
        setLinkUrlError("Please enter a valid http:// or https:// web URL.");
        return;
      }

      const linkTitle = tempLinkTitle.trim() || normalizedUrl;

      setLinks((prev) => [
        ...prev,
        {
          url: normalizedUrl,
          title: linkTitle,
        },
      ]);

      Toast.show({
        type: "success",
        text1: "Resource Link Added",
        text2: `"${linkTitle}" has been attached.`,
        visibilityTime: 2500,
      });

      setTempLinkUrl("");
      setTempLinkTitle("");
      setLinkUrlError(null);
      setIsLinkDrawerOpen(false);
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
      setIsUploadingFiles(true);
      let driveUploadCompleted = false;
      try {
        let finalAttachments: MaterialAttachment[] = [];

        if (attachedFiles.length > 0) {
          const filesNeedingUpload = attachedFiles.filter((f) => !f.uploadedUrl);
          const alreadyUploaded = attachedFiles.filter((f) => Boolean(f.uploadedUrl));

          let newUploadedResults: MaterialAttachment[] = [];
          if (filesNeedingUpload.length > 0) {
            const connected = await googleDrive.ensureConnected();
            if (!connected) return;
            setUploadProgressText(
              `Uploading ${filesNeedingUpload.length} file${filesNeedingUpload.length > 1 ? "s" : ""} to Google Drive...`,
            );
            const courseFolder = courseTitle || "Course Hub";
            const subFolder = isStudentNote ? "Student Resources" : "Course Materials";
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
              }
            );

            const driveFilesById = new Map(
              filesNeedingUpload.map((file, idx) => [
                file.id,
                uploadedDrive[idx],
              ]),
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
                filesNeedingUpload[idx]?.name
                  .split(".")
                  .pop()
                  ?.toLowerCase() || uploaded.type,
            }));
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
          links[0]?.url ||
          finalAttachments[0]?.url ||
          "https://drive.google.com";

        const totalBytes = finalAttachments.reduce((acc, a) => acc + (a.size || 0), 0);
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
        setIsUploadingFiles(false);
        setUploadProgressText(null);
      }
    };

    const totalAttached = attachedFiles.length + links.length;

    return (
      <Modal
        visible={isVisible}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={handleClose}
      >
        <ExpoStatusBar style="dark" />

        <View style={[styles.modalOverlay, { paddingTop: Math.max(insets.top, 24) }]}>
          {/* Backdrop (tap to close) */}
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={isPending || isUploadingFiles ? undefined : handleClose}
            accessible={false}
          />

          <ModalKeyboardAvoidingView
            enabled={isVisible}
            style={styles.sheetWrap}
          >
            <View
              style={[
                styles.sheetContent,
                { paddingBottom: Math.max(insets.bottom + 10, 14) },
              ]}
            >
              {/* Drag Handle */}
              <View style={styles.dragHandleWrap}>
                <View style={styles.dragHandle} />
              </View>

              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.iconCircle}>
                    <Feather
                      name={isStudentNote ? "file-text" : "book-open"}
                      size={16}
                      color="#0f172a"
                    />
                  </View>
                  <View style={styles.headerTitleWrap}>
                    <Text style={styles.headerTitle} numberOfLines={1}>
                      {canManage && !isStudentNote
                        ? "Upload Course Material"
                        : "Share Student Resource"}
                    </Text>
                    <Text style={styles.headerSubtitle} numberOfLines={1}>
                      {canManage && !isStudentNote
                        ? "Publish official lecture & course syllabus files"
                        : "Contribute study guides, papers & student notes"}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close upload modal"
                >
                  <Feather name="x" size={20} color="#0f172a" />
                </TouchableOpacity>
              </View>

              {/* Scrollable Form */}
              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                {/* Type Switcher for Managers */}
                {canManage && (
                  <View style={styles.typeSelectorWrapper}>
                    <Text style={styles.fieldLabel}>PUBLISH DESTINATION</Text>
                    <View style={styles.typeSwitcher}>
                      <TouchableOpacity
                        style={[
                          styles.typeSwitchBtn,
                          !isStudentNote && styles.typeSwitchBtnActive,
                        ]}
                        onPress={() => setIsStudentNote(false)}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name="book-open"
                          size={13}
                          color={!isStudentNote ? "#0f172a" : "#64748b"}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={[
                            styles.typeSwitchText,
                            !isStudentNote && styles.typeSwitchTextActive,
                          ]}
                        >
                          Course Material
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.typeSwitchBtn,
                          isStudentNote && styles.typeSwitchBtnActive,
                        ]}
                        onPress={() => setIsStudentNote(true)}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name="users"
                          size={13}
                          color={isStudentNote ? "#0f172a" : "#64748b"}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={[
                            styles.typeSwitchText,
                            isStudentNote && styles.typeSwitchTextActive,
                          ]}
                        >
                          Student Resources
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <GoogleDriveConnectPrompt
                  isConnected={googleDrive.isConnected}
                  userEmail={googleDrive.email}
                  isConnecting={googleDrive.isConnecting}
                  onConnect={googleDrive.connect}
                  onDisconnect={googleDrive.disconnect}
                  hasClientIdConfigured={googleDrive.hasClientIdConfigured}
                />

                {/* Title Field */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>TITLE *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Chapter 4 Lecture Slides / Past Midterm Papers"
                    placeholderTextColor="#94a3b8"
                    value={title}
                    onChangeText={setTitle}
                    maxLength={MAX_MATERIAL_TITLE_LENGTH}
                  />
                </View>

                {/* Description Field (Optional) */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>DESCRIPTION (OPTIONAL)</Text>
                  <TextInput
                    style={[styles.textInput, styles.textAreaInput]}
                    placeholder="Add brief notes, topics covered, or syllabus context..."
                    placeholderTextColor="#94a3b8"
                    value={description}
                    onChangeText={setDescription}
                    maxLength={MAX_MATERIAL_DESCRIPTION_LENGTH}
                    multiline={true}
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                {/* Attachments & Materials Section */}
                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeaderBetween}>
                    <View style={styles.labelRow}>
                      <Feather
                        name="paperclip"
                        size={13}
                        color="#64748b"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.fieldLabel}>ATTACHMENTS & MATERIALS</Text>
                    </View>
                    {totalAttached > 0 && (
                      <View style={styles.countPill}>
                        <Text style={styles.countPillText}>{totalAttached} attached</Text>
                      </View>
                    )}
                  </View>

                  {/* Dual Action Buttons (Files & Links) */}
                  <View style={styles.attachmentActionsRow}>
                    {/* Attach Files Button */}
                    <TouchableOpacity
                      style={[
                        styles.attachmentActionBtn,
                        { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
                      ]}
                      onPress={handlePickFiles}
                      disabled={isUploadingFiles || isPending}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.actionIconCircle, { backgroundColor: "#dcfce7" }]}>
                        <Feather name="file-plus" size={15} color="#15803d" />
                      </View>
                      <View style={styles.actionTextCol}>
                        <Text style={[styles.actionBtnTitle, { color: "#15803d" }]}>
                          Attach Files
                        </Text>
                        <Text style={[styles.actionBtnSubtitle, { color: "#166534" }]}>
                          PDF, PPT, Word, Images
                        </Text>
                      </View>
                    </TouchableOpacity>

                    {/* Add Link Button */}
                    <TouchableOpacity
                      style={[
                        styles.attachmentActionBtn,
                        { backgroundColor: "#eff6ff", borderColor: "#bfdbfe" },
                      ]}
                      onPress={() => setIsLinkDrawerOpen((prev) => !prev)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.actionIconCircle, { backgroundColor: "#dbeafe" }]}>
                        <Feather name="link-2" size={15} color="#1d4ed8" />
                      </View>
                      <View style={styles.actionTextCol}>
                        <Text style={[styles.actionBtnTitle, { color: "#1d4ed8" }]}>
                          {isLinkDrawerOpen ? "Close Drawer" : "Add Link"}
                        </Text>
                        <Text style={[styles.actionBtnSubtitle, { color: "#1e40af" }]}>
                          Drive, Repo, Web
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>

                  {/* Inline Link Drawer */}
                  {isLinkDrawerOpen && (
                    <View style={styles.linkDrawer}>
                      <View style={styles.linkDrawerHeader}>
                        <Text style={styles.linkDrawerTitle}>Add Resource Link</Text>
                        <TouchableOpacity
                          onPress={() => setIsLinkDrawerOpen(false)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Feather name="x" size={15} color="#64748b" />
                        </TouchableOpacity>
                      </View>

                      <View style={styles.linkInputField}>
                        <Feather name="globe" size={14} color="#64748b" style={{ marginRight: 8 }} />
                        <TextInput
                          style={styles.linkTextInput}
                          placeholder="https://drive.google.com/... or web URL"
                          placeholderTextColor="#94a3b8"
                          value={tempLinkUrl}
                          onChangeText={(text) => {
                            setTempLinkUrl(text);
                            if (linkUrlError) setLinkUrlError(null);
                          }}
                          autoCapitalize="none"
                          keyboardType="url"
                        />
                      </View>
                      {linkUrlError ? (
                        <Text
                          style={{
                            fontFamily,
                            fontSize: 11,
                            color: "#dc2626",
                            marginTop: 5,
                            marginLeft: 2,
                          }}
                        >
                          {linkUrlError}
                        </Text>
                      ) : null}

                      <View style={[styles.linkInputField, { marginTop: 8 }]}>
                        <Feather name="type" size={14} color="#64748b" style={{ marginRight: 8 }} />
                        <TextInput
                          style={styles.linkTextInput}
                          placeholder="Title (e.g. Google Drive Folder, Git Repo)"
                          placeholderTextColor="#94a3b8"
                          value={tempLinkTitle}
                          onChangeText={setTempLinkTitle}
                        />
                      </View>

                      <View style={styles.linkDrawerActions}>
                        <TouchableOpacity
                          style={styles.linkDrawerCancelBtn}
                          onPress={() => setIsLinkDrawerOpen(false)}
                        >
                          <Text style={styles.linkDrawerCancelText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.linkDrawerDoneBtn,
                            !tempLinkUrl.trim() && { opacity: 0.5 },
                          ]}
                          disabled={!tempLinkUrl.trim()}
                          onPress={handleAddLink}
                        >
                          <Text style={styles.linkDrawerDoneText}>Attach Link</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Attached Files List */}
                  {attachedFiles.length > 0 && (
                    <View style={styles.filesGrid}>
                      {attachedFiles.map((file, idx) => (
                        <View key={`file-${idx}`} style={styles.fileCard}>
                          <View style={styles.fileCardIcon}>
                            <Feather
                              name={getFileIcon(file.type, file.name)}
                              size={15}
                              color="#0f172a"
                            />
                          </View>
                          <View style={styles.fileCardTextCol}>
                            <Text style={styles.fileCardName} numberOfLines={1}>
                              {file.name}
                            </Text>
                            {file.size ? (
                              <Text style={styles.fileCardSize}>
                                {formatFileSize(file.size)}
                              </Text>
                            ) : null}
                          </View>
                          <TouchableOpacity
                            onPress={() => handleRemoveFile(idx)}
                            style={styles.removeChipBtn}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${file.name}`}
                          >
                            <Feather name="x" size={14} color="#64748b" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Attached Links List */}
                  {links.length > 0 && (
                    <View style={styles.linksGrid}>
                      {links.map((item, idx) => (
                        <View key={`link-${idx}`} style={styles.linkCard}>
                          <View style={styles.linkCardIcon}>
                            <Feather name="link-2" size={15} color="#1d4ed8" />
                          </View>
                          <View style={styles.fileCardTextCol}>
                            <Text style={styles.linkCardTitle} numberOfLines={1}>
                              {item.title || item.url}
                            </Text>
                            <Text style={styles.linkCardUrl} numberOfLines={1}>
                              {item.url}
                            </Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => handleRemoveLink(idx)}
                            style={styles.removeChipBtn}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove link ${item.title || item.url}`}
                          >
                            <Feather name="x" size={14} color="#64748b" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>

              {/* Bottom Action Bar */}
              <View style={styles.footerBar}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={handleClose}
                  disabled={isUploadingFiles || isPending}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    (!title.trim() || isUploadingFiles || isPending) && styles.submitBtnDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={!title.trim() || isUploadingFiles || isPending}
                  activeOpacity={0.85}
                >
                  {isPending || isUploadingFiles ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.submitBtnText}>
                        {uploadProgressText || "Publishing..."}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.submitBtnText}>Publish Material</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ModalKeyboardAvoidingView>
        </View>
      </Modal>
    );
  }
);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sheetWrap: {
    width: "100%",
    justifyContent: "flex-end",
    maxHeight: "100%",
    flexShrink: 1,
  },
  sheetContent: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "100%",
    flexShrink: 1,
    overflow: "hidden",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 24,
  },
  dragHandleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#cbd5e1",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(15, 23, 42, 0.06)",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 2,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 11,
    color: "#64748b",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  formScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  typeSelectorWrapper: {
    marginBottom: 14,
  },
  typeSwitcher: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.05)",
    marginTop: 6,
  },
  typeSwitchBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 9,
  },
  typeSwitchBtnActive: {
    backgroundColor: "#ffffff",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  typeSwitchText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
  },
  typeSwitchTextActive: {
    color: "#0f172a",
    fontWeight: "800",
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: "#64748b",
    letterSpacing: 0.5,
  },
  textInput: {
    fontFamily,
    fontSize: 13.5,
    color: "#0f172a",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 6,
  },
  textAreaInput: {
    minHeight: 70,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  sectionBlock: {
    marginBottom: 4,
  },
  sectionHeaderBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  countPill: {
    backgroundColor: "#e2e8f0",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countPillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: "#0f172a",
  },
  attachmentActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  attachmentActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  actionTextCol: {
    flex: 1,
  },
  actionBtnTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
  },
  actionBtnSubtitle: {
    fontFamily,
    fontSize: 10,
    fontWeight: "500",
    marginTop: 1,
  },
  filesGrid: {
    gap: 6,
    marginTop: 6,
  },
  fileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fileCardIcon: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  fileCardTextCol: {
    flex: 1,
    marginRight: 8,
  },
  fileCardName: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#0f172a",
  },
  fileCardSize: {
    fontFamily,
    fontSize: 10,
    color: "#64748b",
    marginTop: 1,
  },
  linksGrid: {
    gap: 6,
    marginTop: 6,
  },
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  linkCardIcon: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  linkCardTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#0f172a",
  },
  linkCardUrl: {
    fontFamily,
    fontSize: 10,
    color: "#1d4ed8",
    marginTop: 1,
  },
  removeChipBtn: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: "#f1f5f9",
  },
  linkDrawer: {
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    padding: 12,
    marginBottom: 10,
  },
  linkDrawerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  linkDrawerTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#0f172a",
  },
  linkInputField: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  linkTextInput: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: "#0f172a",
    padding: 0,
  },
  linkDrawerActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 10,
  },
  linkDrawerCancelBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: "#f1f5f9",
  },
  linkDrawerCancelText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: "#64748b",
  },
  linkDrawerDoneBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: "#1d4ed8",
  },
  linkDrawerDoneText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: "#ffffff",
  },
  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(15, 23, 42, 0.06)",
    backgroundColor: "#ffffff",
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#64748b",
  },
  submitBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: "#ffffff",
  },
});
