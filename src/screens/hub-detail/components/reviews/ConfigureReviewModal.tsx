import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import {
  MAX_REVIEW_QUESTION_LENGTH,
  MAX_REVIEW_QUESTIONS,
} from "./reviews-logic";
import { fontFamily } from "./types";

interface ConfigureReviewModalProps {
  isVisible: boolean;
  settingsOpen: boolean;
  setSettingsOpen: (val: boolean) => void;
  customQuestions: string[];
  newQuestionText: string;
  setNewQuestionText: (text: string) => void;
  isSaving: boolean;
  onAddQuestion: () => void;
  onRemoveQuestion: (idx: number) => void;
  onClose: () => void;
  onSave: () => void;
}

export const ConfigureReviewModal: React.FC<ConfigureReviewModalProps> = React.memo(
  ({
    isVisible,
    settingsOpen,
    setSettingsOpen,
    customQuestions,
    newQuestionText,
    setNewQuestionText,
    isSaving,
    onAddQuestion,
    onRemoveQuestion,
    onClose,
    onSave,
  }) => {
    const insets = useSafeAreaInsets();
    useModalStatusBar(isVisible, "light-content", "dark-content");
    const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

    if (!isVisible && !nativeVisible) return null;

    return (
      <Modal
        visible={nativeVisible}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={onClose}
      >
        {isVisible && <ExpoStatusBar style="light" />}
        <View
          style={[
            styles.modalBackdrop,
            { paddingTop: Math.max(insets.top + 16, 44) },
          ]}
          accessibilityViewIsModal={true}
        >
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={isSaving ? undefined : onClose}
            accessible={false}
          />

          <ModalKeyboardAvoidingView
            enabled={isVisible}
            statusBarTranslucent={true}
            style={styles.keyboardWrap}
          >
            <View
              style={[
                styles.modalSheet,
                { paddingBottom: Math.max(insets.bottom, 12) + 8 },
              ]}
            >
              <View style={styles.dragHandleWrap}>
                <View style={styles.dragHandle} />
              </View>

              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle} numberOfLines={1}>
                    Evaluation Settings
                  </Text>
                  <Text style={styles.modalSub} numberOfLines={1}>
                    Configure student evaluation & questions
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.modalCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  disabled={isSaving}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close evaluation settings"
                >
                  <Feather name="x" size={18} color={colors.navyInk} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
              >
                <View style={styles.switchRow}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.switchTitle}>Allow Student Evaluations</Text>
                    <Text style={styles.switchSubtitle}>
                      When active, students enrolled in this hub can submit anonymous evaluations.
                    </Text>
                  </View>
                  <Switch
                    value={settingsOpen}
                    onValueChange={setSettingsOpen}
                    trackColor={{
                      false: colors.slate300,
                      true: colors.semantic.emerald.solid,
                    }}
                    thumbColor={colors.white}
                    accessibilityLabel="Allow Student Evaluations"
                  />
                </View>

                <View style={{ marginTop: 20 }}>
                  <Text style={styles.inputLabel}>
                    Optional Evaluation Questions ({customQuestions.length}/{MAX_REVIEW_QUESTIONS})
                  </Text>
                  <Text style={styles.settingsSectionSubtitle}>
                    Add specific questions for students. Questions are optional for students to answer.
                  </Text>

                  {customQuestions.map((q, idx) => (
                    <View key={`${q}-${idx}`} style={styles.questionItemRow}>
                      <View style={styles.questionNumBadge}>
                        <Text style={styles.questionNumText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.questionItemText} numberOfLines={2}>
                        {q}
                      </Text>
                      <TouchableOpacity
                        onPress={() => onRemoveQuestion(idx)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove question ${idx + 1}`}
                      >
                        <Feather
                          name="trash-2"
                          size={15}
                          color={colors.semantic.red.solid}
                        />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <View style={styles.addQuestionRow}>
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                      placeholder="e.g. How effective were the lab sessions?"
                      placeholderTextColor={colors.slate400}
                      value={newQuestionText}
                      onChangeText={setNewQuestionText}
                      maxLength={MAX_REVIEW_QUESTION_LENGTH}
                      onSubmitEditing={onAddQuestion}
                      returnKeyType="done"
                      accessibilityLabel="New evaluation question"
                    />
                    <TouchableOpacity
                      style={styles.addQuestionBtn}
                      hitSlop={4}
                      onPress={onAddQuestion}
                      activeOpacity={0.8}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Add evaluation question"
                    >
                      <Feather name="plus" size={18} color={colors.white} />
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.saveSettingsBtn}
                  onPress={onSave}
                  disabled={isSaving}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Save evaluation settings"
                >
                  {isSaving ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.saveSettingsBtnText}>Save Settings</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ModalKeyboardAvoidingView>
        </View>
        {isVisible && (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        )}
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
  },
  backdropTap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  keyboardWrap: {
    width: "100%",
    justifyContent: "flex-end",
    maxHeight: "100%",
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: "100%",
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  dragHandleWrap: {
    alignItems: "center",
    paddingVertical: 8,
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: colors.slate300,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
    paddingBottom: 12,
  },
  modalTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
  },
  modalSub: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    fontWeight: "500",
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  switchTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.navyInk,
  },
  switchSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 2,
    lineHeight: 15,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
    marginBottom: 6,
  },
  settingsSectionSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginBottom: 10,
  },
  questionItemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.slate100,
  },
  questionNumBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  questionNumText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
  },
  questionItemText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.navyInk,
    fontWeight: "600",
    marginRight: 8,
  },
  addQuestionRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: colors.navyInk,
    marginBottom: 14,
  },
  addQuestionBtn: {
    backgroundColor: colors.navyInk,
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollArea: {
    marginTop: 10,
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  modalFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    backgroundColor: colors.white,
  },
  saveSettingsBtn: {
    backgroundColor: colors.navyInk,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  saveSettingsBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
  },
});
