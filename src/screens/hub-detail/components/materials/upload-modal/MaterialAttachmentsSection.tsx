import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MAX_MATERIAL_ATTACHMENTS } from "../materials-logic";
import type { MaterialLink } from "../types";
import { formatFileSize, getFileIcon } from "../utils";
import { uploadMaterialStyles as styles } from "./styles";
import type { StagedMaterialAttachment } from "./types";

interface MaterialAttachmentsSectionProps {
  attachedFiles: StagedMaterialAttachment[];
  links: MaterialLink[];
  totalAttached: number;
  isUploadingFiles: boolean;
  isPending: boolean;
  isLinkDrawerOpen: boolean;
  tempLinkUrl: string;
  tempLinkTitle: string;
  linkUrlError: string | null;
  onPickFiles: () => void;
  onRemoveFile: (idx: number) => void;
  onToggleLinkDrawer: () => void;
  onCloseLinkDrawer: () => void;
  onChangeTempLinkUrl: (text: string) => void;
  onChangeTempLinkTitle: (text: string) => void;
  onAddLink: () => void;
  onRemoveLink: (idx: number) => void;
}

export function MaterialAttachmentsSection({
  attachedFiles,
  links,
  totalAttached,
  isUploadingFiles,
  isPending,
  isLinkDrawerOpen,
  tempLinkUrl,
  tempLinkTitle,
  linkUrlError,
  onPickFiles,
  onRemoveFile,
  onToggleLinkDrawer,
  onCloseLinkDrawer,
  onChangeTempLinkUrl,
  onChangeTempLinkTitle,
  onAddLink,
  onRemoveLink,
}: MaterialAttachmentsSectionProps) {
  const isBusy = isUploadingFiles || isPending;

  return (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeaderBetween}>
        <View style={styles.labelRow}>
          <Feather
            name="paperclip"
            size={13}
            color={colors.slate500}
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
          disabled={isBusy || attachedFiles.length >= MAX_MATERIAL_ATTACHMENTS}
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
          <View style={styles.actionTextCol}>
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
          ]}
          onPress={onToggleLinkDrawer}
          disabled={isBusy}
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
          <View style={styles.actionTextCol}>
            <Text
              style={[
                styles.actionBtnTitle,
                { color: colors.semantic.blue.darker },
              ]}
            >
              {isLinkDrawerOpen ? "Close Drawer" : "Add Link"}
            </Text>
            <Text
              style={[
                styles.actionBtnSubtitle,
                { color: colors.semantic.blue.deep },
              ]}
            >
              Drive, Repo, Web
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {isLinkDrawerOpen && (
        <View style={styles.linkDrawer}>
          <View style={styles.linkDrawerHeader}>
            <Text style={styles.linkDrawerTitle}>Add Resource Link</Text>
            <TouchableOpacity
              onPress={onCloseLinkDrawer}
              disabled={isBusy}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={15} color={colors.slate500} />
            </TouchableOpacity>
          </View>

          <View style={styles.linkInputField}>
            <Feather
              name="globe"
              size={14}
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
            />
          </View>
          {linkUrlError ? (
            <Text style={styles.linkErrorText}>{linkUrlError}</Text>
          ) : null}

          <View style={[styles.linkInputField, { marginTop: 8 }]}>
            <Feather
              name="type"
              size={14}
              color={colors.slate500}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="Title (e.g. Google Drive Folder, Git Repo)"
              placeholderTextColor={colors.slate400}
              value={tempLinkTitle}
              onChangeText={onChangeTempLinkTitle}
            />
          </View>

          <View style={styles.linkDrawerActions}>
            <TouchableOpacity
              style={styles.linkDrawerCancelBtn}
              onPress={onCloseLinkDrawer}
              disabled={isBusy}
            >
              <Text style={styles.linkDrawerCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.linkDrawerDoneBtn,
                (!tempLinkUrl.trim() || isBusy) && { opacity: 0.5 },
              ]}
              disabled={!tempLinkUrl.trim() || isBusy}
              onPress={onAddLink}
            >
              <Text style={styles.linkDrawerDoneText}>Attach Link</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {attachedFiles.length > 0 && (
        <View style={styles.filesGrid}>
          {attachedFiles.map((file, idx) => (
            <View key={file.id} style={styles.fileCard}>
              <View style={styles.fileCardIcon}>
                <Feather
                  name={getFileIcon(file.type, file.name)}
                  size={15}
                  color={colors.navyInk}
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
                onPress={() => onRemoveFile(idx)}
                disabled={isBusy}
                style={styles.removeChipBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${file.name}`}
              >
                <Feather name="x" size={14} color={colors.slate500} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {links.length > 0 && (
        <View style={styles.linksGrid}>
          {links.map((item, idx) => (
            <View key={`${item.url}-${idx}`} style={styles.linkCard}>
              <View style={styles.linkCardIcon}>
                <Feather
                  name="link-2"
                  size={15}
                  color={colors.semantic.blue.darker}
                />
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
                onPress={() => onRemoveLink(idx)}
                disabled={isBusy}
                style={styles.removeChipBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove link ${item.title || item.url}`}
              >
                <Feather name="x" size={14} color={colors.slate500} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
