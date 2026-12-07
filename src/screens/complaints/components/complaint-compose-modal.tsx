import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_LIMITS,
  extractComplaintErrorMessage,
  hasComplaintDraftChanged,
  normalizeComplaintCategory,
  validateComplaintDraft,
  type ComplaintCategory,
} from "@/features/complaints/complaint-logic";
import {
  useCreateComplaint,
  useUpdateComplaint,
} from "@/features/complaints/useComplaints";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { COMPLAINT_THEME } from "../constants";
import type { PostCloseToastPayload } from "../hooks/use-complaints-controller";

interface ComplaintComposeModalProps {
  visible: boolean;
  complaintToEdit?: ComplaintItem | null;
  onClose: () => void;
  onSuccessToast?: (payload: PostCloseToastPayload) => void;
}

export const ComplaintComposeModal = React.memo(function ComplaintComposeModal({
  visible,
  complaintToEdit,
  onClose,
  onSuccessToast,
}: ComplaintComposeModalProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const isKeyboardOpen = useSoftKeyboardOpen(visible);

  useModalStatusBar(visible, "dark-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ComplaintCategory>("Facilities");
  const [isAnonymous, setIsAnonymous] = useState(false);

  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { mutateAsync: createComplaintAsync, isPending: isCreating } =
    useCreateComplaint();
  const { mutateAsync: updateComplaintAsync, isPending: isUpdating } =
    useUpdateComplaint();

  const isEditMode = Boolean(complaintToEdit);
  const isSaving = isCreating || isUpdating;

  useEffect(() => {
    if (!visible) return;
    submittingRef.current = false;
    if (complaintToEdit) {
      setTitle(complaintToEdit.title || "");
      setDescription(complaintToEdit.description || "");
      setCategory(
        normalizeComplaintCategory(complaintToEdit.category) ?? "Facilities",
      );
      setIsAnonymous(Boolean(complaintToEdit.isAnonymous));
    } else {
      setTitle("");
      setDescription("");
      setCategory("Facilities");
      setIsAnonymous(false);
    }
  }, [visible, complaintToEdit]);

  const resetForm = useCallback(() => {
    setTitle("");
    setDescription("");
    setCategory("Facilities");
    setIsAnonymous(false);
  }, []);

  const handleModalClose = useCallback(() => {
    if (isSaving || submittingRef.current) return;
    Keyboard.dismiss();
    onClose();
  }, [isSaving, onClose]);

  const handleSubmit = useCallback(async () => {
    if (isSaving || submittingRef.current) return;

    if (isOffline) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: "You're Offline",
        text2: "Reconnect to the internet before submitting your complaint.",
        visibilityTime: 3500,
      });
      return;
    }

    const validation = validateComplaintDraft({
      title,
      description,
      category,
      isAnonymous,
    });

    if (!validation.ok) {
      Toast.hide();
      Toast.show({
        type: "error",
        text1: validation.title,
        text2: validation.message,
        visibilityTime: 3500,
      });
      return;
    }

    Keyboard.dismiss();
    submittingRef.current = true;

    try {
      if (isEditMode && complaintToEdit) {
        if (!hasComplaintDraftChanged(complaintToEdit, validation.payload)) {
          resetForm();
          onClose();
          onSuccessToast?.({
            type: "info",
            text1: "No Changes",
            text2: "Your complaint details are already up to date.",
          });
          return;
        }
        await updateComplaintAsync({
          id: complaintToEdit.id,
          data: validation.payload,
        });
        if (!isMountedRef.current) return;
        resetForm();
        onClose();
        onSuccessToast?.({
          type: "success",
          text1: "Complaint Updated",
          text2: "Your grievance details have been updated successfully.",
        });
      } else {
        await createComplaintAsync(validation.payload);
        if (!isMountedRef.current) return;
        resetForm();
        onClose();
        onSuccessToast?.({
          type: "success",
          text1: "Complaint Submitted",
          text2: validation.payload.isAnonymous
            ? "Submitted anonymously to university administration."
            : "Your grievance has been filed successfully.",
        });
      }
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      Toast.hide();
      Toast.show({
        type: "error",
        text1: isEditMode ? "Update Failed" : "Submission Failed",
        text2: extractComplaintErrorMessage(err),
        visibilityTime: 4500,
      });
    } finally {
      submittingRef.current = false;
    }
  }, [
    category,
    complaintToEdit,
    createComplaintAsync,
    description,
    isAnonymous,
    isEditMode,
    isOffline,
    isSaving,
    onClose,
    onSuccessToast,
    resetForm,
    title,
    updateComplaintAsync,
  ]);

  const footerBottomPadding = isKeyboardOpen
    ? 12
    : Math.max(insets.bottom, 12) + 6;

  return (
    <Modal
      visible={syncedVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={handleModalClose}
    >
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        {/* Modal Top Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerIconCircle}>
              <Feather
                name={isEditMode ? "edit-2" : "file-text"}
                size={18}
                color={COMPLAINT_THEME.accent}
              />
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerTitle}>
                {isEditMode ? "Edit Complaint" : "File a Complaint"}
              </Text>
              <Text style={styles.headerSubtitle}>
                {isEditMode
                  ? "Update grievance details"
                  : "Submit a grievance to campus administration"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleModalClose}
            style={styles.closeBtn}
            activeOpacity={0.7}
            disabled={isSaving}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close form"
          >
            <Feather
              name="x"
              size={20}
              color={COMPLAINT_THEME.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <ModalKeyboardAvoidingView style={styles.keyboardAvoid}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isOffline && (
              <View
                style={styles.offlineBanner}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Feather
                  name="wifi-off"
                  size={14}
                  color={COMPLAINT_THEME.offlineAccent}
                />
                <Text style={styles.offlineBannerText}>
                  You are offline. Reconnect before submitting.
                </Text>
              </View>
            )}

            {/* Category Pills */}
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>CATEGORY</Text>
              <View
                style={styles.categorySelectRow}
                accessibilityRole="radiogroup"
                accessibilityLabel="Complaint category"
              >
                {COMPLAINT_CATEGORIES.map((cat) => {
                  const isSelected = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryChoice,
                        isSelected && styles.categoryChoiceActive,
                      ]}
                      onPress={() => setCategory(cat)}
                      disabled={isSaving}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={cat}
                    >
                      {isSelected && (
                        <Feather
                          name="check"
                          size={12}
                          color={COMPLAINT_THEME.white}
                          style={styles.checkIconGap}
                        />
                      )}
                      <Text
                        style={[
                          styles.categoryChoiceText,
                          isSelected && styles.categoryChoiceTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Anonymous Submission Switch Card */}
            <View style={styles.anonymousCard}>
              <View style={styles.anonymousLeft}>
                <View
                  style={[
                    styles.anonymousIconBadge,
                    isAnonymous && styles.anonymousIconBadgeActive,
                  ]}
                >
                  <Feather
                    name={isAnonymous ? "eye-off" : "user"}
                    size={16}
                    color={
                      isAnonymous
                        ? COMPLAINT_THEME.anonymousSolid
                        : COMPLAINT_THEME.textMuted
                    }
                  />
                </View>
                <View style={styles.anonymousTextWrap}>
                  <Text style={styles.anonymousTitle}>Submit Anonymously</Text>
                  <Text style={styles.anonymousSubtitle}>
                    {isAnonymous
                      ? "Your identity and profile details will remain hidden."
                      : "Your profile details will be attached."}
                  </Text>
                </View>
              </View>

              <Switch
                value={isAnonymous}
                onValueChange={setIsAnonymous}
                disabled={isSaving}
                trackColor={{
                  false: COMPLAINT_THEME.borderInput,
                  true: COMPLAINT_THEME.anonymousBorder,
                }}
                thumbColor={
                  isAnonymous
                    ? COMPLAINT_THEME.anonymousSolid
                    : COMPLAINT_THEME.white
                }
                accessibilityLabel="Submit complaint anonymously"
              />
            </View>

            {/* Title Input */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>TITLE</Text>
                <Text style={styles.charCount}>
                  {title.length}/{COMPLAINT_LIMITS.titleMax}
                </Text>
              </View>
              <TextInput
                style={styles.textInput}
                placeholder="Summary of the grievance..."
                placeholderTextColor={COMPLAINT_THEME.textMuted}
                value={title}
                onChangeText={setTitle}
                maxLength={COMPLAINT_LIMITS.titleMax}
                editable={!isSaving}
                accessible={true}
                accessibilityLabel="Complaint title"
              />
            </View>

            {/* Details Input */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>DETAILS & LOCATION</Text>
                <Text style={styles.charCount}>
                  {description.length}/{COMPLAINT_LIMITS.descriptionMax}
                </Text>
              </View>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Describe the complaint with specific room numbers, dates, and context..."
                placeholderTextColor={COMPLAINT_THEME.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline={true}
                numberOfLines={8}
                textAlignVertical="top"
                maxLength={COMPLAINT_LIMITS.descriptionMax}
                editable={!isSaving}
                accessible={true}
                accessibilityLabel="Complaint description"
              />
            </View>
          </ScrollView>

          {/* Pinned Bottom Action Bar */}
          <View
            style={[styles.footer, { paddingBottom: footerBottomPadding }]}
          >
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleModalClose}
              disabled={isSaving}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.submitBtn,
                (isSaving || isOffline) && styles.submitBtnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isSaving}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                isEditMode ? "Save changes" : "Submit complaint"
              }
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={COMPLAINT_THEME.white} />
              ) : (
                <View style={styles.btnContentRow}>
                  <Feather
                    name={isEditMode ? "check" : "send"}
                    size={15}
                    color={COMPLAINT_THEME.white}
                  />
                  <Text style={styles.submitBtnText}>
                    {isEditMode ? "Save Changes" : "Submit Complaint"}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ModalKeyboardAvoidingView>
      </SafeAreaView>
      {syncedVisible ? (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 12, 44)} />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COMPLAINT_THEME.skeletonDivider,
    backgroundColor: COMPLAINT_THEME.surface,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginRight: 12,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COMPLAINT_THEME.accentLight,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "900",
    color: COMPLAINT_THEME.textPrimary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 11.5,
    color: COMPLAINT_THEME.textMuted,
    fontWeight: "500",
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.surface,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 18,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.offlineBg,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.offlineBorder,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: COMPLAINT_THEME.offlineText,
  },
  formGroup: {
    gap: 7,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inputLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: COMPLAINT_THEME.textMuted,
    letterSpacing: 0.5,
  },
  charCount: {
    fontFamily,
    fontSize: 11,
    color: COMPLAINT_THEME.textMuted,
    fontWeight: "600",
  },
  categorySelectRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  categoryChoice: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderInput,
  },
  categoryChoiceActive: {
    backgroundColor: COMPLAINT_THEME.anonymousSolid,
    borderColor: COMPLAINT_THEME.anonymousSolid,
  },
  checkIconGap: {
    marginRight: 4,
  },
  categoryChoiceText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.textBody,
  },
  categoryChoiceTextActive: {
    color: COMPLAINT_THEME.white,
  },
  anonymousCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
  },
  anonymousLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  anonymousIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COMPLAINT_THEME.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
  },
  anonymousIconBadgeActive: {
    backgroundColor: COMPLAINT_THEME.anonymousBg,
    borderColor: COMPLAINT_THEME.anonymousBorder,
  },
  anonymousTextWrap: {
    flex: 1,
  },
  anonymousTitle: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
  },
  anonymousSubtitle: {
    fontFamily,
    fontSize: 11,
    color: COMPLAINT_THEME.textMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  textInput: {
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily,
    fontSize: 14,
    color: COMPLAINT_THEME.textPrimary,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderInput,
  },
  textArea: {
    minHeight: 200,
    paddingTop: 14,
    lineHeight: 22,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COMPLAINT_THEME.skeletonDivider,
    backgroundColor: COMPLAINT_THEME.surface,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  submitBtn: {
    flex: 1.8,
    paddingVertical: 13,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.anonymousSolid,
    alignItems: "center",
    justifyContent: "center",
    ...COMPLAINT_THEME.shadow,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  btnContentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  submitBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
  },
});
