import React, { useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatCardDateTime } from "@/utils/date-formatter";
import {
  downloadAndSaveDocument,
  openDocumentOrLink,
} from "./file-actions";
import { materialCardStyles as styles } from "./material-card.styles";
import { canDeleteMaterialItem } from "./materials-logic";
import type { MaterialItem } from "./types";
import {
  formatFileSize,
  getFileTheme,
  getMaterialSubtitle,
  getMaterialTheme,
} from "./utils";

interface MaterialCardProps {
  item: MaterialItem;
  canManage: boolean;
  currentUserId?: string;
  isReadOnly?: boolean;
  isTeacher?: boolean;
  isCR?: boolean;
  onDelete: (id: string, title: string, item?: MaterialItem) => void;
  isLast?: boolean;
}

export const MaterialCard: React.FC<MaterialCardProps> = React.memo(
  ({
    item,
    canManage,
    currentUserId,
    isReadOnly = false,
    isTeacher,
    isCR,
    onDelete,
    isLast = true,
  }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null);

    const canDelete = canDeleteMaterialItem({
      isReadOnly,
      effectiveIsTeacher: Boolean(isTeacher),
      effectiveIsCR: Boolean(isCR ?? (!isTeacher && canManage)),
      currentUserId,
      uploaderId: item.uploaderId,
      isStudentNote: Boolean(item.isStudentNote),
    });
    const attachments = Array.isArray(item.attachments) ? item.attachments : [];
    const links = Array.isArray(item.links) ? item.links : [];
    const theme = getMaterialTheme(item);
    const subtitle = getMaterialSubtitle(item);

    const isStandaloneDriveUrl = Boolean(
      item.driveUrl &&
        item.driveUrl !== "https://drive.google.com" &&
        !attachments.some((a) => a.url === item.driveUrl) &&
        !links.some((l) => l.url === item.driveUrl),
    );
    const totalResources =
      attachments.length + links.length + (isStandaloneDriveUrl ? 1 : 0);
    const hasAnyResource = totalResources > 0;
    const hasMultipleResources = totalResources > 1;
    const hasDescription = Boolean(item.description && item.description.trim());

    const isExpandable = hasDescription || hasMultipleResources;
    const primaryAttachment = attachments.length > 0 ? attachments[0] : null;
    const primaryLink = links.length > 0 ? links[0] : null;

    const handleDownload = async (
      url: string,
      name?: string,
      type?: string,
    ) => {
      if (!url || downloadingUrl) return;
      try {
        setDownloadingUrl(url);
        await downloadAndSaveDocument(url, name, type);
      } finally {
        setDownloadingUrl(null);
      }
    };

    const handleOpen = async (
      url: string,
      name?: string,
      isExplicitLink?: boolean,
    ) => {
      if (!url) return;
      await openDocumentOrLink(url, name, isExplicitLink);
    };

    const handleCardPress = () => {
      if (isExpandable) {
        setIsExpanded((prev) => !prev);
        return;
      }

      if (primaryAttachment?.url) {
        void handleOpen(primaryAttachment.url, primaryAttachment.name);
        return;
      }
      if (primaryLink?.url) {
        void handleOpen(primaryLink.url, primaryLink.title || undefined, true);
        return;
      }
      if (item.driveUrl && item.driveUrl !== "https://drive.google.com") {
        void handleOpen(item.driveUrl, undefined, true);
      }
    };

    return (
      <View style={[styles.cardRow, isLast && styles.cardRowLast]}>
        <View style={styles.rowMain}>
          <TouchableOpacity
            style={styles.rowContent}
            activeOpacity={0.7}
            onPress={handleCardPress}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}, ${subtitle}, published ${formatCardDateTime(item.createdAt)}`}
          >
            <View
              style={[
                styles.badgeContainer,
                {
                  backgroundColor: theme.badgeBg,
                  borderColor: theme.badgeBorder,
                },
              ]}
            >
              {hasMultipleResources ? (
                <Feather
                  name="folder"
                  size={20}
                  color={colors.slate600}
                  importantForAccessibility="no"
                />
              ) : theme.iconFamily === "MaterialCommunityIcons" ? (
                <MaterialCommunityIcons
                  name={theme.iconName}
                  size={23}
                  color={theme.iconColor}
                  importantForAccessibility="no"
                />
              ) : (
                <Feather
                  name={theme.iconName}
                  size={20}
                  color={theme.iconColor}
                  importantForAccessibility="no"
                />
              )}
            </View>

            <View style={styles.textCol}>
              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>
              <View style={styles.subtitleRow}>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
                {isExpandable && (
                  <Feather
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={12}
                    color={colors.slate500}
                    style={{ marginLeft: 4 }}
                    importantForAccessibility="no"
                  />
                )}
              </View>
            </View>
          </TouchableOpacity>

          <View style={styles.rightCol}>
            <View style={styles.actionsRow}>
              {primaryAttachment ? (
                <TouchableOpacity
                  style={styles.downloadIconBtn}
                  onPress={() =>
                    void handleDownload(
                      primaryAttachment.url,
                      primaryAttachment.name,
                      primaryAttachment.type,
                    )
                  }
                  disabled={downloadingUrl === primaryAttachment.url}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Download ${primaryAttachment.name || "file"}`}
                >
                  {downloadingUrl === primaryAttachment.url ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.semantic.sky.accent}
                    />
                  ) : (
                    <Feather
                      name="download"
                      size={13}
                      color={colors.semantic.sky.accent}
                    />
                  )}
                </TouchableOpacity>
              ) : primaryLink ? (
                <TouchableOpacity
                  style={styles.linkIconBtn}
                  onPress={() =>
                    void handleOpen(
                      primaryLink.url,
                      primaryLink.title || undefined,
                      true,
                    )
                  }
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Open link ${primaryLink.title || primaryLink.url}`}
                >
                  <Feather
                    name="external-link"
                    size={13}
                    color={colors.semantic.sky.accent}
                  />
                </TouchableOpacity>
              ) : null}

              {canDelete && (
                <TouchableOpacity
                  onPress={() => onDelete(item.id, item.title, item)}
                  style={styles.deleteBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete material ${item.title}`}
                >
                  <Feather
                    name="trash-2"
                    size={13}
                    color={colors.semantic.red.solid}
                  />
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.dateText} numberOfLines={1}>
              {formatCardDateTime(item.createdAt)}
            </Text>
          </View>
        </View>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {item.description ? (
              <Text style={styles.descriptionText}>{item.description}</Text>
            ) : null}

            {hasAnyResource && (
              <View style={styles.unifiedCard}>
                {attachments.map((att, idx) => {
                  const subTheme = getFileTheme(att.type, att.name);
                  const isDownloadingThis = downloadingUrl === att.url;
                  const isLastItem =
                    idx === attachments.length - 1 &&
                    links.length === 0 &&
                    !isStandaloneDriveUrl;

                  return (
                    <View
                      key={`${att.url}-${idx}`}
                      style={[
                        styles.resourceRow,
                        isLastItem && styles.resourceRowLast,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.resourceRowMain}
                        activeOpacity={0.7}
                        onPress={() => void handleOpen(att.url, att.name)}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Open attachment ${att.name || `File ${idx + 1}`}`}
                      >
                        <View
                          style={[
                            styles.subFileIconDot,
                            { backgroundColor: subTheme.badgeBg },
                          ]}
                        >
                          {subTheme.iconFamily ===
                          "MaterialCommunityIcons" ? (
                            <MaterialCommunityIcons
                              name={subTheme.iconName}
                              size={16}
                              color={subTheme.iconColor}
                            />
                          ) : (
                            <Feather
                              name={subTheme.iconName}
                              size={14}
                              color={subTheme.iconColor}
                            />
                          )}
                        </View>

                        <View style={styles.subFileInfo}>
                          <Text style={styles.subFileName} numberOfLines={1}>
                            {att.name || `Attachment ${idx + 1}`}
                          </Text>
                          {att.size ? (
                            <Text style={styles.subFileSize}>
                              {formatFileSize(att.size)}
                            </Text>
                          ) : null}
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.subDownloadIconBtn}
                        activeOpacity={0.7}
                        onPress={() =>
                          void handleDownload(att.url, att.name, att.type)
                        }
                        disabled={isDownloadingThis}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Download attachment ${att.name || `File ${idx + 1}`}`}
                      >
                        {isDownloadingThis ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.semantic.sky.accent}
                          />
                        ) : (
                          <Feather
                            name="download"
                            size={16}
                            color={colors.semantic.sky.accent}
                          />
                        )}
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {links.map((lnk, idx) => {
                  const isLastItem =
                    idx === links.length - 1 && !isStandaloneDriveUrl;
                  return (
                    <TouchableOpacity
                      key={`${lnk.url}-${idx}`}
                      style={[
                        styles.resourceRow,
                        isLastItem && styles.resourceRowLast,
                      ]}
                      activeOpacity={0.7}
                      onPress={() =>
                        void handleOpen(lnk.url, lnk.title || undefined, true)
                      }
                      accessible={true}
                      accessibilityRole="link"
                      accessibilityLabel={`Open link ${lnk.title || lnk.url}`}
                    >
                      <View style={styles.subLinkIconDot}>
                        <Feather
                          name="link-2"
                          size={13}
                          color={colors.semantic.sky.accent}
                        />
                      </View>
                      <Text style={styles.subLinkText} numberOfLines={1}>
                        {lnk.title || lnk.url}
                      </Text>
                      <Feather
                        name="external-link"
                        size={13}
                        color={colors.semantic.sky.accent}
                        style={{ marginLeft: "auto" }}
                      />
                    </TouchableOpacity>
                  );
                })}

                {isStandaloneDriveUrl && (
                  <TouchableOpacity
                    style={[styles.resourceRow, styles.resourceRowLast]}
                    activeOpacity={0.75}
                    onPress={() =>
                      void handleOpen(item.driveUrl, undefined, true)
                    }
                    accessible={true}
                    accessibilityRole="link"
                    accessibilityLabel="Open primary resource link"
                  >
                    <View style={styles.subLinkIconDot}>
                      <Feather
                        name="link-2"
                        size={13}
                        color={colors.semantic.sky.accent}
                        importantForAccessibility="no"
                      />
                    </View>
                    <Text style={styles.subLinkText} numberOfLines={1}>
                      Open Primary Resource Link
                    </Text>
                    <Feather
                      name="arrow-up-right"
                      size={13}
                      color={colors.semantic.sky.accent}
                      style={{ marginLeft: "auto" }}
                      importantForAccessibility="no"
                    />
                  </TouchableOpacity>
                )}
              </View>
            )}

            <View style={styles.uploaderRow}>
              <Text style={styles.uploaderText}>
                Uploaded by {item.uploader?.name || "Member"}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  },
);
