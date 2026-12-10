import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { GoogleDriveAccountBanner } from "@/components/google-drive/GoogleDriveAccountBanner";
import { formatFileSize } from "@/utils/file-format";
import { colors } from "@/theme/colors";
import {
  BENTO_THEME,
  type StagedAnnouncementAttachment,
} from "./create-announcement.constants";
import { createAnnouncementStyles as styles } from "./create-announcement.styles";
import { MAX_ANNOUNCEMENT_ATTACHMENTS } from "./stream-logic";

interface AnnouncementAttachmentsCardProps {
  attachments: StagedAnnouncementAttachment[];
  isUploadingFiles: boolean;
  isPending: boolean;
  linkUrl: string;
  linkTitle: string;
  isLinkDrawerOpen: boolean;
  tempLinkUrl: string;
  tempLinkTitle: string;
  linkUrlError: string | null;
  onPickFiles: () => void;
  onRemoveAttachment: (idx: number) => void;
  onOpenLinkDrawer: () => void;
  onCancelLink: () => void;
  onSaveLink: () => void;
  onRemoveLink: () => void;
  onChangeTempLinkUrl: (text: string) => void;
  onChangeTempLinkTitle: (text: string) => void;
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

export function AnnouncementAttachmentsCard({
  attachments,
  isUploadingFiles,
  isPending,
  linkUrl,
  linkTitle,
  isLinkDrawerOpen,
  tempLinkUrl,
  tempLinkTitle,
  linkUrlError,
  onPickFiles,
  onRemoveAttachment,
  onOpenLinkDrawer,
  onCancelLink,
  onSaveLink,
  onRemoveLink,
  onChangeTempLinkUrl,
  onChangeTempLinkTitle,
  driveState,
}: AnnouncementAttachmentsCardProps) {
  return (
    <View style={[styles.bentoCard, { marginTop: 14 }]}>
      <View style={styles.bentoCardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Feather
            name="paperclip"
            size={12}
            color={BENTO_THEME.subtleText}
            style={{ marginRight: 5 }}
          />
          <Text style={styles.cardHeaderLabel}>ATTACHMENTS & LINKS</Text>
        </View>
        {attachments.length > 0 && (
          <View style={styles.attachmentCountPill}>
            <Text style={styles.attachmentCountText}>
              {attachments.length}/{MAX_ANNOUNCEMENT_ATTACHMENTS} files
            </Text>
          </View>
        )}
      </View>

      {driveState ? (
        <GoogleDriveAccountBanner
          isConnected={driveState.isConnected}
          isLoading={driveState.isLoading}
          userEmail={driveState.email}
          isConnecting={driveState.isConnecting}
          isDisconnecting={driveState.isDisconnecting}
          disabled={isUploadingFiles || isPending}
          variant="compact"
          onConnect={driveState.connect}
          onSwitch={driveState.switchAccount}
          onDisconnect={driveState.disconnect}
        />
      ) : null}

      <View style={styles.attachmentActionsRow}>
        <TouchableOpacity
          style={[
            styles.attachmentActionBtn,
            {
              backgroundColor: colors.semantic.emerald.softTint,
              borderColor: colors.semantic.emerald.mintBorder,
            },
          ]}
          onPress={onPickFiles}
          disabled={
            isUploadingFiles ||
            isPending ||
            attachments.length >= MAX_ANNOUNCEMENT_ATTACHMENTS
          }
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.actionIconCircle,
              { backgroundColor: colors.semantic.emerald.soft },
            ]}
          >
            <Feather
              name="file-plus"
              size={15}
              color={colors.semantic.emerald.darker}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.actionBtnTitle,
                { color: colors.semantic.emerald.darker },
              ]}
            >
              Attach Files
            </Text>
            <Text
              style={[
                styles.actionBtnSubtitle,
                { color: colors.semantic.emerald.darkText },
              ]}
            >
              PDF, PPT, Word, Images
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.attachmentActionBtn,
            {
              backgroundColor: colors.semantic.blue.tint,
              borderColor: colors.semantic.blue.border,
            },
            linkUrl ? { borderColor: colors.semantic.sky.accent } : null,
          ]}
          onPress={onOpenLinkDrawer}
          disabled={isUploadingFiles || isPending}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.actionIconCircle,
              { backgroundColor: colors.semantic.blue.soft },
            ]}
          >
            <Feather
              name="link-2"
              size={15}
              color={colors.semantic.blue.darker}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.actionBtnTitle,
                { color: colors.semantic.blue.darker },
              ]}
            >
              {linkUrl ? "Edit Link" : "Add Link"}
            </Text>
            <Text
              style={[
                styles.actionBtnSubtitle,
                { color: colors.semantic.blue.deep },
              ]}
            >
              Drive, Slides, Web
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {isLinkDrawerOpen && (
        <View style={styles.linkDrawer}>
          <View style={styles.linkDrawerHeader}>
            <Text style={styles.linkDrawerTitle}>Reference Link Details</Text>
            <TouchableOpacity
              onPress={onCancelLink}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={15} color={colors.slate500} />
            </TouchableOpacity>
          </View>

          <View style={styles.linkInputField}>
            <Feather
              name="globe"
              size={13}
              color={colors.slate500}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="https://drive.google.com/... or web URL"
              placeholderTextColor={colors.slate400}
              value={tempLinkUrl}
              onChangeText={onChangeTempLinkUrl}
              autoCapitalize="none"
              keyboardType="url"
              returnKeyType="next"
            />
          </View>
          {linkUrlError ? (
            <Text style={styles.linkErrorText}>{linkUrlError}</Text>
          ) : null}

          <View style={[styles.linkInputField, { marginTop: 8 }]}>
            <Feather
              name="type"
              size={13}
              color={colors.slate500}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="Title (e.g. Chapter 4 Slides, Syllabus)"
              placeholderTextColor={colors.slate400}
              value={tempLinkTitle}
              onChangeText={onChangeTempLinkTitle}
              returnKeyType="done"
            />
          </View>

          <View style={styles.linkDrawerActions}>
            <TouchableOpacity
              style={styles.linkDrawerCancelBtn}
              onPress={onCancelLink}
            >
              <Text style={styles.linkDrawerCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.linkDrawerDoneBtn,
                !tempLinkUrl.trim() && { opacity: 0.5 },
              ]}
              disabled={!tempLinkUrl.trim()}
              onPress={onSaveLink}
            >
              <Text style={styles.linkDrawerDoneText}>Attach Link</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {linkUrl && !isLinkDrawerOpen ? (
        <View style={styles.attachedLinkPill}>
          <View style={styles.attachedLinkIconBox}>
            <Feather
              name="link-2"
              size={14}
              color={colors.semantic.sky.accent}
            />
          </View>
          <TouchableOpacity
            style={{ flex: 1, marginRight: 8 }}
            onPress={onOpenLinkDrawer}
            disabled={isUploadingFiles || isPending}
            activeOpacity={0.7}
          >
            <Text style={styles.attachedLinkTitle} numberOfLines={1}>
              {linkTitle.trim() || linkUrl}
            </Text>
            {linkTitle.trim() ? (
              <Text style={styles.attachedLinkUrl} numberOfLines={1}>
                {linkUrl}
              </Text>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRemoveLink}
            disabled={isUploadingFiles || isPending}
            style={styles.removeChipBtn}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather name="x" size={13} color={colors.slate500} />
          </TouchableOpacity>
        </View>
      ) : null}

      {attachments.length > 0 && (
        <View style={styles.filesGrid}>
          {attachments.map((file, idx) => (
            <View key={file.id} style={styles.fileCard}>
              <View style={styles.fileCardIcon}>
                <Feather
                  name={file.type?.includes("image") ? "image" : "file-text"}
                  size={14}
                  color={colors.semantic.sky.accent}
                />
              </View>
              <View style={{ flex: 1, marginRight: 6 }}>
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
                onPress={() => onRemoveAttachment(idx)}
                disabled={isUploadingFiles || isPending}
                style={styles.removeChipBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather name="x" size={13} color={colors.slate500} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
