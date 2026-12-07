import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import { BLOOD_LIMITS } from "@/features/blood/blood-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  BLOOD_GROUPS,
  BLOOD_THEME,
  type NewBloodPostForm,
  POPULAR_HOSPITALS,
  URGENCY_LEVELS,
} from "../constants";
import { validateBloodPostInput } from "../utils";
import { buildCompiledLocation } from "../hospital-map-helpers";
import { composeBloodModalStyles as styles } from "./compose-blood-modal-styles";
import {
  HospitalMapPickerModal,
  type SelectedHospitalLocation,
} from "./hospital-map-picker-modal";

export { buildCompiledLocation };

interface ComposeBloodModalProps {
  visible: boolean;
  form: NewBloodPostForm;
  onChangeForm: React.Dispatch<React.SetStateAction<NewBloodPostForm>>;
  onSubmit: () => void;
  onClose: () => void;
  isSubmitting: boolean;
}

export const ComposeBloodModal = React.memo(function ComposeBloodModal({
  visible,
  form,
  onChangeForm,
  onSubmit,
  onClose,
  isSubmitting,
}: ComposeBloodModalProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(visible, "dark-content", "dark-content");
  const isKeyboardOpen = useSoftKeyboardOpen(visible);

  const [isMapPickerVisible, setIsMapPickerVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitErrorBanner, setSubmitErrorBanner] = useState<string | null>(
    null,
  );
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible) {
      setFieldErrors({});
      setSubmitErrorBanner(null);
      setIsMapPickerVisible(false);
    }
  }, [visible]);

  const clearFieldError = useCallback((field: keyof NewBloodPostForm) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmitErrorBanner(null);
  }, []);

  const handleSelectHospitalFromMap = useCallback(
    (hospital: SelectedHospitalLocation) => {
      clearFieldError("location");
      const fullAddress = hospital.address || hospital.area || "";
      onChangeForm((prev) => {
        const compiled = buildCompiledLocation(
          hospital.name,
          prev.floor,
          prev.ward,
          prev.bed,
          prev.additionalLocationNotes,
          fullAddress,
        );
        return {
          ...prev,
          hospitalName: hospital.name,
          hospitalAddress: fullAddress,
          latitude: hospital.latitude,
          longitude: hospital.longitude,
          location: compiled,
        };
      });
    },
    [clearFieldError, onChangeForm],
  );

  const handlePublishPress = useCallback(() => {
    if (isSubmitting) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to the internet before publishing a blood request.",
      });
      return;
    }

    Keyboard.dismiss();
    const validation = validateBloodPostInput(form);
    if (!validation.isValid) {
      setFieldErrors(validation.fieldErrors);
      setSubmitErrorBanner(
        validation.error || "Please complete all required fields.",
      );
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      Toast.show({
        type: "error",
        text1: "Missing Information",
        text2: validation.error || "Please correct the highlighted fields.",
        visibilityTime: 4000,
      });
      return;
    }

    setFieldErrors({});
    setSubmitErrorBanner(null);
    onSubmit();
  }, [form, isOffline, isSubmitting, onSubmit]);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    setFieldErrors({});
    setSubmitErrorBanner(null);
    setIsMapPickerVisible(false);
    onClose();
  }, [isSubmitting, onClose]);

  const detailsLength = (form.details || "").length;

  return (
    <Modal
      visible={syncedVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalRoot}>
      <SafeAreaView style={styles.fullScreenContainer} edges={["top", "left", "right"]}>
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerInner}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconCircle}>
                <Feather
                  name="droplet"
                  size={20}
                  color={BLOOD_THEME.crimson}
                />
              </View>
              <View style={styles.headerTextCol}>
                <Text style={styles.headerTitle}>New Blood Request</Text>
                <Text style={styles.headerSubtitle}>
                  Emergency donor coordination for campus
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              disabled={isSubmitting}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close request form"
            >
              <Feather name="x" size={20} color={BLOOD_THEME.deepNavy} />
            </TouchableOpacity>
          </View>
        </View>

        {isOffline && (
          <View style={styles.offlineBanner} accessibilityRole="alert">
            <Feather
              name="wifi-off"
              size={14}
              color={BLOOD_THEME.amberDeep}
            />
            <Text style={styles.offlineText}>
              You are offline. Publishing requires an active connection.
            </Text>
          </View>
        )}

        <ModalKeyboardAvoidingView
          enabled={visible && !isMapPickerVisible}
          style={styles.keyboardAvoid}
        >
          <ScrollView
            ref={scrollViewRef}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {submitErrorBanner ? (
              <View style={styles.errorBannerContainer}>
                <Feather
                  name="alert-triangle"
                  size={18}
                  color={BLOOD_THEME.crimson}
                  style={styles.errorBannerIcon}
                />
                <View style={styles.errorBannerBody}>
                  <Text style={styles.errorBannerTitle}>
                    Please check the form
                  </Text>
                  <Text style={styles.errorBannerText}>
                    {submitErrorBanner}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSubmitErrorBanner(null)}
                  style={styles.errorBannerCloseBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss form error"
                >
                  <Feather name="x" size={14} color={BLOOD_THEME.crimson} />
                </TouchableOpacity>
              </View>
            ) : null}

            {/* 1. Patient Name */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="user"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>PATIENT FULL NAME *</Text>
                </View>
              </View>
              <View
                style={[
                  styles.inputWrapper,
                  Boolean(fieldErrors.patientName) && styles.inputWrapperError,
                ]}
              >
                <Feather
                  name="user"
                  size={16}
                  color={
                    fieldErrors.patientName
                      ? BLOOD_THEME.crimson
                      : BLOOD_THEME.subtleText
                  }
                  style={styles.fieldLeadingIcon}
                />
                <TextInput
                  style={styles.formInput}
                  value={form.patientName}
                  onChangeText={(text) => {
                    clearFieldError("patientName");
                    onChangeForm((prev) => ({ ...prev, patientName: text }));
                  }}
                  maxLength={BLOOD_LIMITS.patientNameMax}
                  placeholder="e.g. Md. Shafiqul Islam"
                  placeholderTextColor={BLOOD_THEME.subtleText}
                  accessible={true}
                  accessibilityLabel="Patient full name"
                />
                {form.patientName.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      clearFieldError("patientName");
                      onChangeForm((prev) => ({ ...prev, patientName: "" }));
                    }}
                    style={styles.clearBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear patient name"
                  >
                    <Feather
                      name="x-circle"
                      size={15}
                      color={BLOOD_THEME.subtleText}
                    />
                  </TouchableOpacity>
                )}
              </View>
              {fieldErrors.patientName ? (
                <View style={styles.fieldErrorRow}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.fieldErrorIcon}
                  />
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.patientName}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* 2. Patient Condition */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="activity"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>
                    MEDICAL CONDITION / REASON *
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.inputWrapper,
                  Boolean(fieldErrors.patientCondition) &&
                    styles.inputWrapperError,
                ]}
              >
                <Feather
                  name="activity"
                  size={16}
                  color={
                    fieldErrors.patientCondition
                      ? BLOOD_THEME.crimson
                      : BLOOD_THEME.subtleText
                  }
                  style={styles.fieldLeadingIcon}
                />
                <TextInput
                  style={styles.formInput}
                  value={form.patientCondition}
                  onChangeText={(text) => {
                    clearFieldError("patientCondition");
                    onChangeForm((prev) => ({
                      ...prev,
                      patientCondition: text,
                    }));
                  }}
                  maxLength={BLOOD_LIMITS.patientConditionMax}
                  placeholder="e.g. Emergency Surgery, Dengue, Accident"
                  placeholderTextColor={BLOOD_THEME.subtleText}
                  accessible={true}
                  accessibilityLabel="Patient medical condition or reason"
                />
                {form.patientCondition.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      clearFieldError("patientCondition");
                      onChangeForm((prev) => ({
                        ...prev,
                        patientCondition: "",
                      }));
                    }}
                    style={styles.clearBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear medical condition"
                  >
                    <Feather
                      name="x-circle"
                      size={15}
                      color={BLOOD_THEME.subtleText}
                    />
                  </TouchableOpacity>
                )}
              </View>
              {fieldErrors.patientCondition ? (
                <View style={styles.fieldErrorRow}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.fieldErrorIcon}
                  />
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.patientCondition}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* 3. Details & Medical Notes */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="file-text"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>
                    DETAILS & MEDICAL NOTES (OPTIONAL)
                  </Text>
                </View>
                <Text style={styles.charCounter}>
                  {detailsLength}/{BLOOD_LIMITS.detailsMax}
                </Text>
              </View>
              <View style={[styles.inputWrapper, styles.textAreaWrapper]}>
                <Feather
                  name="file-text"
                  size={16}
                  color={BLOOD_THEME.subtleText}
                  style={styles.textAreaLeadingIcon}
                />
                <TextInput
                  style={[styles.formInput, styles.textAreaInput]}
                  value={form.details || ""}
                  onChangeText={(text) =>
                    onChangeForm((prev) => ({
                      ...prev,
                      details: text,
                    }))
                  }
                  maxLength={BLOOD_LIMITS.detailsMax}
                  placeholder="Details about the patient, medical condition, donor requirements or special instructions..."
                  placeholderTextColor={BLOOD_THEME.subtleText}
                  multiline={true}
                  numberOfLines={4}
                  textAlignVertical="top"
                  accessible={true}
                  accessibilityLabel="Details about the patient and medical condition"
                />
                {detailsLength > 0 && (
                  <TouchableOpacity
                    onPress={() =>
                      onChangeForm((prev) => ({ ...prev, details: "" }))
                    }
                    style={styles.textAreaClearBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear medical details"
                  >
                    <Feather
                      name="x-circle"
                      size={15}
                      color={BLOOD_THEME.subtleText}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* 4. Blood Group Selector */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="droplet"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>BLOOD GROUP NEEDED *</Text>
                </View>
              </View>
              <View
                style={styles.bloodGroupsGrid}
                accessibilityRole="radiogroup"
                accessibilityLabel="Blood group needed"
              >
                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = form.bloodGroup === bg.value;
                  return (
                    <TouchableOpacity
                      key={bg.value}
                      style={[
                        styles.bloodGroupChip,
                        isSelected && styles.bloodGroupChipActive,
                      ]}
                      onPress={() => {
                        clearFieldError("bloodGroup");
                        onChangeForm((prev) => ({
                          ...prev,
                          bloodGroup: bg.value,
                        }));
                      }}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`Select blood group ${bg.label}`}
                      activeOpacity={0.7}
                    >
                      {isSelected && (
                        <Feather
                          name="droplet"
                          size={11}
                          color={BLOOD_THEME.white}
                          style={styles.bloodGroupIcon}
                        />
                      )}
                      <Text
                        style={[
                          styles.bloodGroupChipText,
                          isSelected && styles.bloodGroupChipTextActive,
                        ]}
                      >
                        {bg.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {fieldErrors.bloodGroup ? (
                <View style={styles.fieldErrorRow}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.fieldErrorIcon}
                  />
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.bloodGroup}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* 5. Blood Bags Needed Selector */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="package"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>BLOOD BAGS NEEDED</Text>
                </View>
              </View>
              <View style={styles.bagsSelectorRow}>
                <View style={styles.bagsStepperBox}>
                  <TouchableOpacity
                    style={[
                      styles.stepperActionBtn,
                      (form.bagsNeeded || BLOOD_LIMITS.bagsMin) <=
                        BLOOD_LIMITS.bagsMin && styles.stepperActionBtnDisabled,
                    ]}
                    onPress={() =>
                      onChangeForm((prev) => ({
                        ...prev,
                        bagsNeeded: Math.max(
                          BLOOD_LIMITS.bagsMin,
                          (prev.bagsNeeded || 1) - 1,
                        ),
                      }))
                    }
                    disabled={(form.bagsNeeded || 1) <= BLOOD_LIMITS.bagsMin}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Decrease bag count"
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="minus"
                      size={15}
                      color={
                        (form.bagsNeeded || 1) <= BLOOD_LIMITS.bagsMin
                          ? BLOOD_THEME.borderStrong
                          : BLOOD_THEME.deepNavy
                      }
                    />
                  </TouchableOpacity>

                  <View style={styles.stepperValueContainer}>
                    <Text style={styles.stepperValueNumber}>
                      {form.bagsNeeded || 1}
                    </Text>
                    <Text style={styles.stepperValueUnit}>
                      {(form.bagsNeeded || 1) === 1 ? "Bag" : "Bags"}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.stepperActionBtn,
                      (form.bagsNeeded || 1) >= BLOOD_LIMITS.bagsMax &&
                        styles.stepperActionBtnDisabled,
                    ]}
                    onPress={() =>
                      onChangeForm((prev) => ({
                        ...prev,
                        bagsNeeded: Math.min(
                          BLOOD_LIMITS.bagsMax,
                          (prev.bagsNeeded || 1) + 1,
                        ),
                      }))
                    }
                    disabled={(form.bagsNeeded || 1) >= BLOOD_LIMITS.bagsMax}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Increase bag count"
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={
                        (form.bagsNeeded || 1) >= BLOOD_LIMITS.bagsMax
                          ? BLOOD_THEME.borderStrong
                          : BLOOD_THEME.deepNavy
                      }
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.bagsPresetsRow}>
                  {[1, 2, 3, 4].map((count) => {
                    const isSelected = (form.bagsNeeded || 1) === count;
                    return (
                      <TouchableOpacity
                        key={count}
                        style={[
                          styles.bagPresetChip,
                          isSelected && styles.bagPresetChipActive,
                        ]}
                        onPress={() =>
                          onChangeForm((prev) => ({
                            ...prev,
                            bagsNeeded: count,
                          }))
                        }
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`${count} bags`}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.bagPresetChipText,
                            isSelected && styles.bagPresetChipTextActive,
                          ]}
                        >
                          {count}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* 6. Hospital Location & Patient Room */}
            <View style={styles.formGroup}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.labelRowNoMargin}>
                  <Feather
                    name="map-pin"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel} numberOfLines={1}>
                    HOSPITAL LOCATION *
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.mapPickerTriggerBtn}
                  onPress={() => {
                    Keyboard.dismiss();
                    setIsMapPickerVisible(true);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Choose hospital location on map"
                >
                  <Feather
                    name="map"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.mapPickerTriggerIcon}
                  />
                  <Text style={styles.mapPickerTriggerText}>Select on Map</Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.inputWrapper,
                  Boolean(fieldErrors.location) && styles.inputWrapperError,
                ]}
              >
                <Feather
                  name="plus-circle"
                  size={16}
                  color={BLOOD_THEME.crimson}
                  style={styles.fieldLeadingIcon}
                />
                <TextInput
                  style={styles.formInput}
                  value={
                    form.hospitalName ??
                    (form.location ? form.location.split(",")[0] : "")
                  }
                  onChangeText={(text) => {
                    clearFieldError("location");
                    const matchedPop = POPULAR_HOSPITALS.find(
                      (h) => h.name.toLowerCase() === text.trim().toLowerCase(),
                    );
                    onChangeForm((prev) => {
                      const newAddress = matchedPop ? matchedPop.address : "";
                      const compiled = buildCompiledLocation(
                        text,
                        prev.floor,
                        prev.ward,
                        prev.bed,
                        prev.additionalLocationNotes,
                        newAddress,
                      );
                      return {
                        ...prev,
                        hospitalName: text,
                        hospitalAddress: newAddress,
                        location: compiled,
                        latitude: matchedPop ? matchedPop.latitude : undefined,
                        longitude: matchedPop
                          ? matchedPop.longitude
                          : undefined,
                      };
                    });
                  }}
                  maxLength={BLOOD_LIMITS.hospitalNameMax}
                  placeholder="Hospital name (or tap Select on Map)"
                  placeholderTextColor={BLOOD_THEME.subtleText}
                  accessible={true}
                  accessibilityLabel="Hospital name"
                />
                <TouchableOpacity
                  onPress={() => {
                    Keyboard.dismiss();
                    setIsMapPickerVisible(true);
                  }}
                  style={styles.inlineMapBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Open map picker"
                >
                  <Feather
                    name="navigation"
                    size={14}
                    color={BLOOD_THEME.crimson}
                  />
                </TouchableOpacity>
              </View>
              {Boolean(form.hospitalAddress) && (
                <View style={styles.confirmedAddressBanner}>
                  <Feather
                    name="map-pin"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.confirmedAddressIcon}
                  />
                  <Text
                    style={styles.confirmedAddressBannerText}
                    numberOfLines={2}
                  >
                    {form.hospitalAddress}
                  </Text>
                </View>
              )}
              {fieldErrors.location ? (
                <View style={styles.fieldErrorRow}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.fieldErrorIcon}
                  />
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.location}
                  </Text>
                </View>
              ) : null}

              {/* Floor, Ward, Bed */}
              <View style={styles.roomDetailsCard}>
                <View style={styles.roomCardHeader}>
                  <Feather
                    name="layers"
                    size={12}
                    color={BLOOD_THEME.subtleText}
                    style={styles.roomCardIcon}
                  />
                  <Text style={styles.roomCardTitle}>
                    PATIENT ROOM, BED & WARD DETAILS
                  </Text>
                </View>

                <View style={styles.roomGridRow}>
                  <View style={styles.roomCol}>
                    <Text style={styles.roomInputLabel}>FLOOR</Text>
                    <View style={styles.roomInputWrapper}>
                      <TextInput
                        style={styles.roomInput}
                        value={form.floor || ""}
                        onChangeText={(text) => {
                          onChangeForm((prev) => {
                            const currentHosp =
                              prev.hospitalName ||
                              (prev.location
                                ? prev.location.split(",")[0]
                                : "");
                            const compiled = buildCompiledLocation(
                              currentHosp,
                              text,
                              prev.ward,
                              prev.bed,
                              prev.additionalLocationNotes,
                              prev.hospitalAddress,
                            );
                            return { ...prev, floor: text, location: compiled };
                          });
                        }}
                        maxLength={40}
                        placeholder="e.g. 3rd"
                        placeholderTextColor={BLOOD_THEME.subtleText}
                        accessible={true}
                        accessibilityLabel="Hospital floor number"
                      />
                    </View>
                  </View>

                  <View style={styles.roomCol}>
                    <Text style={styles.roomInputLabel}>WARD / UNIT</Text>
                    <View style={styles.roomInputWrapper}>
                      <TextInput
                        style={styles.roomInput}
                        value={form.ward || ""}
                        onChangeText={(text) => {
                          onChangeForm((prev) => {
                            const currentHosp =
                              prev.hospitalName ||
                              (prev.location
                                ? prev.location.split(",")[0]
                                : "");
                            const compiled = buildCompiledLocation(
                              currentHosp,
                              prev.floor,
                              text,
                              prev.bed,
                              prev.additionalLocationNotes,
                              prev.hospitalAddress,
                            );
                            return { ...prev, ward: text, location: compiled };
                          });
                        }}
                        maxLength={50}
                        placeholder="Ward 4 / ICU"
                        placeholderTextColor={BLOOD_THEME.subtleText}
                        accessible={true}
                        accessibilityLabel="Hospital ward or unit"
                      />
                    </View>
                  </View>

                  <View style={styles.roomCol}>
                    <Text style={styles.roomInputLabel}>BED NO.</Text>
                    <View style={styles.roomInputWrapper}>
                      <TextInput
                        style={styles.roomInput}
                        value={form.bed || ""}
                        onChangeText={(text) => {
                          onChangeForm((prev) => {
                            const currentHosp =
                              prev.hospitalName ||
                              (prev.location
                                ? prev.location.split(",")[0]
                                : "");
                            const compiled = buildCompiledLocation(
                              currentHosp,
                              prev.floor,
                              prev.ward,
                              text,
                              prev.additionalLocationNotes,
                              prev.hospitalAddress,
                            );
                            return { ...prev, bed: text, location: compiled };
                          });
                        }}
                        maxLength={30}
                        placeholder="Bed 12"
                        placeholderTextColor={BLOOD_THEME.subtleText}
                        accessible={true}
                        accessibilityLabel="Patient bed number"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.roomNotesWrapper}>
                  <Feather
                    name="info"
                    size={12}
                    color={BLOOD_THEME.subtleText}
                    style={styles.roomNotesIcon}
                  />
                  <TextInput
                    style={styles.roomNotesInput}
                    value={form.additionalLocationNotes || ""}
                    onChangeText={(text) => {
                      onChangeForm((prev) => {
                        const currentHosp =
                          prev.hospitalName ||
                          (prev.location ? prev.location.split(",")[0] : "");
                        const compiled = buildCompiledLocation(
                          currentHosp,
                          prev.floor,
                          prev.ward,
                          prev.bed,
                          text,
                          prev.hospitalAddress,
                        );
                        return {
                          ...prev,
                          additionalLocationNotes: text,
                          location: compiled,
                        };
                      });
                    }}
                    maxLength={120}
                    placeholder="Directions (e.g. Cabin 201, Near Nurse Station)"
                    placeholderTextColor={BLOOD_THEME.subtleText}
                    accessible={true}
                    accessibilityLabel="Additional room directions"
                  />
                </View>
              </View>

              {form.location.trim().length > 0 && (
                <View style={styles.locationPreviewBanner}>
                  <Feather
                    name="navigation"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.locationPreviewIcon}
                  />
                  <View style={styles.locationPreviewBody}>
                    <Text style={styles.locationPreviewLabel}>
                      DONOR LOCATION PREVIEW
                    </Text>
                    <Text style={styles.locationPreviewText} numberOfLines={2}>
                      {form.location}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* 7. Urgency Selector */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="alert-triangle"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>URGENCY PRIORITY</Text>
                </View>
              </View>
              <View
                style={styles.urgencyRow}
                accessibilityRole="radiogroup"
                accessibilityLabel="Urgency priority"
              >
                {URGENCY_LEVELS.map((level) => {
                  const isSelected = form.urgency === level;
                  const isHigh = level === "High";
                  return (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.urgencyChip,
                        isSelected &&
                          (isHigh
                            ? styles.urgencyChipHighActive
                            : styles.urgencyChipActive),
                      ]}
                      onPress={() =>
                        onChangeForm((prev) => ({ ...prev, urgency: level }))
                      }
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`Priority ${level}`}
                      activeOpacity={0.7}
                    >
                      {isSelected && (
                        <View
                          style={[
                            styles.urgencyDot,
                            isHigh && styles.urgencyDotHigh,
                          ]}
                        />
                      )}
                      <Text
                        style={[
                          styles.urgencyChipText,
                          isSelected && styles.urgencyChipTextActive,
                        ]}
                      >
                        {level}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 8. Emergency Contact Phone */}
            <View style={styles.formGroup}>
              <View style={styles.labelRow}>
                <View style={styles.labelLeft}>
                  <Feather
                    name="phone"
                    size={13}
                    color={BLOOD_THEME.crimson}
                    style={styles.labelIcon}
                  />
                  <Text style={styles.formLabel}>EMERGENCY CONTACT PHONE *</Text>
                </View>
              </View>
              <View
                style={[
                  styles.inputWrapper,
                  Boolean(fieldErrors.contactPhone) && styles.inputWrapperError,
                ]}
              >
                <Feather
                  name="phone"
                  size={16}
                  color={
                    fieldErrors.contactPhone
                      ? BLOOD_THEME.crimson
                      : BLOOD_THEME.subtleText
                  }
                  style={styles.fieldLeadingIcon}
                />
                <TextInput
                  style={styles.formInput}
                  value={form.contactPhone}
                  onChangeText={(text) => {
                    clearFieldError("contactPhone");
                    onChangeForm((prev) => ({ ...prev, contactPhone: text }));
                  }}
                  maxLength={20}
                  placeholder="e.g. +880 1700-000000"
                  placeholderTextColor={BLOOD_THEME.subtleText}
                  keyboardType="phone-pad"
                  accessible={true}
                  accessibilityLabel="Emergency contact phone number"
                />
                {form.contactPhone.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      clearFieldError("contactPhone");
                      onChangeForm((prev) => ({ ...prev, contactPhone: "" }));
                    }}
                    style={styles.clearBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear contact phone"
                  >
                    <Feather
                      name="x-circle"
                      size={15}
                      color={BLOOD_THEME.subtleText}
                    />
                  </TouchableOpacity>
                )}
              </View>
              {fieldErrors.contactPhone ? (
                <View style={styles.fieldErrorRow}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={BLOOD_THEME.crimson}
                    style={styles.fieldErrorIcon}
                  />
                  <Text style={styles.fieldErrorText}>
                    {fieldErrors.contactPhone}
                  </Text>
                </View>
              ) : null}
            </View>
          </ScrollView>

          {/* Bottom Docked Action Footer */}
          <View
            style={[
              styles.modalFooter,
              {
                paddingBottom: isKeyboardOpen
                  ? 12
                  : Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.modalFooterInner}>
              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  isSubmitting && styles.submitBtnDisabled,
                ]}
                onPress={handlePublishPress}
                disabled={isSubmitting}
                activeOpacity={0.88}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Publish blood request"
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={BLOOD_THEME.white} />
                ) : (
                  <>
                    <Feather
                      name="send"
                      size={16}
                      color={BLOOD_THEME.white}
                      style={styles.submitBtnIcon}
                    />
                    <Text style={styles.submitBtnText}>
                      Publish Blood Request
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ModalKeyboardAvoidingView>
      </SafeAreaView>

      {/* Inline Hospital Map Location Picker Overlay (sibling of SafeAreaView to avoid double/triple insets) */}
      <HospitalMapPickerModal
        visible={isMapPickerVisible}
        renderInline={true}
        initialHospitalName={
          form.hospitalName ||
          (form.location ? form.location.split(",")[0] : undefined)
        }
        initialLatitude={form.latitude}
        initialLongitude={form.longitude}
        initialAddress={form.hospitalAddress}
        onSelectHospital={handleSelectHospitalFromMap}
        onClose={() => setIsMapPickerVisible(false)}
      />

      {visible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
      </View>
    </Modal>
  );
});
