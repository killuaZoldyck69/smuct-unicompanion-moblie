import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { AcademicProgram } from "@/data/programs";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import {
  ALUMNI_AUTHORING_LIMITS,
  AlumniFormDraft,
  AlumniFormErrors,
  AlumniFormFieldKey,
  validateAndBuildAlumniFormPayload,
} from "@/features/alumni/alumni-authoring-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BENTO } from "../constants";
import { AlumniItem, CreateAlumniInput } from "../types";
import {
  AlumniFormInputField,
  AlumniFormSectionCard,
} from "./alumni-form-fields";
import {
  AlumniFormPickerOverlay,
  AlumniPickerMode,
} from "./alumni-form-pickers";
import { alumniFormModalStyles as styles } from "./alumni-form-modal-styles";

interface AlumniFormModalProps {
  visible: boolean;
  alumni: AlumniItem | null;
  isSaving: boolean;
  onSave: (payload: CreateAlumniInput) => void;
  onClose: () => void;
}

function buildInitialDraft(alumni: AlumniItem | null): AlumniFormDraft {
  if (alumni) {
    return {
      name: alumni.name || "",
      studentId: alumni.studentId ? String(alumni.studentId) : "",
      department: alumni.department || "",
      degree: alumni.degree || "",
      batch: alumni.batch || "",
      graduationYear: alumni.graduationYear ? String(alumni.graduationYear) : "",
      currentCompany: alumni.currentCompany || "",
      currentPosition: alumni.currentPosition || "",
      skills: Array.isArray(alumni.skills) ? alumni.skills.join(", ") : "",
      email: alumni.email || "",
      phone: alumni.phone || "",
      linkedInUrl: alumni.linkedInUrl || "",
      personalWebsiteUrl: alumni.personalWebsiteUrl || "",
      image: alumni.image || "",
    };
  }
  return {
    name: "",
    studentId: "",
    department: "",
    degree: "",
    batch: "",
    graduationYear: new Date().getFullYear().toString(),
    currentCompany: "",
    currentPosition: "",
    skills: "",
    email: "",
    phone: "",
    linkedInUrl: "",
    personalWebsiteUrl: "",
    image: "",
  };
}

export const AlumniFormModal: React.FC<AlumniFormModalProps> = React.memo(
  ({ visible, alumni, isSaving, onSave, onClose }) => {
    const insets = useSafeAreaInsets();
    const { width: windowWidth } = useWindowDimensions();
    const syncedVisible = useStatusBarSyncedModalVisible(visible);
    useModalStatusBar(visible, "dark-content");
    const isKeyboardOpen = useSoftKeyboardOpen(visible);

    const isEditing = Boolean(alumni);
    const isCompactPhone = windowWidth < 380;

    const [draft, setDraft] = useState<AlumniFormDraft>(() =>
      buildInitialDraft(alumni),
    );
    const [errors, setErrors] = useState<AlumniFormErrors>({});
    const [pickerMode, setPickerMode] = useState<AlumniPickerMode>(null);

    useEffect(() => {
      if (!visible) return;
      setDraft(buildInitialDraft(alumni));
      setErrors({});
      setPickerMode(null);
    }, [alumni, visible]);

    const clearFieldError = useCallback((field: AlumniFormFieldKey) => {
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }, []);

    const updateField = useCallback(
      (field: AlumniFormFieldKey, value: string) => {
        setDraft((prev) => ({ ...prev, [field]: value }));
        clearFieldError(field);
      },
      [clearFieldError],
    );

    const handleClosePicker = useCallback(() => {
      setPickerMode(null);
    }, []);

    const handleRequestClose = useCallback(() => {
      if (pickerMode !== null) {
        setPickerMode(null);
        return;
      }
      if (!isSaving) {
        onClose();
      }
    }, [pickerMode, isSaving, onClose]);

    const handleSubmit = useCallback(() => {
      if (isSaving) return;

      const { errors: validationErrors, payload } =
        validateAndBuildAlumniFormPayload(draft, isEditing);

      setErrors(validationErrors);

      if (!payload) {
        const firstError = Object.values(validationErrors).find(Boolean);
        if (firstError) {
          Toast.show({
            type: "error",
            text1: "Form Validation Required",
            text2: firstError,
            visibilityTime: 4000,
          });
        }
        return;
      }

      onSave(payload);
    }, [isSaving, draft, isEditing, onSave]);

    const handleSelectDepartment = useCallback(
      (deptName: string) => {
        updateField("department", deptName);
        setPickerMode(null);
      },
      [updateField],
    );

    const handleSelectDegree = useCallback(
      (prog: AcademicProgram) => {
        setDraft((prev) => ({
          ...prev,
          degree: prog.name,
          department:
            !prev.department.trim() && prog.department
              ? prog.department
              : prev.department,
        }));
        clearFieldError("degree");
        if (prog.department) {
          clearFieldError("department");
        }
        setPickerMode(null);
      },
      [clearFieldError],
    );

    const footerBottomPadding = isKeyboardOpen
      ? 12
      : Math.max(insets.bottom, 14);
    const hideFormForA11y = pickerMode !== null;

    return (
      <Modal
        visible={syncedVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
        onRequestClose={handleRequestClose}
      >
        <SafeAreaView
          style={styles.fullScreen}
          edges={["top", "left", "right"]}
        >
          <View
            style={styles.flexOne}
            importantForAccessibility={
              hideFormForA11y ? "no-hide-descendants" : "auto"
            }
            accessibilityElementsHidden={hideFormForA11y}
          >
            <View style={styles.topAppBar}>
              <View style={styles.topAppBarInner}>
                <View style={styles.topAppBarCenter}>
                  <Text style={styles.topAppBarTitle}>
                    {isEditing ? "Edit Alumnus Profile" : "Add New Alumnus"}
                  </Text>
                  <Text style={styles.topAppBarSubtitle}>
                    {isEditing
                      ? "Update university directory credentials"
                      : "Register a graduate to the network directory"}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleRequestClose}
                  disabled={isSaving}
                  style={[
                    styles.headerCloseBtn,
                    isSaving && styles.inputDisabled,
                  ]}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSaving }}
                  accessibilityLabel="Close form"
                  activeOpacity={0.7}
                >
                  <Feather name="x" size={18} color={BENTO.navy} />
                </TouchableOpacity>
              </View>
            </View>

            <ModalKeyboardAvoidingView
              style={styles.flexOne}
              statusBarTranslucent={true}
            >
              <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <AlumniFormSectionCard
                  icon="award"
                  iconColor={BENTO.blueText}
                  iconBgStyle={styles.sectionIconAcademic}
                  title="ACADEMIC CREDENTIALS"
                  subtitle="University degree, department, batch & ID"
                >
                  <AlumniFormInputField
                    label="ALUMNUS STUDENT ID (NUMBER)"
                    icon="hash"
                    value={draft.studentId}
                    onChangeText={(t) =>
                      updateField("studentId", t.replace(/[^0-9]/g, ""))
                    }
                    placeholder="e.g. 210101050"
                    accessibilityLabel="Alumnus student ID number"
                    keyboardType="number-pad"
                    maxLength={ALUMNI_AUTHORING_LIMITS.studentIdMax}
                    disabled={isSaving}
                    error={errors.studentId}
                    helperText={`Optional: ${ALUMNI_AUTHORING_LIMITS.studentIdMin}–${ALUMNI_AUTHORING_LIMITS.studentIdMax} digit university student ID`}
                    onClear={() => updateField("studentId", "")}
                    clearAccessibilityLabel="Clear student ID"
                  />

                  <View style={styles.formGroup}>
                    <Text style={styles.fieldLabel}>
                      DEPARTMENT <Text style={styles.requiredStar}>*</Text>
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.dropdownTrigger,
                        Boolean(errors.department) && styles.inputError,
                        isSaving && styles.inputDisabled,
                      ]}
                      onPress={() => setPickerMode("department")}
                      disabled={isSaving}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: isSaving }}
                      accessibilityLabel={
                        draft.department
                          ? `Department: ${draft.department}. Tap to change.`
                          : "Select academic department"
                      }
                    >
                      <View style={styles.dropdownTriggerLeft}>
                        <Feather
                          name="briefcase"
                          size={16}
                          color={draft.department ? BENTO.navy : BENTO.slate}
                          style={styles.fieldIcon}
                        />
                        <Text
                          style={[
                            styles.dropdownTriggerText,
                            Boolean(draft.department) &&
                              styles.dropdownTriggerTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {draft.department || "Select academic department..."}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-down"
                        size={18}
                        color={BENTO.slateLight}
                      />
                    </TouchableOpacity>
                    {errors.department ? (
                      <Text style={styles.errorText}>{errors.department}</Text>
                    ) : null}
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.fieldLabel}>
                      ACADEMIC DEGREE PROGRAM
                    </Text>
                    <View
                      style={[
                        styles.dropdownTrigger,
                        Boolean(errors.degree) && styles.inputError,
                        isSaving && styles.inputDisabled,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.dropdownTriggerLeft}
                        onPress={() => setPickerMode("degree")}
                        disabled={isSaving}
                        activeOpacity={0.75}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isSaving }}
                        accessibilityLabel={
                          draft.degree
                            ? `Degree program: ${draft.degree}. Tap to change.`
                            : "Select degree program from catalog"
                        }
                      >
                        <Feather
                          name="book-open"
                          size={16}
                          color={draft.degree ? BENTO.navy : BENTO.slate}
                          style={styles.fieldIcon}
                        />
                        <Text
                          style={[
                            styles.dropdownTriggerText,
                            Boolean(draft.degree) &&
                              styles.dropdownTriggerTextSelected,
                          ]}
                          numberOfLines={1}
                        >
                          {draft.degree || "Select degree program (optional)..."}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.dropdownRightActions}>
                        {draft.degree.length > 0 && !isSaving ? (
                          <TouchableOpacity
                            onPress={() => updateField("degree", "")}
                            style={styles.inputClearBtn}
                            hitSlop={{
                              top: 12,
                              bottom: 12,
                              left: 12,
                              right: 12,
                            }}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel="Clear degree program"
                          >
                            <Feather
                              name="x"
                              size={14}
                              color={BENTO.placeholder}
                            />
                          </TouchableOpacity>
                        ) : null}
                        <TouchableOpacity
                          onPress={() => setPickerMode("degree")}
                          disabled={isSaving}
                          hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
                          accessible={false}
                        >
                          <Feather
                            name="chevron-down"
                            size={18}
                            color={BENTO.slateLight}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                    {errors.degree ? (
                      <Text style={styles.errorText}>{errors.degree}</Text>
                    ) : (
                      <Text style={styles.helperText}>
                        Choose from SMUCT undergraduate and postgraduate programs
                      </Text>
                    )}
                  </View>

                  <View style={!isCompactPhone ? styles.twoColRow : undefined}>
                    <AlumniFormInputField
                      label="BATCH"
                      required={true}
                      icon="layers"
                      value={draft.batch}
                      onChangeText={(t) => updateField("batch", t)}
                      placeholder="e.g. 19 or Fall 2020"
                      accessibilityLabel="Batch name or number"
                      autoCapitalize="words"
                      maxLength={ALUMNI_AUTHORING_LIMITS.batchMax}
                      disabled={isSaving}
                      error={errors.batch}
                      helperText="Batch label (e.g. 19 or 19th)"
                      containerStyle={
                        !isCompactPhone ? styles.flexOne : undefined
                      }
                    />

                    <AlumniFormInputField
                      label="GRAD YEAR"
                      required={true}
                      icon="calendar"
                      value={draft.graduationYear}
                      onChangeText={(t) =>
                        updateField("graduationYear", t.replace(/[^0-9]/g, ""))
                      }
                      placeholder="e.g. 2024"
                      accessibilityLabel="Graduation year integer"
                      keyboardType="number-pad"
                      maxLength={4}
                      disabled={isSaving}
                      error={errors.graduationYear}
                      helperText={`4-digit year (${ALUMNI_AUTHORING_LIMITS.graduationYearMin}–${ALUMNI_AUTHORING_LIMITS.graduationYearMax})`}
                      containerStyle={
                        !isCompactPhone ? styles.flexOne : undefined
                      }
                    />
                  </View>
                </AlumniFormSectionCard>

                <AlumniFormSectionCard
                  icon="user"
                  iconColor={BENTO.pinkText}
                  iconBgStyle={styles.sectionIconPersonal}
                  title="PERSONAL DETAILS"
                  subtitle="Full name, email and contact information"
                >
                  <AlumniFormInputField
                    label="FULL NAME"
                    required={true}
                    icon="user"
                    value={draft.name}
                    onChangeText={(t) => updateField("name", t)}
                    placeholder="e.g. Tanvir Hasan"
                    accessibilityLabel="Alumnus full name"
                    autoCapitalize="words"
                    maxLength={ALUMNI_AUTHORING_LIMITS.nameMax}
                    disabled={isSaving}
                    error={errors.name}
                  />

                  <AlumniFormInputField
                    label="EMAIL ADDRESS"
                    icon="mail"
                    value={draft.email}
                    onChangeText={(t) => updateField("email", t.trim())}
                    placeholder="e.g. tanvir.hasan@example.com"
                    accessibilityLabel="Email address"
                    keyboardType="email-address"
                    maxLength={ALUMNI_AUTHORING_LIMITS.emailMax}
                    disabled={isSaving}
                    error={errors.email}
                  />

                  <AlumniFormInputField
                    label="PHONE NUMBER"
                    icon="phone"
                    value={draft.phone}
                    onChangeText={(t) =>
                      updateField("phone", t.replace(/[^0-9+\-\s()]/g, ""))
                    }
                    placeholder="e.g. +880 1712-345678"
                    accessibilityLabel="Phone number"
                    keyboardType="phone-pad"
                    maxLength={ALUMNI_AUTHORING_LIMITS.phoneMax}
                    disabled={isSaving}
                    error={errors.phone}
                    helperText="Optional: BD mobile (01XXXXXXXXX) or international format"
                    onClear={() => updateField("phone", "")}
                    clearAccessibilityLabel="Clear phone number"
                  />

                  <AlumniFormInputField
                    label="PROFILE PHOTO URL"
                    icon="image"
                    value={draft.image}
                    onChangeText={(t) => updateField("image", t)}
                    placeholder="https://example.com/avatar.jpg"
                    accessibilityLabel="Profile image URL"
                    maxLength={ALUMNI_AUTHORING_LIMITS.imageUrlMax}
                    disabled={isSaving}
                    error={errors.image}
                    helperText="Optional: Public HTTPS image link only"
                  />
                </AlumniFormSectionCard>

                <AlumniFormSectionCard
                  icon="briefcase"
                  iconColor={BENTO.amber}
                  iconBgStyle={styles.sectionIconCareer}
                  title="CAREER & INDUSTRY"
                  subtitle="Current company, designation and core skills"
                >
                  <AlumniFormInputField
                    label="CURRENT COMPANY"
                    icon="home"
                    value={draft.currentCompany}
                    onChangeText={(t) => updateField("currentCompany", t)}
                    placeholder="e.g. Brain Station 23"
                    accessibilityLabel="Current company"
                    autoCapitalize="words"
                    maxLength={ALUMNI_AUTHORING_LIMITS.companyMax}
                    disabled={isSaving}
                    error={errors.currentCompany}
                  />

                  <AlumniFormInputField
                    label="POSITION / ROLE"
                    icon="user-check"
                    value={draft.currentPosition}
                    onChangeText={(t) => updateField("currentPosition", t)}
                    placeholder="e.g. Software Engineer"
                    accessibilityLabel="Current role"
                    autoCapitalize="words"
                    maxLength={ALUMNI_AUTHORING_LIMITS.positionMax}
                    disabled={isSaving}
                    error={errors.currentPosition}
                  />

                  <AlumniFormInputField
                    label="KEY SKILLS (COMMA SEPARATED)"
                    icon="tag"
                    value={draft.skills}
                    onChangeText={(t) => updateField("skills", t)}
                    placeholder="e.g. TypeScript, React Native, Node.js"
                    accessibilityLabel="Key professional skills"
                    autoCapitalize="words"
                    maxLength={ALUMNI_AUTHORING_LIMITS.skillsRawStringMax}
                    disabled={isSaving}
                    error={errors.skills}
                    helperText={`Separate up to ${ALUMNI_AUTHORING_LIMITS.skillsMaxCount} skills using commas or semicolons`}
                  />
                </AlumniFormSectionCard>

                <AlumniFormSectionCard
                  icon="globe"
                  iconColor={BENTO.greenText}
                  iconBgStyle={styles.sectionIconOnline}
                  title="ONLINE PRESENCE"
                  subtitle="LinkedIn profile and personal website"
                >
                  <AlumniFormInputField
                    label="LINKEDIN PROFILE URL"
                    icon="share-2"
                    value={draft.linkedInUrl}
                    onChangeText={(t) => updateField("linkedInUrl", t)}
                    placeholder="https://linkedin.com/in/username"
                    accessibilityLabel="LinkedIn profile link"
                    maxLength={ALUMNI_AUTHORING_LIMITS.urlMax}
                    disabled={isSaving}
                    error={errors.linkedInUrl}
                  />

                  <AlumniFormInputField
                    label="PERSONAL WEBSITE / PORTFOLIO"
                    icon="link"
                    value={draft.personalWebsiteUrl}
                    onChangeText={(t) => updateField("personalWebsiteUrl", t)}
                    placeholder="https://myportfolio.com"
                    accessibilityLabel="Personal website link"
                    maxLength={ALUMNI_AUTHORING_LIMITS.urlMax}
                    disabled={isSaving}
                    error={errors.personalWebsiteUrl}
                  />
                </AlumniFormSectionCard>

                <View style={styles.scrollSpacer} />
              </ScrollView>

              <View
                style={[
                  styles.bottomActionBar,
                  { paddingBottom: footerBottomPadding },
                ]}
              >
                <View style={styles.bottomActionBarInner}>
                  <TouchableOpacity
                    style={[
                      styles.cancelActionBtn,
                      isSaving && styles.inputDisabled,
                    ]}
                    onPress={handleRequestClose}
                    disabled={isSaving}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isSaving }}
                    accessibilityLabel="Cancel alumnus registration"
                  >
                    <Text style={styles.cancelActionText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.submitActionBtn,
                      isSaving && styles.submitActionBtnDisabled,
                    ]}
                    onPress={handleSubmit}
                    disabled={isSaving}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isSaving, busy: isSaving }}
                    accessibilityLabel={
                      isEditing
                        ? "Save alumnus profile changes"
                        : "Create new alumnus profile"
                    }
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color={BENTO.white} />
                    ) : (
                      <>
                        <Feather
                          name={isEditing ? "check" : "user-plus"}
                          size={17}
                          color={BENTO.white}
                          style={styles.submitIcon}
                        />
                        <Text
                          style={styles.submitActionText}
                          numberOfLines={1}
                          adjustsFontSizeToFit={true}
                          minimumFontScale={0.85}
                        >
                          {isEditing ? "Save Changes" : "Create Alumnus"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </ModalKeyboardAvoidingView>
          </View>

          <AlumniFormPickerOverlay
            mode={pickerMode}
            selectedDepartment={draft.department}
            selectedDegree={draft.degree}
            onSelectDepartment={handleSelectDepartment}
            onSelectDegree={handleSelectDegree}
            onClose={handleClosePicker}
          />
        </SafeAreaView>
        {syncedVisible ? (
          <Toast
            config={toastConfig}
            topOffset={Math.max(insets.top + 12, 44)}
          />
        ) : null}
      </Modal>
    );
  },
);
