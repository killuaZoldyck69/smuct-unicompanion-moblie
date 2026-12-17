import React from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";

import type { AttachmentItem, HubAnnouncementItem } from "@/features/hubs/types";
import { RichTextEditor } from "@/components/rich-text-editor";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { normalizeSafeStreamUrl } from "./stream/stream-logic";
import {
  BENTO_THEME,
  CAMPUS_TAGS,
} from "./stream/create-announcement.constants";
import { createAnnouncementStyles as styles } from "./stream/create-announcement.styles";
import { DriveUploadProgressCard } from "./DriveUploadProgressCard";
import { AnnouncementAttachmentsCard } from "./stream/AnnouncementAttachmentsCard";
import { useAnnouncementComposer } from "./stream/useAnnouncementComposer";

interface Props {
  isVisible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    content: string;
    attachedLinkUrl?: string | null;
    attachedLinkTitle?: string | null;
    attachments?: AttachmentItem[] | null;
    links?: { title: string; url: string }[] | null;
  }) => Promise<void> | void;
  isPending: boolean;
  initialData?: HubAnnouncementItem | null;
  courseTitle?: string;
}

export default function CreateAnnouncementModal({
  isVisible,
  onClose,
  onSubmit,
  isPending,
  initialData,
  courseTitle,
}: Props) {
  const insets = useSafeAreaInsets();
  const isKeyboardOpen = useSoftKeyboardOpen(isVisible);
  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);
  const composer = useAnnouncementComposer({
    isVisible,
    isPending,
    initialData,
    courseTitle,
    onSubmit,
  });

  const handleSaveLink = () => {
    const normalized = normalizeSafeStreamUrl(composer.tempLinkUrl);
    if (!normalized) {
      composer.setLinkUrlError(
        "Please enter a valid http:// or https:// web URL.",
      );
      return;
    }
    composer.setLinkUrlError(null);
    composer.setLinkUrl(normalized);
    composer.setLinkTitle(composer.tempLinkTitle.trim());
    composer.setIsLinkDrawerOpen(false);
  };

  const handleClose = () => {
    if (isPending || composer.isUploadingFiles) return;
    composer.cleanupUnsavedDriveFiles();
    onClose();
  };

  return (
    <Modal
      visible={nativeVisible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={handleClose}
    >
      {nativeVisible ? <ExpoStatusBar style="dark" /> : null}

      <View
        style={[
          styles.container,
          {
            paddingTop: Platform.OS === "android" ? insets.top : 0,
            paddingBottom: 0,
          },
        ]}
        accessibilityViewIsModal={true}
      >
        <ModalKeyboardAvoidingView
          enabled={nativeVisible}
          statusBarTranslucent
          style={{ flex: 1 }}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <Text
                style={styles.headerTitle}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {composer.isEditing ? "Edit Announcement" : "New Announcement"}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              disabled={isPending || composer.isUploadingFiles}
              style={styles.closeBtn}
              hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel announcement"
            >
              <Feather
                name="x"
                size={20}
                color={BENTO_THEME.deepNavy}
                importantForAccessibility="no"
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroBanner}>
              <View style={styles.heroIconCircle}>
                <Feather
                  name="radio"
                  size={16}
                  color={BENTO_THEME.mintSubtext}
                  importantForAccessibility="no"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroTitle}>Class Broadcast</Text>
                <Text style={styles.heroSubtitle}>
                  Instantly visible to all students & faculty in this course hub
                </Text>
              </View>
            </View>

            <View style={styles.sectionHeaderRow}>
              <Feather
                name="tag"
                size={12}
                color={BENTO_THEME.subtleText}
                style={{ marginRight: 5 }}
                importantForAccessibility="no"
              />
              <Text style={styles.sectionLabel}>CAMPUS TOPICS & PRESETS</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tagsRow}
              style={{ marginBottom: 14 }}
            >
              {CAMPUS_TAGS.map((t) => (
                <TouchableOpacity
                  key={t.label}
                  onPress={() => composer.handleApplyTag(t.prefix)}
                  hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
                  style={[
                    styles.tagPill,
                    { backgroundColor: t.bg, borderColor: t.border },
                  ]}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Insert ${t.label} tag`}
                >
                  <Feather
                    name={t.icon}
                    size={11}
                    color={t.text}
                    style={{ marginRight: 4 }}
                    importantForAccessibility="no"
                  />
                  <Text
                    style={[styles.tagPillText, { color: t.text }]}
                    maxFontSizeMultiplier={1.25}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.bentoCard}>
              <View style={styles.bentoCardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <View style={styles.cardIndicatorDot} />
                  <Text style={styles.cardHeaderLabel}>
                    ANNOUNCEMENT MESSAGE
                  </Text>
                </View>
                <View style={styles.charCountBadge}>
                  <Text
                    style={styles.charCountText}
                    maxFontSizeMultiplier={1.25}
                  >
                    {composer.contentLength} / 2000
                  </Text>
                </View>
              </View>

              <RichTextEditor
                initialValue={composer.content}
                onChange={composer.handleEditorChange}
                onLengthChange={composer.setContentLength}
                placeholder="Share an announcement with your class..."
                minHeight={170}
                accentColor={BENTO_THEME.deepNavy}
                showJustify={false}
                showHelperText={false}
              />

              {composer.plainTextContent.length > 0 && (
                <View style={styles.bentoCardFooter}>
                  <TouchableOpacity
                    onPress={() => composer.handleEditorChange("", "")}
                    style={styles.clearBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear announcement text"
                  >
                    <Feather
                      name="trash-2"
                      size={12}
                      color={colors.slate600}
                      style={{ marginRight: 4 }}
                      importantForAccessibility="no"
                    />
                    <Text style={styles.clearBtnText}>Clear text</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <AnnouncementAttachmentsCard
              attachments={composer.attachments}
              isUploadingFiles={composer.isUploadingFiles}
              isPending={isPending}
              linkUrl={composer.linkUrl}
              linkTitle={composer.linkTitle}
              isLinkDrawerOpen={composer.isLinkDrawerOpen}
              tempLinkUrl={composer.tempLinkUrl}
              tempLinkTitle={composer.tempLinkTitle}
              linkUrlError={composer.linkUrlError}
              onPickFiles={composer.handlePickFiles}
              onRemoveAttachment={composer.handleRemoveAttachment}
              onOpenLinkDrawer={composer.handleOpenLinkDrawer}
              onCancelLink={composer.handleCancelLink}
              onSaveLink={handleSaveLink}
              onRemoveLink={composer.handleRemoveLink}
              onChangeTempLinkUrl={(text) => {
                composer.setTempLinkUrl(text);
                if (composer.linkUrlError) composer.setLinkUrlError(null);
              }}
              onChangeTempLinkTitle={composer.setTempLinkTitle}
              driveState={composer.googleDrive}
            />
          </ScrollView>

          <View
            style={[
              styles.bottomBar,
              {
                paddingBottom: isKeyboardOpen
                  ? 10
                  : Math.max(insets.bottom, 10),
              },
            ]}
          >
            <DriveUploadProgressCard progress={composer.uploadProgress} />
            <TouchableOpacity
              onPress={composer.handleSubmit}
              disabled={
                !composer.canSubmit || isPending || composer.isUploadingFiles
              }
              style={[
                styles.publishBtn,
                (!composer.canSubmit ||
                  isPending ||
                  composer.isUploadingFiles) &&
                  styles.publishBtnDisabled,
              ]}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                composer.isEditing ? "Save changes" : "Publish announcement"
              }
            >
              {isPending || composer.isUploadingFiles ? (
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.publishBtnText}>
                    {composer.isUploadingFiles
                      ? composer.uploadProgress
                        ? `Uploading ${composer.uploadProgress.overallPercent}%`
                        : "Uploading attachments..."
                      : composer.isEditing
                      ? "Saving changes..."
                      : "Publishing..."}
                  </Text>
                </View>
              ) : (
                <>
                  <Feather
                    name="send"
                    size={16}
                    color={composer.canSubmit ? colors.white : colors.slate600}
                    style={{ marginRight: 8 }}
                    importantForAccessibility="no"
                  />
                  <Text
                    style={[
                      styles.publishBtnText,
                      !composer.canSubmit && styles.publishBtnTextDisabled,
                    ]}
                    maxFontSizeMultiplier={1.25}
                  >
                    {composer.isEditing
                      ? "Save Changes"
                      : "Publish Announcement"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ModalKeyboardAvoidingView>
      </View>
      {nativeVisible ? (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      ) : null}
    </Modal>
  );
}
