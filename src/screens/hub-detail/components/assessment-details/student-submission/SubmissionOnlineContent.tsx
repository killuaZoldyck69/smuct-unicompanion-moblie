import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { GoogleDriveAccountBanner } from "@/components/google-drive/GoogleDriveAccountBanner";
import { colors } from "@/theme/colors";

import { AssessmentAttachment } from "../types";
import { formatFileSize, openSafeUrl } from "../utils";
import { SubmissionLink, ActiveDrawerType, StagedSubmissionAttachment } from "./types";
import { styles } from "./styles";

interface SubmissionOnlineContentProps {
  files: (AssessmentAttachment | StagedSubmissionAttachment)[];

  links: SubmissionLink[];
  noteContent: string;
  activeDrawer: ActiveDrawerType;
  tempLinkUrl: string;
  tempLinkTitle: string;
  tempNoteText: string;
  isUploadingFiles: boolean;
  isLocked?: boolean;
  removingFileIndex?: number | null;
  onPickFiles: () => void;
  onOpenDrawer: (type: ActiveDrawerType) => void;
  onOpenTextDrawer: () => void;
  onChangeTempLinkUrl: (text: string) => void;
  onChangeTempLinkTitle: (text: string) => void;
  onChangeTempNoteText: (text: string) => void;
  onSaveLink: () => void;
  onSaveNote: () => void;
  onRemoveFile: (idx: number) => void;
  onRemoveLink: (idx: number) => void;
  onRemoveNote: () => void;
  driveState?: {
    isConnected: boolean;
    isLoading?: boolean;
    email?: string;
    isConnecting: boolean;
    isDisconnecting?: boolean;
    connect: () => void;
    switchAccount: () => void;
    disconnect: () => void;
  };
}

export const SubmissionOnlineContent: React.FC<SubmissionOnlineContentProps> = React.memo(
  ({
    files,
    links,
    noteContent,
    activeDrawer,
    tempLinkUrl,
    tempLinkTitle,
    tempNoteText,
    isUploadingFiles,
    isLocked = false,
    removingFileIndex = null,
    onPickFiles,
    onOpenDrawer,
    onOpenTextDrawer,
    onChangeTempLinkUrl,
    onChangeTempLinkTitle,
    onChangeTempNoteText,
    onSaveLink,
    onSaveNote,
    onRemoveFile,
    onRemoveLink,
    onRemoveNote,
    driveState,
  }) => {
    const handleOpenSubmittedFile = (file: AssessmentAttachment | StagedSubmissionAttachment) => {
      if (file.url) {
        openSafeUrl(file.url);
        return;
      }
      Toast.show({
        type: "info",
        text1: "Pending Upload",
        text2: "Tap Submit to upload this file to Google Drive first.",
      });
    };

    return (
      <View style={styles.addSubmissionSection}>
        <Text style={styles.sectionHeading}>
          {isLocked ? "Your Submitted Work" : "Add your submission"}
        </Text>

        {!isLocked && driveState ? (
          <GoogleDriveAccountBanner
            isConnected={driveState.isConnected}
            isLoading={driveState.isLoading}
            userEmail={driveState.email}
            isConnecting={driveState.isConnecting}
            isDisconnecting={driveState.isDisconnecting}
            disabled={isUploadingFiles || removingFileIndex !== null}
            variant="compact"
            onConnect={driveState.connect}
            onSwitch={driveState.switchAccount}
            onDisconnect={driveState.disconnect}
          />
        ) : null}

        {/* 3 Action Tab Buttons (editable Draft mode only) */}
        {!isLocked && (
          <View style={styles.actionButtonsRow}>
            {/* Button 1: Upload Files */}
            <TouchableOpacity
              style={styles.actionTabBtn}
              activeOpacity={0.8}
              onPress={onPickFiles}
              disabled={isUploadingFiles || removingFileIndex !== null}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Upload Files"
            >
              {isUploadingFiles ? (
                <ActivityIndicator
                  size="small"
                  color={colors.semantic.blue.accent}
                  style={{ marginRight: 6 }}
                />
              ) : (
                <Feather
                  name="upload-cloud"
                  size={16}
                  color={colors.semantic.blue.accent}
                  style={{ marginRight: 6 }}
                />
              )}
              <Text
                style={styles.actionTabBtnText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                {isUploadingFiles ? "Uploading..." : "Upload Files"}
              </Text>
            </TouchableOpacity>

            {/* Button 2: Add Link */}
            <TouchableOpacity
              style={[
                styles.actionTabBtn,
                activeDrawer === "LINK" && styles.actionTabBtnActive,
              ]}
              activeOpacity={0.8}
              onPress={() => onOpenDrawer(activeDrawer === "LINK" ? null : "LINK")}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add Link"
            >
              <Feather
                name="link-2"
                size={16}
                color={colors.semantic.blue.accent}
                style={{ marginRight: 6 }}
              />
              <Text
                style={styles.actionTabBtnText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                Add Link
              </Text>
            </TouchableOpacity>

            {/* Button 3: Add Text */}
            <TouchableOpacity
              style={[
                styles.actionTabBtn,
                activeDrawer === "TEXT" && styles.actionTabBtnActive,
              ]}
              activeOpacity={0.8}
              onPress={onOpenTextDrawer}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add Text Note"
            >
              <Feather
                name="file-text"
                size={16}
                color={colors.semantic.blue.accent}
                style={{ marginRight: 6 }}
              />
              <Text
                style={styles.actionTabBtnText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                Add Text
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Inline Link Drawer */}
        {!isLocked && activeDrawer === "LINK" && (
          <View style={styles.drawerCard}>
            <Text style={styles.drawerTitle}>Attach Web / Drive Link</Text>
            <TextInput
              style={styles.drawerInput}
              placeholder="https://drive.google.com/... or GitHub link"
              placeholderTextColor={colors.slate400}
              value={tempLinkUrl}
              onChangeText={onChangeTempLinkUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={2000}
              accessibilityLabel="Submission link URL"
            />
            <TextInput
              style={[styles.drawerInput, { marginTop: 8 }]}
              placeholder="Title (optional, e.g. Project Repository)"
              placeholderTextColor={colors.slate400}
              value={tempLinkTitle}
              onChangeText={onChangeTempLinkTitle}
              maxLength={200}
              accessibilityLabel="Submission link title"
            />
            <View style={styles.drawerActions}>
              <TouchableOpacity
                style={styles.drawerCancelBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                onPress={() => onOpenDrawer(null)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel attaching link"
              >
                <Text style={styles.drawerCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.drawerSaveBtn,
                  !tempLinkUrl.trim() && { opacity: 0.5 },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                disabled={!tempLinkUrl.trim()}
                onPress={onSaveLink}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Attach link to submission"
              >
                <Text style={styles.drawerSaveText}>Attach Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Inline Text Drawer */}
        {!isLocked && activeDrawer === "TEXT" && (
          <View style={styles.drawerCard}>
            <Text style={styles.drawerTitle}>Submission Notes / Text</Text>
            <TextInput
              style={[styles.drawerInput, { height: 80, textAlignVertical: "top" }]}
              placeholder="Write your notes, submission summary, or answers here..."
              placeholderTextColor={colors.slate400}
              value={tempNoteText}
              onChangeText={onChangeTempNoteText}
              multiline
              maxLength={5000}
              accessibilityLabel="Submission notes or text answer"
            />
            <View style={styles.drawerActions}>
              <TouchableOpacity
                style={styles.drawerCancelBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                onPress={() => onOpenDrawer(null)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel submission note"
              >
                <Text style={styles.drawerCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.drawerSaveBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                onPress={onSaveNote}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Save submission note"
              >
                <Text style={styles.drawerSaveText}>Save Note</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Uploaded Files List */}
        {files.map((file, idx) => {
          const isRemovingThis = removingFileIndex === idx;
          const metaParts: string[] = [];
          if (file.size) metaParts.push(formatFileSize(file.size));
          metaParts.push(file.url ? "Tap to open" : "Pending upload");

          return (
            <View key={`file-${idx}-${file.name}`} style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemMainTapArea}
                activeOpacity={0.7}
                onPress={() => handleOpenSubmittedFile(file)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={
                  file.url ? `Open submitted file ${file.name}` : `Pending file ${file.name}`
                }
              >
                <View style={styles.fileIconBox}>
                  <Feather
                    name="file-text"
                    size={18}
                    color={colors.semantic.blue.accent}
                  />
                </View>
                <View style={styles.fileInfoCol}>
                  <Text style={styles.fileNameText} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileSizeText} numberOfLines={1}>
                    {metaParts.join(" • ")}
                  </Text>
                </View>
              </TouchableOpacity>

              {isLocked ? (
                file.url ? (
                  <TouchableOpacity
                    style={styles.viewWorkPill}
                    onPress={() => openSafeUrl(file.url)}
                    activeOpacity={0.75}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${file.name}`}
                  >
                    <Text style={styles.viewWorkPillText}>View</Text>
                    <Feather
                      name="external-link"
                      size={12}
                      color={colors.semantic.blue.accent}
                    />
                  </TouchableOpacity>
                ) : null
              ) : (
                <View style={styles.itemActionsRow}>
                  {file.url ? (
                    <TouchableOpacity
                      style={styles.viewIconBtn}
                      onPress={() => openSafeUrl(file.url)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Open file ${file.name}`}
                    >
                      <Feather
                        name="external-link"
                        size={15}
                        color={colors.semantic.blue.accent}
                      />
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => onRemoveFile(idx)}
                    disabled={removingFileIndex !== null || isUploadingFiles}
                    hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove file ${file.name}`}
                  >
                    {isRemovingThis ? (
                      <ActivityIndicator size="small" color={colors.slate500} />
                    ) : (
                      <Feather name="x" size={16} color={colors.slate500} />
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}

        {/* Attached Links List */}
        {links.map((link, idx) => (
          <View key={`link-${idx}-${link.url}`} style={styles.itemCard}>
            <TouchableOpacity
              style={styles.itemMainTapArea}
              activeOpacity={0.7}
              onPress={() => openSafeUrl(link.url)}
              accessible={true}
              accessibilityRole="link"
              accessibilityLabel={`Open link ${link.title || link.url}`}
            >
              <View style={styles.fileIconBox}>
                <Feather
                  name="link-2"
                  size={18}
                  color={colors.semantic.blue.accent}
                />
              </View>
              <View style={styles.fileInfoCol}>
                <Text style={styles.fileNameText} numberOfLines={1}>
                  {link.title || link.url}
                </Text>
                <Text style={styles.fileSizeText} numberOfLines={1}>
                  {link.url}
                </Text>
              </View>
            </TouchableOpacity>

            {isLocked ? (
              <TouchableOpacity
                style={styles.viewWorkPill}
                onPress={() => openSafeUrl(link.url)}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="link"
                accessibilityLabel={`Open ${link.title || link.url}`}
              >
                <Text style={styles.viewWorkPillText}>Open</Text>
                <Feather
                  name="external-link"
                  size={12}
                  color={colors.semantic.blue.accent}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.itemActionsRow}>
                <TouchableOpacity
                  style={styles.viewIconBtn}
                  onPress={() => openSafeUrl(link.url)}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessible={true}
                  accessibilityRole="link"
                  accessibilityLabel={`Open link ${link.title || link.url}`}
                >
                  <Feather
                    name="external-link"
                    size={15}
                    color={colors.semantic.blue.accent}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => onRemoveLink(idx)}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Remove link"
                >
                  <Feather name="x" size={16} color={colors.slate500} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}

        {/* Attached Note Preview */}
        {noteContent ? (
          <View style={styles.itemCard}>
            <TouchableOpacity
              style={styles.itemMainTapArea}
              activeOpacity={isLocked ? 1 : 0.7}
              disabled={isLocked}
              onPress={onOpenTextDrawer}
              accessible={!isLocked}
              accessibilityRole={isLocked ? "none" : "button"}
              accessibilityLabel="Edit submission note"
            >
              <View style={styles.fileIconBox}>
                <Feather
                  name="edit-3"
                  size={18}
                  color={colors.semantic.blue.accent}
                />
              </View>
              <View style={styles.fileInfoCol}>
                <Text style={styles.fileNameText} numberOfLines={1}>
                  Text Submission Note
                </Text>
                <Text
                  style={styles.fileSizeText}
                  numberOfLines={isLocked ? undefined : 2}
                >
                  {noteContent}
                </Text>
              </View>
            </TouchableOpacity>

            {!isLocked && (
              <TouchableOpacity
                style={styles.removeBtn}
                onPress={onRemoveNote}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Remove submission note"
              >
                <Feather name="x" size={16} color={colors.slate500} />
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        {/* Helper Information */}
        <View style={styles.helperTextContainer}>
          <Text style={styles.helperText}>
            You can attach up to 10 files per submission.
          </Text>
          <Text style={styles.helperText}>
            Uploaded files are shared via an unlisted Google Drive link so your instructor can view them.
          </Text>
        </View>
      </View>
    );
  }
);
