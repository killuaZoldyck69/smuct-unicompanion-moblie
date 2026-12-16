import React from "react";
import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

import { AuthKeyboardScrollView } from "../../components/ui";
import { ONBOARD_COLORS } from "./constants";
import { useOnboardForm } from "./hooks/use-onboard-form";
import { OnboardBackgroundDecorations } from "./components/onboard-background-decorations";
import { OnboardAvatarPicker } from "./components/onboard-avatar-picker";
import { OnboardAcademicBox } from "./components/onboard-academic-box";
import { OnboardClassBox } from "./components/onboard-class-box";
import { OnboardPersonalBox } from "./components/onboard-personal-box";
import { ProgramSelectModal } from "./components/program-select-modal";
import { BloodGroupModal } from "./components/blood-group-modal";

export function Onboard() {
  const insets = useSafeAreaInsets();

  const {
    studentId,
    handleStudentIdChange,
    program,
    batch,
    handleBatchChange,
    currentSemester,
    handleSemesterChange,
    section,
    handleSectionChange,
    phoneNumber,
    handlePhoneNumberChange,
    bloodGroup,
    imageUri,
    errorField,
    isSubmitting,
    isProgramModalVisible,
    setProgramModalVisible,
    isBloodGroupModalVisible,
    setBloodGroupModalVisible,
    pickImage,
    handleSelectProgram,
    handleSelectBloodGroup,
    handleCompleteProfile,
    handleSignOut,
  } = useOnboardForm();

  return (
    <View style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* 1. BACKGROUND DECORATIONS (Pastel wave corners & sprout motifs) */}
      <OnboardBackgroundDecorations />

      {/* 2. ADAPTIVE KEYBOARD-AWARE SCROLLABLE CONTENT */}
      <AuthKeyboardScrollView
        expandedTopPadding={insets.top + (Platform.OS === "ios" ? 18 : 24)}
        collapsedTopPadding={insets.top + 12}
        contentContainerStyle={styles.scrollContent}
        extraScrollHeight={120}
        resetScrollOnKeyboardHide={false}
      >
        {/* Header Title & Subtitle */}
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Complete Your Profile
          </Text>
          <Text style={styles.subtitle}>Tell us more about yourself</Text>
        </View>

        {/* Profile Picture Avatar Picker */}
        <OnboardAvatarPicker
          imageUri={imageUri}
          onPickImage={pickImage}
          hasError={errorField === "image"}
        />

        {/* 1. SKY BLUE CARD: Student ID, Academic Program, Batch Number & Warning */}
        <OnboardAcademicBox
          studentId={studentId}
          onChangeStudentId={handleStudentIdChange}
          hasStudentIdError={errorField === "studentId"}
          program={program}
          onOpenProgramModal={() => setProgramModalVisible(true)}
          hasProgramError={errorField === "program"}
          batch={batch}
          onChangeBatch={handleBatchChange}
          hasBatchError={errorField === "batch"}
        />

        {/* 2. GREEN CARD: Semester, Section & Phone Number */}
        <OnboardClassBox
          currentSemester={currentSemester}
          onChangeSemester={handleSemesterChange}
          hasSemesterError={errorField === "currentSemester"}
          section={section}
          onChangeSection={handleSectionChange}
          hasSectionError={errorField === "section"}
          phoneNumber={phoneNumber}
          onChangePhoneNumber={handlePhoneNumberChange}
          hasPhoneError={errorField === "phoneNumber"}
        />

        {/* 3. PEACH/ROSE CARD: Blood Group Selection */}
        <OnboardPersonalBox
          bloodGroup={bloodGroup}
          onOpenBloodGroupModal={() => setBloodGroupModalVisible(true)}
          hasBloodGroupError={errorField === "bloodGroup"}
        />

        {/* 4. SUBMIT BUTTON (Complete Profile) */}
        <View style={styles.submitButtonClip}>
          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              isSubmitting && styles.submitButtonDisabled,
              pressed && Platform.OS !== "android" && styles.pressedOpacity,
            ]}
            onPress={handleCompleteProfile}
            disabled={isSubmitting}
            android_ripple={{ color: colors.whiteAlpha20 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Complete Profile"
            accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
          >
            {isSubmitting ? (
              <View style={styles.buttonContent}>
                <ActivityIndicator
                  color={ONBOARD_COLORS.white}
                  size="small"
                  style={styles.submitSpinner}
                />
                <Text style={styles.submitButtonText}>Saving Profile...</Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Complete Profile</Text>
            )}
          </Pressable>
        </View>

        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          disabled={isSubmitting}
          hitSlop={{ top: 10, bottom: 10, left: 16, right: 16 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Sign out and use a different account"
          accessibilityState={{ disabled: isSubmitting }}
          activeOpacity={0.75}
        >
          <Text style={styles.signOutButtonText}>
            Sign out and use a different account
          </Text>
        </TouchableOpacity>
      </AuthKeyboardScrollView>

      {/* Program Selection Modal */}
      <ProgramSelectModal
        visible={isProgramModalVisible}
        onClose={() => setProgramModalVisible(false)}
        onSelectProgram={handleSelectProgram}
      />

      {/* Blood Group Modal */}
      <BloodGroupModal
        visible={isBloodGroupModalVisible}
        onClose={() => setBloodGroupModalVisible(false)}
        onSelectBloodGroup={handleSelectBloodGroup}
        selectedBloodGroup={bloodGroup}
      />
    </View>
  );
}

export default Onboard;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ONBOARD_COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    marginTop: 16,
    marginBottom: 20,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: ONBOARD_COLORS.deepNavy,
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500",
    color: ONBOARD_COLORS.mutedText,
    textAlign: "center",
    lineHeight: 22,
  },
  submitButtonClip: {
    width: "100%",
    borderRadius: 9999,
    overflow: "hidden",
    marginTop: 6,
    shadowColor: ONBOARD_COLORS.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 3,
  },
  submitButton: {
    backgroundColor: ONBOARD_COLORS.deepNavy,
    borderRadius: 9999,
    height: 54,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  pressedOpacity: {
    opacity: 0.88,
  },
  submitSpinner: {
    marginRight: 8,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: ONBOARD_COLORS.white,
    letterSpacing: -0.2,
  },
  signOutButton: {
    marginTop: 14,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutButtonText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: ONBOARD_COLORS.mutedText,
    textDecorationLine: "underline",
  },
});
