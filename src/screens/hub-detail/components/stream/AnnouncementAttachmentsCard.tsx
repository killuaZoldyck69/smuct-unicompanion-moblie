import React, { useRef } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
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
  const { width } = useWindowDimensions();
  const isCompactPhone = width < 380;
  const linkTitleInputRef = useRef<TextInput>(null);

  return (
    <View style={[styles.bentoCard, { marginTop: 14 }]}>
      <View style={styles.bentoCardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Feather
            name="paperclip"
            size={12}
            color={BENTO_THEME.subtleText}
            style={{ marginRight: 5 }}
            importantForAccessibility="no"
          />
          <Text style={styles.cardHeaderLabel}>ATTACHMENTS & LINKS</Text>
        </View>
        {attachments.length > 0 && (
          <View style={styles.attachmentCountPill}>
            <Text
              style={styles.attachmentCountText}
              maxFontSizeMultiplier={1.25}
            >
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

      <View
        style={[
          styles.attachmentActionsRow,
          isCompactPhone && { flexDirection: "column" },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.attachmentActionBtn,
            isCompactPhone && { flex: undefined },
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
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Attach files from device"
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
              importantForAccessibility="no"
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
            isCompactPhone && { flex: undefined },
            {
              backgroundColor: colors.semantic.blue.tint,
              borderColor: colors.semantic.blue.border,
            },
            linkUrl ? { borderColor: colors.semantic.sky.accent } : null,
          ]}
          onPress={onOpenLinkDrawer}
          disabled={isUploadingFiles || isPending}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={linkUrl ? "Edit reference link" : "Add reference link"}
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
              importantForAccessibility="no"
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
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close link drawer"
            >
              <Feather
                name="x"
                size={15}
                color={colors.slate500}
                importantForAccessibility="no"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.linkInputField}>
            <Feather
              name="globe"
              size={13}
              color={colors.slate500}
              style={{ marginRight: 8 }}
              importantForAccessibility="no"
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="https://drive.google.com/... or web URL"
              placeholderTextColor={colors.slate400}
              value={tempLinkUrl}
              onChangeText={onChangeTempLinkUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={2048}
              returnKeyType="next"
              onSubmitEditing={() => linkTitleInputRef.current?.focus()}
              accessible={true}
              accessibilityLabel="Reference link URL"
            />
          </View>
          {linkUrlError ? (
            <Text style={styles.linkErrorText} accessibilityRole="alert">
              {linkUrlError}
            </Text>
          ) : null}

          <View style={[styles.linkInputField, { marginTop: 8 }]}>
            <Feather
              name="type"
              size={13}
              color={colors.slate500}
              style={{ marginRight: 8 }}
              importantForAccessibility="no"
            />
            <TextInput
              ref={linkTitleInputRef}
              style={styles.linkTextInput}
              placeholder="Title (e.g. Chapter 4 Slides, Syllabus)"
              placeholderTextColor={colors.slate400}
              value={tempLinkTitle}
              onChangeText={onChangeTempLinkTitle}
              maxLength={200}
              returnKeyType="done"
              onSubmitEditing={onSaveLink}
              accessible={true}
              accessibilityLabel="Reference link title"
            />
          </View>

          <View style={styles.linkDrawerActions}>
            <TouchableOpacity
              style={styles.linkDrawerCancelBtn}
              onPress={onCancelLink}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel reference link"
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
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Attach reference link"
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
              importantForAccessibility="no"
            />
          </View>
          <TouchableOpacity
            style={{ flex: 1, marginRight: 8 }}
            onPress={onOpenLinkDrawer}
            disabled={isUploadingFiles || isPending}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Edit reference link ${linkTitle.trim() || linkUrl}`}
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
            hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Remove reference link"
          >
            <Feather
              name="x"
              size={13}
              color={colors.slate500}
              importantForAccessibility="no"
            />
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
                  importantForAccessibility="no"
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
                hitSlop={{ top: 13, bottom: 13, left: 13, right: 13 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove attachment ${file.name}`}
              >
                <Feather
                  name="x"
                  size={13}
                  color={colors.slate500}
                  importantForAccessibility="no"
                />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
