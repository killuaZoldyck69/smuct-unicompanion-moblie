import React, { useRef } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";

import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { GoogleDriveConnectPrompt } from "./GoogleDriveConnectPrompt";
import {
  MAX_MATERIAL_DESCRIPTION_LENGTH,
  MAX_MATERIAL_LINKS,
  MAX_MATERIAL_TITLE_LENGTH,
  normalizeSafeMaterialUrl,
} from "./materials-logic";
import { uploadMaterialStyles as styles } from "./upload-modal/styles";
import type { UploadMaterialModalProps } from "./upload-modal/types";
import { DriveUploadProgressCard } from "../DriveUploadProgressCard";
import { MaterialAttachmentsSection } from "./upload-modal/MaterialAttachmentsSection";
import { useMaterialUpload } from "./upload-modal/useMaterialUpload";

export const UploadMaterialModal: React.FC<UploadMaterialModalProps> =
  React.memo(
    ({
      isVisible,
      onClose,
      onSubmit,
      isPending,
      canManage,
      initialTab,
      courseTitle,
    }) => {
      const insets = useSafeAreaInsets();
      const isKeyboardOpen = useSoftKeyboardOpen(isVisible);
      const descriptionInputRef = useRef<TextInput>(null);
      useModalStatusBar(isVisible, "dark-content", "dark-content");
      const nativeVisible = useStatusBarSyncedModalVisible(isVisible);
      const upload = useMaterialUpload({
        isVisible,
        isPending,
        canManage,
        initialTab,
        courseTitle,
        onClose,
        onSubmit,
      });

      const handleAddLink = () => {
        if (upload.links.length >= MAX_MATERIAL_LINKS) {
          Toast.show({
            type: "error",
            text1: `Maximum ${MAX_MATERIAL_LINKS} links`,
            text2: `You can attach at most ${MAX_MATERIAL_LINKS} links per material.`,
            visibilityTime: 3000,
          });
          return;
        }

        const normalizedUrl = normalizeSafeMaterialUrl(upload.tempLinkUrl);
        if (!normalizedUrl) {
          upload.setLinkUrlError(
            "Please enter a valid http:// or https:// web URL.",
          );
          return;
        }

        const linkTitle = upload.tempLinkTitle.trim() || normalizedUrl;
        upload.setLinks((prev) => [
          ...prev,
          { url: normalizedUrl, title: linkTitle },
        ]);

        Toast.show({
          type: "success",
          text1: "Resource Link Added",
          text2: `"${linkTitle}" has been attached.`,
          visibilityTime: 2500,
        });

        upload.setTempLinkUrl("");
        upload.setTempLinkTitle("");
        upload.setLinkUrlError(null);
        upload.setIsLinkDrawerOpen(false);
      };

      return (
        <Modal
          visible={nativeVisible}
          animationType="slide"
          presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          onRequestClose={upload.handleClose}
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
              style={styles.keyboardFill}
            >
              <View style={styles.header}>
                  <View style={styles.headerLeft}>
                    <View style={styles.iconCircle}>
                      <Feather
                        name={upload.isStudentNote ? "file-text" : "book-open"}
                        size={16}
                        color={colors.navyInk}
                        importantForAccessibility="no"
                      />
                    </View>
                    <View style={styles.headerTitleWrap}>
                      <Text style={styles.headerTitle} numberOfLines={1}>
                        {canManage && !upload.isStudentNote
                          ? "Upload Course Material"
                          : "Share Student Resource"}
                      </Text>
                      <Text style={styles.headerSubtitle} numberOfLines={1}>
                        {canManage && !upload.isStudentNote
                          ? "Publish official lecture & course syllabus files"
                          : "Contribute study guides, papers & student notes"}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={upload.handleClose}
                    disabled={isPending || upload.isUploadingFiles}
                    style={styles.closeBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Close upload modal"
                  >
                    <Feather
                      name="x"
                      size={20}
                      color={colors.navyInk}
                      importantForAccessibility="no"
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.formScroll}
                  contentContainerStyle={styles.scrollContent}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {canManage && (
                    <View style={styles.typeSelectorWrapper}>
                      <Text style={styles.fieldLabel}>PUBLISH DESTINATION</Text>
                      <View
                        style={styles.typeSwitcher}
                        accessibilityRole="tablist"
                      >
                        <TouchableOpacity
                          style={[
                            styles.typeSwitchBtn,
                            !upload.isStudentNote && styles.typeSwitchBtnActive,
                          ]}
                          onPress={() => upload.setIsStudentNote(false)}
                          activeOpacity={0.8}
                          accessible={true}
                          accessibilityRole="tab"
                          accessibilityLabel="Publish to Course Material"
                          accessibilityState={{
                            selected: !upload.isStudentNote,
                          }}
                        >
                          <Feather
                            name="book-open"
                            size={13}
                            color={
                              !upload.isStudentNote
                                ? colors.navyInk
                                : colors.slate500
                            }
                            style={{ marginRight: 6 }}
                            importantForAccessibility="no"
                          />
                          <Text
                            style={[
                              styles.typeSwitchText,
                              !upload.isStudentNote &&
                                styles.typeSwitchTextActive,
                            ]}
                            maxFontSizeMultiplier={1.2}
                          >
                            Course Material
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.typeSwitchBtn,
                            upload.isStudentNote && styles.typeSwitchBtnActive,
                          ]}
                          onPress={() => upload.setIsStudentNote(true)}
                          activeOpacity={0.8}
                          accessible={true}
                          accessibilityRole="tab"
                          accessibilityLabel="Publish to Student Resources"
                          accessibilityState={{
                            selected: upload.isStudentNote,
                          }}
                        >
                          <Feather
                            name="users"
                            size={13}
                            color={
                              upload.isStudentNote
                                ? colors.navyInk
                                : colors.slate500
                            }
                            style={{ marginRight: 6 }}
                            importantForAccessibility="no"
                          />
                          <Text
                            style={[
                              styles.typeSwitchText,
                              upload.isStudentNote &&
                                styles.typeSwitchTextActive,
                            ]}
                            maxFontSizeMultiplier={1.2}
                          >
                            Student Resources
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  <GoogleDriveConnectPrompt
                    isConnected={upload.googleDrive.isConnected}
                    isLoading={upload.googleDrive.isLoading}
                    userEmail={upload.googleDrive.email}
                    isConnecting={upload.googleDrive.isConnecting}
                    isDisconnecting={upload.googleDrive.isDisconnecting}
                    disabled={isPending || upload.isUploadingFiles}
                    onConnect={upload.googleDrive.connect}
                    onSwitch={upload.googleDrive.switchAccount}
                    onDisconnect={upload.googleDrive.disconnect}
                  />

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>TITLE *</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="e.g. Chapter 4 Lecture Slides / Past Midterm Papers"
                      placeholderTextColor={colors.slate400}
                      value={upload.title}
                      onChangeText={upload.setTitle}
                      maxLength={MAX_MATERIAL_TITLE_LENGTH}
                      returnKeyType="next"
                      onSubmitEditing={() => descriptionInputRef.current?.focus()}
                      accessible={true}
                      accessibilityLabel="Material title"
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>
                      DESCRIPTION (OPTIONAL)
                    </Text>
                    <TextInput
                      ref={descriptionInputRef}
                      style={[styles.textInput, styles.textAreaInput]}
                      placeholder="Add brief notes, topics covered, or syllabus context..."
                      placeholderTextColor={colors.slate400}
                      value={upload.description}
                      onChangeText={upload.setDescription}
                      maxLength={MAX_MATERIAL_DESCRIPTION_LENGTH}
                      multiline={true}
                      numberOfLines={6}
                      textAlignVertical="top"
                      accessible={true}
                      accessibilityLabel="Material description"
                    />
                  </View>

                  <MaterialAttachmentsSection
                    attachedFiles={upload.attachedFiles}
                    links={upload.links}
                    totalAttached={upload.totalAttached}
                    isUploadingFiles={upload.isUploadingFiles}
                    isPending={isPending}
                    isLinkDrawerOpen={upload.isLinkDrawerOpen}
                    tempLinkUrl={upload.tempLinkUrl}
                    tempLinkTitle={upload.tempLinkTitle}
                    linkUrlError={upload.linkUrlError}
                    onPickFiles={upload.handlePickFiles}
                    onRemoveFile={upload.handleRemoveFile}
                    onToggleLinkDrawer={() =>
                      upload.setIsLinkDrawerOpen((prev) => !prev)
                    }
                    onCloseLinkDrawer={() => upload.setIsLinkDrawerOpen(false)}
                    onChangeTempLinkUrl={(text) => {
                      upload.setTempLinkUrl(text);
                      if (upload.linkUrlError) upload.setLinkUrlError(null);
                    }}
                    onChangeTempLinkTitle={upload.setTempLinkTitle}
                    onAddLink={handleAddLink}
                    onRemoveLink={upload.handleRemoveLink}
                  />
                </ScrollView>

                {upload.uploadProgress ? (
                  <View style={styles.progressWrap}>
                    <DriveUploadProgressCard progress={upload.uploadProgress} />
                  </View>
                ) : null}

                <View
                  style={[
                    styles.footerBar,
                    {
                      paddingBottom: isKeyboardOpen
                        ? 12
                        : Math.max(insets.bottom + 10, 14),
                    },
                  ]}
                >
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={upload.handleClose}
                    disabled={upload.isUploadingFiles || isPending}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel material upload"
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.submitBtn,
                      (!upload.title.trim() ||
                        upload.isUploadingFiles ||
                        isPending) &&
                        styles.submitBtnDisabled,
                    ]}
                    onPress={upload.handleSubmit}
                    disabled={
                      !upload.title.trim() ||
                      upload.isUploadingFiles ||
                      isPending
                    }
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Publish Material"
                  >
                    {isPending || upload.isUploadingFiles ? (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                          maxWidth: "100%",
                          paddingHorizontal: 8,
                        }}
                      >
                        <ActivityIndicator size="small" color={colors.white} />
                        <Text
                          style={[styles.submitBtnText, { flexShrink: 1 }]}
                          numberOfLines={1}
                        >
                          {upload.uploadProgress
                            ? `Uploading ${upload.uploadProgress.overallPercent}%`
                            : upload.uploadProgressText || "Publishing..."}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.submitBtnText}>Publish Material</Text>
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
    },
  );
