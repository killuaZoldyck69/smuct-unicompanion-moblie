import React from "react";
import { StyleSheet, Modal, Platform, ScrollView } from "react-native";
import {
  useSafeAreaInsets,
  SafeAreaView,
} from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import Toast from "react-native-toast-message";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import {
  CreateCourseworkModalProps,
  BENTO,
  CourseworkHeader,
  CourseworkHeroBanner,
  CourseworkTitleInput,
  CourseworkTypeSelector,
  CourseworkSubmissionMethod,
  CourseworkMarksInput,
  CourseworkDeadlineSection,
  CourseworkLateSubmissionToggle,
  CourseworkAttachmentsSection,
  CourseworkInstructionsInput,
  CourseworkSubmitBar,
  useCourseworkForm,
} from "./create-coursework";

export default function CreateCourseworkModal({
  isVisible,
  onClose,
  onSubmit,
  isPending,
  courseTitle,
}: CreateCourseworkModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const {
    form,
    setForm,
    deadline,
    setDeadline,
    attachments,
    links,
    isUploading,
    uploadProgress,
    googleDrive,
    isFormValid,
    handleClose,
    handleSubmit,
    handleAddAttachments,
    handleRemoveAttachment,
    handleAddLink,
    handleRemoveLink,
  } = useCourseworkForm({
    mode: "create",
    isVisible,
    isPending,
    courseTitle,
    onClose,
    onSubmit,
  });

  return (
    <Modal
      visible={nativeVisible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={handleClose}
    >
      {isVisible && <ExpoStatusBar style="dark" />}

      <SafeAreaView
        style={styles.container}
        edges={["top"]}
        accessibilityViewIsModal={true}
      >
        <ModalKeyboardAvoidingView
          enabled={isVisible}
          statusBarTranslucent={true}
          style={styles.keyboardContainer}
        >
          <CourseworkHeader
            onClose={handleClose}
            isPending={isPending}
            isUploading={isUploading}
          />

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <CourseworkHeroBanner />

            <CourseworkTypeSelector
              selectedType={form.type}
              onSelectType={(t) => setForm((prev) => ({ ...prev, type: t }))}
            />

            <CourseworkTitleInput
              value={form.title}
              onChangeText={(t) => setForm((prev) => ({ ...prev, title: t }))}
            />

            <CourseworkMarksInput
              value={form.totalMarks}
              onChangeText={(m) =>
                setForm((prev) => ({ ...prev, totalMarks: m }))
              }
            />

            <CourseworkInstructionsInput
              value={form.description}
              onChangeText={(description) =>
                setForm((prev) => ({ ...prev, description }))
              }
            />

            <CourseworkAttachmentsSection
              attachments={attachments}
              onAddAttachments={handleAddAttachments}
              onRemoveAttachment={handleRemoveAttachment}
              links={links}
              onAddLink={handleAddLink}
              onRemoveLink={handleRemoveLink}
              isUploading={isUploading}
              driveState={googleDrive}
            />

            <CourseworkSubmissionMethod
              selectedMethod={form.submissionType}
              onSelectMethod={(m) =>
                setForm((prev) => ({ ...prev, submissionType: m }))
              }
            />

            <CourseworkDeadlineSection
              deadline={deadline}
              onChangeDeadline={setDeadline}
            />

            <CourseworkLateSubmissionToggle
              value={form.allowLateSubmission}
              onToggle={(enabled) =>
                setForm((prev) => ({ ...prev, allowLateSubmission: enabled }))
              }
            />
          </ScrollView>

          <CourseworkSubmitBar
            onSubmit={handleSubmit}
            isFormValid={isFormValid}
            isPending={isPending}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            bottomInset={insets.bottom}
          />
        </ModalKeyboardAvoidingView>
      </SafeAreaView>
      {isVisible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  keyboardContainer: {
    flex: 1,
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 30,
  },
});
