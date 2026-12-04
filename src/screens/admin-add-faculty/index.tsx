import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Redirect, useFocusEffect } from "expo-router";

import { useCurrentUser } from "@/hooks/use-current-user";
import { colors } from "@/theme/colors";
import { FACULTY_COLORS, fontFamily, titleFontFamily } from "./constants";
import { useAddFacultyForm } from "./hooks/use-add-faculty-form";
import { FacultyHeader } from "./components/faculty-header";
import { AccountDetailsSection } from "./components/account-details-section";
import { AcademicPositionSection } from "./components/academic-position-section";
import { OfficeAvailabilitySection } from "./components/office-availability-section";
import { AcademicProfileSection } from "./components/academic-profile-section";
import { SelectionModal } from "./components/selection-modal";
import { AddSlotModal } from "./components/modals/add-slot-modal";
import { AddQualificationModal } from "./components/modals/add-qualification-modal";
import { AddExpertiseModal } from "./components/modals/add-expertise-modal";

export function AdminAddFacultyScreen() {
  const insets = useSafeAreaInsets();
  const { role, isPending, isAuthenticated } = useCurrentUser();
  const form = useAddFacultyForm();

  const scrollViewRef = useRef<ScrollView>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const isBottomInputFocusedRef = useRef(false);
  const scrollTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const scheduleScrollToEnd = useCallback((delayMs: number) => {
    const id = setTimeout(() => {
      scrollTimersRef.current.delete(id);
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, delayMs);
    scrollTimersRef.current.add(id);
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const height = e.endCoordinates.height;
      setKeyboardHeight(height);
      if (isBottomInputFocusedRef.current) {
        scheduleScrollToEnd(80);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    const timers = scrollTimersRef.current;
    return () => {
      showSub.remove();
      hideSub.remove();
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
    };
  }, [scheduleScrollToEnd]);

  const {
    dismissManualCredentialsNotice,
    setIsSlotModalOpen,
    setIsQualModalOpen,
    setIsExpertiseModalOpen,
    copyPassword,
    copyManualCredentialsPassword,
    handleSubmit,
  } = form;

  // Clear fallback credentials banner from memory whenever leaving this tab
  useFocusEffect(
    useCallback(() => {
      return () => {
        dismissManualCredentialsNotice();
      };
    }, [dismissManualCredentialsNotice]),
  );

  const handleOpenSlotModal = useCallback(
    () => setIsSlotModalOpen(true),
    [setIsSlotModalOpen],
  );
  const handleCloseSlotModal = useCallback(
    () => setIsSlotModalOpen(false),
    [setIsSlotModalOpen],
  );
  const handleOpenQualModal = useCallback(
    () => setIsQualModalOpen(true),
    [setIsQualModalOpen],
  );
  const handleCloseQualModal = useCallback(
    () => setIsQualModalOpen(false),
    [setIsQualModalOpen],
  );
  const handleOpenExpertiseModal = useCallback(
    () => setIsExpertiseModalOpen(true),
    [setIsExpertiseModalOpen],
  );
  const handleCloseExpertiseModal = useCallback(
    () => setIsExpertiseModalOpen(false),
    [setIsExpertiseModalOpen],
  );
  const handleCopyPassword = useCallback(() => {
    void copyPassword();
  }, [copyPassword]);
  const handleCopyManualPassword = useCallback(() => {
    void copyManualCredentialsPassword();
  }, [copyManualCredentialsPassword]);
  const handleSubmitPress = useCallback(async () => {
    const created = await handleSubmit();
    if (created) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [handleSubmit]);

  const handleFocusLink = useCallback(() => {
    isBottomInputFocusedRef.current = true;
    scheduleScrollToEnd(100);
    scheduleScrollToEnd(300);
  }, [scheduleScrollToEnd]);

  const handleBlurLink = useCallback(() => {
    isBottomInputFocusedRef.current = false;
  }, []);

  const handleFocusBatch = useCallback(() => {
    isBottomInputFocusedRef.current = true;
    scheduleScrollToEnd(150);
  }, [scheduleScrollToEnd]);

  const handleBlurBatch = useCallback(() => {
    isBottomInputFocusedRef.current = false;
  }, []);

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={FACULTY_COLORS.bannerIconBg} />
        <Text style={styles.loadingText}>Verifying admin credentials...</Text>
      </View>
    );
  }

  if (!isAuthenticated || role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  // Get currently selected value for the active selector
  const currentSelectorValue = (() => {
    switch (form.activeSelector) {
      case "faculty":
        return form.formData.faculty;
      case "department":
        return form.formData.department;
      case "designation":
        return form.formData.designation;
      case "dayOff":
        return form.formData.dayOff;
      default:
        return "";
    }
  })();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <ExpoStatusBar style="dark" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardContainer}
      >
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom:
                keyboardHeight > 0
                  ? keyboardHeight + 120
                  : Math.max(insets.bottom + 120, 140),
            },
          ]}
        >
          {/* 1. Header & Onboarding Banner */}
          <FacultyHeader />

          {/* Offline Notice Banner */}
          {form.isOffline && (
            <View style={styles.offlineBanner}>
              <Feather
                name="wifi-off"
                size={16}
                color={colors.semantic.amber.darkText}
              />
              <Text style={styles.offlineBannerText}>
                You are offline. Reconnect before registering a faculty account.
              </Text>
            </View>
          )}

          {/* Fallback Credentials Banner if welcome email could not be delivered */}
          {form.manualCredentialsNotice && (
            <View style={styles.warningBanner}>
              <View style={styles.warningHeader}>
                <View style={styles.warningTitleRow}>
                  <Feather
                    name="alert-triangle"
                    size={16}
                    color={colors.semantic.amber.darkText}
                  />
                  <Text style={styles.warningTitle}>
                    Welcome Email Not Delivered
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={form.dismissManualCredentialsNotice}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss email delivery warning"
                >
                  <Feather
                    name="x"
                    size={16}
                    color={colors.semantic.amber.darkText}
                  />
                </TouchableOpacity>
              </View>
              <Text style={styles.warningBody}>
                Account created for {form.manualCredentialsNotice.name} (
                {form.manualCredentialsNotice.email}), but the email could not be
                sent. Copy and share the temporary password manually.
              </Text>
              <TouchableOpacity
                onPress={handleCopyManualPassword}
                style={styles.warningActionBtn}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Copy temporary password"
              >
                <Feather
                  name="copy"
                  size={15}
                  color={colors.semantic.amber.darkest}
                />
                <Text style={styles.warningActionText}>Copy Password</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 2. Account Details Card (Required) */}
          <AccountDetailsSection
            formData={form.formData}
            updateField={form.updateField}
            showPassword={form.showPassword}
            setShowPassword={form.setShowPassword}
            onCopyPassword={handleCopyPassword}
          />

          {/* 3. Academic Position Card (Required) */}
          <AcademicPositionSection
            formData={form.formData}
            setActiveSelector={form.setActiveSelector}
          />

          {/* 4. Office & Availability Card (Optional) */}
          <OfficeAvailabilitySection
            formData={form.formData}
            updateField={form.updateField}
            setActiveSelector={form.setActiveSelector}
            isExpanded={form.isAvailabilityExpanded}
            setIsExpanded={form.setIsAvailabilityExpanded}
            onOpenSlotModal={handleOpenSlotModal}
            onRemoveSlot={form.removeConsultationSlot}
            onFocusBatch={handleFocusBatch}
            onBlurBatch={handleBlurBatch}
          />

          {/* 5. Academic Profile Card (Optional) */}
          <AcademicProfileSection
            formData={form.formData}
            updateField={form.updateField}
            isExpanded={form.isProfileExpanded}
            setIsExpanded={form.setIsProfileExpanded}
            onOpenExpertiseModal={handleOpenExpertiseModal}
            onRemoveExpertise={form.removeExpertiseField}
            onOpenQualModal={handleOpenQualModal}
            onRemoveQual={form.removeQualification}
            onFocusLink={handleFocusLink}
            onBlurLink={handleBlurLink}
          />

          {/* 6. Primary Action Button: Create Faculty Account */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              (form.isLoading || form.isOffline) && styles.submitButtonDisabled,
            ]}
            onPress={() => void handleSubmitPress()}
            disabled={form.isLoading || form.isOffline}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Create Faculty Account"
          >
            {form.isLoading ? (
              <ActivityIndicator size="small" color={FACULTY_COLORS.submitBtnText} />
            ) : (
              <>
                <Feather
                  name="user-plus"
                  size={20}
                  color={FACULTY_COLORS.submitBtnText}
                />
                <Text style={styles.submitButtonText}>
                  Create Faculty Account
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Dynamic Dropdown / Selection Bottom Sheet */}
      <SelectionModal
        visible={form.selectorModalVisible}
        title={form.selectorTitle}
        options={form.selectorOptions}
        selectedValue={currentSelectorValue}
        onSelect={form.handleSelectOption}
        onClose={form.closeSelectorModal}
        hideSearch={form.activeSelector === "dayOff" || form.activeSelector === "designation"}
      />

      {/* Add Consultation Slot Modal */}
      <AddSlotModal
        visible={form.isSlotModalOpen}
        onAdd={form.addConsultationSlot}
        onClose={handleCloseSlotModal}
      />

      {/* Add Qualification Modal */}
      <AddQualificationModal
        visible={form.isQualModalOpen}
        onAdd={form.addQualification}
        onClose={handleCloseQualModal}
      />

      {/* Add Expertise Modal */}
      <AddExpertiseModal
        visible={form.isExpertiseModalOpen}
        onAdd={form.addExpertiseField}
        onClose={handleCloseExpertiseModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: FACULTY_COLORS.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  offlineBannerText: {
    fontFamily,
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
    lineHeight: 17,
  },
  warningBanner: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1.5,
    borderColor: colors.semantic.amber.border,
    gap: 8,
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  warningTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  warningTitle: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.semantic.amber.darkest,
  },
  warningBody: {
    fontFamily,
    fontSize: 12,
    lineHeight: 18,
    color: colors.semantic.amber.darkText,
  },
  warningActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: colors.semantic.amber.soft,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  warningActionText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.amber.darkest,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: FACULTY_COLORS.background,
    gap: 12,
  },
  loadingText: {
    fontFamily,
    fontSize: 14,
    color: FACULTY_COLORS.textSecondary,
    fontWeight: "500",
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: FACULTY_COLORS.submitBtn,
    borderRadius: 20,
    height: 56,
    marginTop: 24,
    gap: 10,
    shadowColor: FACULTY_COLORS.submitBtn,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    fontFamily: titleFontFamily,
    fontSize: 16,
    fontWeight: "700",
    color: FACULTY_COLORS.submitBtnText,
    letterSpacing: 0.2,
  },
});
