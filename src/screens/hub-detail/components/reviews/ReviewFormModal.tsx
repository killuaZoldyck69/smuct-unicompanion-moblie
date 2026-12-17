import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import {
  getReviewQuestionLabel,
  MAX_REVIEW_ANSWER_LENGTH,
  MAX_REVIEW_COMMENT_LENGTH,
} from "./reviews-logic";
import { fontFamily, RATING_LABELS } from "./types";

interface ReviewFormModalProps {
  isVisible: boolean;
  isEditMode: boolean;
  rating: number;
  setRating: (rating: number) => void;
  comment: string;
  setComment: (comment: string) => void;
  answers: Record<string, string>;
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  reviewQuestions: string[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: () => void;
}

export const ReviewFormModal: React.FC<ReviewFormModalProps> = React.memo(
  ({
    isVisible,
    isEditMode,
    rating,
    setRating,
    comment,
    setComment,
    answers,
    setAnswers,
    reviewQuestions,
    isSubmitting,
    onClose,
    onSubmit,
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
            onPress={isSubmitting ? undefined : onClose}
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
                    {isEditMode ? "Edit Your Evaluation" : "Course Evaluation"}
                  </Text>
                  <Text style={styles.modalSub} numberOfLines={1}>
                    {isEditMode
                      ? "Update your confidential rating"
                      : "100% confidential & anonymous"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.modalCloseBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  disabled={isSubmitting}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close evaluation form"
                >
                  <Feather name="x" size={18} color={colors.navyInk} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={{ paddingBottom: 16 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.privacyBanner}>
                  <Feather
                    name="shield"
                    size={16}
                    color={colors.semantic.sky.accent}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.privacyBannerText}>
                    100% Anonymous. Neither your name, email, nor student ID will ever be revealed
                    to the instructor or peers.
                  </Text>
                </View>

                <Text style={styles.inputLabel}>Overall Experience Rating *</Text>
                <View style={styles.starPickerContainer}>
                  <View style={styles.starPickerRow}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <TouchableOpacity
                        key={s}
                        onPress={() => setRating(s)}
                        style={styles.starTouch}
                        hitSlop={6}
                        activeOpacity={0.7}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Rate ${s} star${s > 1 ? "s" : ""}`}
                        accessibilityState={{ selected: s <= rating }}
                      >
                        <Ionicons
                          name="star"
                          size={32}
                          color={
                            s <= rating
                              ? colors.semantic.amber.solid
                              : colors.slate300
                          }
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.starRatingCaption}>
                    {RATING_LABELS[rating] || `${rating} Stars`}
                  </Text>
                </View>

                <Text style={styles.inputLabel}>Detailed Feedback</Text>
                <TextInput
                  style={[styles.input, { height: 95, textAlignVertical: "top" }]}
                  placeholder="Share constructive feedback regarding lectures, course materials, clarity, or grading..."
                  placeholderTextColor={colors.slate400}
                  value={comment}
                  onChangeText={setComment}
                  maxLength={MAX_REVIEW_COMMENT_LENGTH}
                  multiline
                  accessibilityLabel="Detailed course feedback"
                />

                {reviewQuestions.length > 0 && (
                  <View style={styles.optionalQuestionsSection}>
                    <View style={styles.optionalSectionHeader}>
                      <Text style={styles.optionalSectionTitle}>
                        Evaluation Questions
                      </Text>
                      <Text style={styles.optionalSectionBadge}>Optional</Text>
                    </View>
                    <Text style={styles.optionalSectionSubtitle}>
                      The instructor added these questions to better understand student experience:
                    </Text>

                    {reviewQuestions.map((q, idx) => (
                      <View key={`${q}-${idx}`} style={{ marginTop: 12 }}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            marginBottom: 6,
                          }}
                        >
                          <Text style={styles.questionTextLabel}>
                            {getReviewQuestionLabel(
                              String(idx),
                              idx,
                              reviewQuestions,
                            )}
                          </Text>
                          <Text style={styles.optionalMiniBadge}>(Optional)</Text>
                        </View>
                        <TextInput
                          style={styles.input}
                          placeholder="Your answer (optional)..."
                          placeholderTextColor={colors.slate400}
                          maxLength={MAX_REVIEW_ANSWER_LENGTH}
                          accessibilityLabel={getReviewQuestionLabel(
                            String(idx),
                            idx,
                            reviewQuestions,
                          )}
                          value={
                            answers[String(idx)] ??
                            answers[idx] ??
                            answers[q] ??
                            ""
                          }
                          onChangeText={(val) =>
                            setAnswers((prev) => {
                              const updated = { ...prev };
                              if (q in updated) delete updated[q];
                              updated[String(idx)] = val;
                              return updated;
                            })
                          }
                        />
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.submitConfirmBtn}
                  onPress={onSubmit}
                  disabled={isSubmitting}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isEditMode
                      ? "Save evaluation changes"
                      : "Submit anonymous evaluation"
                  }
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.submitConfirmBtnText}>
                      {isEditMode
                        ? "Save Changes"
                        : "Submit Anonymous Evaluation"}
                    </Text>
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
  privacyBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.semantic.sky.soft,
  },
  privacyBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    color: colors.semantic.sky.deep,
    fontWeight: "600",
    lineHeight: 16,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
    marginBottom: 8,
  },
  starPickerContainer: {
    alignItems: "center",
    backgroundColor: colors.profileSurface,
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: 16,
  },
  starPickerRow: {
    flexDirection: "row",
    gap: 8,
  },
  starTouch: {
    padding: 4,
  },
  starRatingCaption: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.semantic.amber.deep,
    marginTop: 6,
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
  optionalQuestionsSection: {
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  optionalSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  optionalSectionTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.navyInk,
  },
  optionalSectionBadge: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
    backgroundColor: colors.semantic.blue.tint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  optionalSectionSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 2,
    marginBottom: 6,
  },
  questionTextLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
    flexShrink: 1,
  },
  optionalMiniBadge: {
    fontFamily,
    fontSize: 10,
    color: colors.slate500,
    marginLeft: 6,
  },
  scrollArea: {
    marginTop: 8,
    flexShrink: 1,
  },
  modalFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    backgroundColor: colors.white,
  },
  submitConfirmBtn: {
    backgroundColor: colors.navyInk,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  submitConfirmBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
  },
});
