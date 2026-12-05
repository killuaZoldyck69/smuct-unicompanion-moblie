import React from "react";
import { View, Text, Modal, TouchableOpacity } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { NOTICE_COLORS } from "../constants";
import { NormalizedNotice } from "../types";
import { useNoticeComposer } from "./authoring/use-notice-composer";
import { NoticeComposeStep } from "./authoring/NoticeComposeStep";
import { NoticePreviewStep } from "./authoring/NoticePreviewStep";
import { authoringStyles as styles } from "./authoring/authoring-styles";

export interface CreateNoticeModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (mode: "create" | "edit") => void;
  noticeToEdit?: NormalizedNotice | null;
}

export const CreateNoticeModal = React.memo(function CreateNoticeModal({
  visible,
  onClose,
  onSuccess,
  noticeToEdit,
}: CreateNoticeModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "dark-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);

  const composer = useNoticeComposer({
    visible,
    noticeToEdit,
    onClose,
    onSuccess,
  });

  if (!visible) return null;

  return (
    <Modal
      visible={modalVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      onRequestClose={composer.handleRequestClose}
    >
      <SafeAreaView
        style={styles.fullScreenContainer}
        edges={["top", "left", "right"]}
        accessibilityViewIsModal={true}
      >
        <View style={styles.topHeader}>
          {composer.step === "preview" ? (
            <TouchableOpacity
              onPress={composer.handleBackToCompose}
              disabled={composer.isPending}
              style={styles.circleBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Back to compose draft"
              activeOpacity={0.7}
            >
              <Feather
                name="arrow-left"
                size={19}
                color={NOTICE_COLORS.deepNavy}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={composer.handleClose}
              disabled={composer.isPending}
              style={styles.circleBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close notice modal"
              activeOpacity={0.7}
            >
              <Feather name="x" size={19} color={NOTICE_COLORS.deepNavy} />
            </TouchableOpacity>
          )}

          <View style={styles.headerTitleGroup}>
            <Text
              style={styles.headerTitle}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {composer.step === "preview"
                ? "Official Notice Preview"
                : composer.isEditing
                  ? "Edit Official Notice"
                  : "Draft Official Notice"}
            </Text>
            <View
              style={[
                styles.stepBadge,
                composer.step === "preview"
                  ? styles.previewBadge
                  : styles.draftBadge,
              ]}
            >
              <Text
                style={[
                  styles.stepBadgeText,
                  composer.step === "preview"
                    ? styles.previewBadgeText
                    : styles.draftBadgeText,
                ]}
                maxFontSizeMultiplier={1.25}
              >
                {composer.step === "preview"
                  ? "STUDENT & TEACHER VIEW"
                  : composer.isEditing
                    ? "EDITING DRAFT"
                    : "DRAFT COMPOSITION"}
              </Text>
            </View>
          </View>

          <View style={styles.stepPill}>
            <Text style={styles.stepPillText} maxFontSizeMultiplier={1.25}>
              {composer.step === "compose" ? "1 / 2" : "2 / 2"}
            </Text>
          </View>
        </View>

        {composer.step === "compose" ? (
          <NoticeComposeStep
            isEditing={composer.isEditing}
            title={composer.title}
            onChangeTitle={composer.setTitle}
            referenceNo={composer.referenceNo}
            onChangeReferenceNo={composer.setReferenceNo}
            category={composer.category}
            onSelectCategory={composer.setCategory}
            body={composer.body}
            bodyPlainLength={composer.bodyPlainLength}
            onChangeBody={composer.handleBodyChange}
            issuerName={composer.issuerName}
            onChangeIssuerName={composer.setIssuerName}
            issuerDesignation={composer.issuerDesignation}
            onChangeIssuerDesignation={composer.setIssuerDesignation}
            copyTo={composer.copyTo}
            ccInput={composer.ccInput}
            onChangeCcInput={composer.setCcInput}
            onAddCc={composer.handleAddCc}
            onRemoveCc={composer.handleRemoveCc}
            hasRestoredDraft={composer.hasRestoredDraft}
            draftSavedTime={composer.draftSavedTime}
            onDiscardDraft={composer.handleDiscardDraft}
            onSaveDraft={composer.handleSaveDraft}
            onCancel={composer.handleClose}
            onProceedToPreview={composer.handleProceedToPreview}
            bottomInset={insets.bottom}
          />
        ) : (
          <NoticePreviewStep
            title={composer.title}
            referenceNo={composer.referenceNo}
            body={composer.body}
            issuerName={composer.issuerName}
            issuerDesignation={composer.issuerDesignation}
            copyTo={composer.copyTo}
            previewTheme={composer.previewTheme}
            previewDateLabel={composer.previewDateLabel}
            isEditing={composer.isEditing}
            isPending={composer.isPending}
            bottomInset={insets.bottom}
            onBackToCompose={composer.handleBackToCompose}
            onPublish={composer.handlePublish}
          />
        )}
      </SafeAreaView>
      <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
    </Modal>
  );
});
