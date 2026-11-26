import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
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
  return (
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

      <View style={styles.attachmentActionsRow}>
        <TouchableOpacity
          style={[
            styles.attachmentActionBtn,
            { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
          ]}
          onPress={onPickFiles}
          disabled={isUploadingFiles || isPending}
          activeOpacity={0.8}
        >
          <View
            style={[styles.actionIconCircle, { backgroundColor: "#dcfce7" }]}
          >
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

        <TouchableOpacity
          style={[
            styles.attachmentActionBtn,
            { backgroundColor: "#eff6ff", borderColor: "#bfdbfe" },
          ]}
          onPress={onToggleLinkDrawer}
          activeOpacity={0.8}
        >
          <View
            style={[styles.actionIconCircle, { backgroundColor: "#dbeafe" }]}
          >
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

      {isLinkDrawerOpen && (
        <View style={styles.linkDrawer}>
          <View style={styles.linkDrawerHeader}>
            <Text style={styles.linkDrawerTitle}>Add Resource Link</Text>
            <TouchableOpacity
              onPress={onCloseLinkDrawer}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={15} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.linkInputField}>
            <Feather
              name="globe"
              size={14}
              color="#64748b"
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="https://drive.google.com/... or web URL"
              placeholderTextColor="#94a3b8"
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
              color="#64748b"
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.linkTextInput}
              placeholder="Title (e.g. Google Drive Folder, Git Repo)"
              placeholderTextColor="#94a3b8"
              value={tempLinkTitle}
              onChangeText={onChangeTempLinkTitle}
            />
          </View>

          <View style={styles.linkDrawerActions}>
            <TouchableOpacity
              style={styles.linkDrawerCancelBtn}
              onPress={onCloseLinkDrawer}
            >
              <Text style={styles.linkDrawerCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.linkDrawerDoneBtn,
                !tempLinkUrl.trim() && { opacity: 0.5 },
              ]}
              disabled={!tempLinkUrl.trim()}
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
                onPress={() => onRemoveFile(idx)}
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
                onPress={() => onRemoveLink(idx)}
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
  );
}
