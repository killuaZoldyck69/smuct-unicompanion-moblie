import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import {
  BUS_ADMIN_LIMITS,
  BusFormDraft,
  BusFormFieldErrors,
  busScheduleToFormDraft,
  createEmptyBusFormDraft,
  moveStopInList,
  normalizeAdminStops,
  parseStopsFromText,
  validateAndBuildBusCreatePayload,
  validateAndBuildBusUpdatePayload,
} from "@/features/bus/bus-admin-logic";
import { BusPressable } from "@/features/bus/components/bus-pressable";
import type {
  BusDirection,
  BusOperatingDay,
  BusScheduleItem,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "@/features/bus/types";
import { colors } from "@/theme/colors";
import { BusDriverNotesSection } from "./bus-driver-notes-section";
import { BusScheduleTimingSection } from "./bus-schedule-timing-section";
import { BusStopsBuilder } from "./bus-stops-builder";
import { BusTimePicker } from "./bus-time-picker";
import { busFormModalStyles as styles } from "./bus-form-modal-styles";

interface BusFormModalProps {
  visible: boolean;
  editingRoute: BusScheduleItem | null;
  isSubmitting: boolean;
  isOffline: boolean;
  onClose: () => void;
  onNoChangesClose: () => void;
  onSubmitCreate: (payload: CreateBusScheduleInput) => Promise<void>;
  onSubmitUpdate: (
    id: string,
    payload: UpdateBusScheduleInput,
  ) => Promise<void>;
}

const CLOSE_BTN_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

export const BusFormModal = React.memo(function BusFormModal({
  visible,
  editingRoute,
  isSubmitting,
  isOffline,
  onClose,
  onNoChangesClose,
  onSubmitCreate,
  onSubmitUpdate,
}: BusFormModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "dark-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);

  const busNumberInputRef = useRef<TextInput>(null);
  const isEditing = Boolean(editingRoute);
  const [draft, setDraft] = useState<BusFormDraft>(() =>
    createEmptyBusFormDraft(),
  );
  const [stopInput, setStopInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState<BusFormFieldErrors>({});
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDraft(
      editingRoute
        ? busScheduleToFormDraft(editingRoute)
        : createEmptyBusFormDraft(),
    );
    setStopInput("");
    setFieldErrors({});
    setIsTimePickerOpen(false);
  }, [visible, editingRoute]);

  const clearFieldError = useCallback((key: keyof BusFormFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleSetDirection = useCallback((direction: BusDirection) => {
    setDraft((prev) => ({ ...prev, direction }));
  }, []);

  const handleOpenTimePicker = useCallback(() => {
    Keyboard.dismiss();
    setIsTimePickerOpen(true);
  }, []);

  const handleSelectDepartureTime = useCallback(
    (departureTime: string) => {
      setDraft((prev) => ({ ...prev, departureTime }));
      clearFieldError("departureTime");
    },
    [clearFieldError],
  );

  const handleSetOperatingDays = useCallback(
    (operatingDays: BusOperatingDay[]) => {
      setDraft((prev) => ({ ...prev, operatingDays }));
      clearFieldError("operatingDays");
    },
    [clearFieldError],
  );

  const handleAddStops = useCallback(() => {
    const parsed = parseStopsFromText(stopInput);
    if (parsed.length === 0) return;

    const combined = normalizeAdminStops([...draft.stops, ...parsed]);
    if (combined.length > BUS_ADMIN_LIMITS.maxStopsCount) {
      Toast.show({
        type: "error",
        text1: "Stop limit reached",
        text2: `At most ${BUS_ADMIN_LIMITS.maxStopsCount} stops per route.`,
      });
    }
    setDraft((prev) => ({
      ...prev,
      stops: combined.slice(0, BUS_ADMIN_LIMITS.maxStopsCount),
    }));
    setStopInput("");
    clearFieldError("stops");
  }, [stopInput, draft.stops, clearFieldError]);

  const handleMoveStop = useCallback(
    (fromIdx: number, toIdx: number) => {
      setDraft((prev) => ({
        ...prev,
        stops: moveStopInList(prev.stops, fromIdx, toIdx),
      }));
      clearFieldError("stops");
    },
    [clearFieldError],
  );

  const handleRemoveStop = useCallback((idx: number) => {
    setDraft((prev) => ({
      ...prev,
      stops: prev.stops.filter((_, i) => i !== idx),
    }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (isSubmitting || isOffline) return;

    if (editingRoute) {
      const result = validateAndBuildBusUpdatePayload(draft, editingRoute);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors);
        Toast.show({
          type: "error",
          text1: "Please fix form errors",
          text2: result.firstError,
        });
        return;
      }
      if (!result.hasChanges) {
        onNoChangesClose();
        return;
      }
      await onSubmitUpdate(editingRoute.id, result.payload);
      return;
    }

    const result = validateAndBuildBusCreatePayload(draft);
    if (!result.ok) {
      setFieldErrors(result.fieldErrors);
      Toast.show({
        type: "error",
        text1: "Please fix form errors",
        text2: result.firstError,
      });
      return;
    }
    await onSubmitCreate(result.payload);
  }, [
    isSubmitting,
    isOffline,
    editingRoute,
    draft,
    onNoChangesClose,
    onSubmitCreate,
    onSubmitUpdate,
  ]);

  return (
    <Modal
      visible={syncedVisible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <View style={styles.modalBackdrop} accessibilityViewIsModal={true}>
        <ModalKeyboardAvoidingView style={styles.modalSheet}>
          <SafeAreaView
            style={styles.safeArea}
            edges={["top", "bottom", "left", "right"]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderInner}>
                <BusPressable
                  containerStyle={styles.closeBtnClip}
                  style={styles.closeBtn}
                  onPress={onClose}
                  disabled={isSubmitting}
                  hitSlop={CLOSE_BTN_HIT_SLOP}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSubmitting }}
                  accessibilityLabel="Close route form"
                >
                  <Feather name="x" size={20} color={colors.navyDeep} />
                </BusPressable>

                <View style={styles.headerTextCol}>
                  <Text
                    style={styles.modalTitle}
                    accessibilityRole="header"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    maxFontSizeMultiplier={1.25}
                  >
                    {isEditing ? "Edit Bus Route" : "Add Bus Route"}
                  </Text>
                  <Text
                    style={styles.modalSubtitle}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    maxFontSizeMultiplier={1.2}
                  >
                    {isEditing
                      ? "Update schedule, stops, or driver details"
                      : "Configure shuttle schedule for students"}
                  </Text>
                </View>

                <View style={styles.headerSpacer} />
              </View>
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {isOffline ? (
                <View
                  style={styles.offlineBanner}
                  accessible={true}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  <Feather
                    name="wifi-off"
                    size={14}
                    color={colors.semantic.amber.darkText}
                  />
                  <Text style={styles.offlineBannerText}>
                    You're offline. Saving bus route changes requires an internet connection.
                  </Text>
                </View>
              ) : null}

              <BusScheduleTimingSection
                direction={draft.direction}
                departureTime={draft.departureTime}
                departureTimeError={fieldErrors.departureTime}
                operatingDays={draft.operatingDays}
                operatingDaysError={fieldErrors.operatingDays}
                onSelectDirection={handleSetDirection}
                onOpenTimePicker={handleOpenTimePicker}
                onSelectTimePreset={handleSelectDepartureTime}
                onSetOperatingDays={handleSetOperatingDays}
              />

              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
                  Route Name *
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    fieldErrors.route && styles.inputErrorBorder,
                  ]}
                  value={draft.route}
                  onChangeText={(route) => {
                    setDraft((prev) => ({ ...prev, route }));
                    clearFieldError("route");
                  }}
                  maxLength={BUS_ADMIN_LIMITS.maxRouteLength}
                  autoCapitalize="words"
                  returnKeyType="next"
                  blurOnSubmit={false}
                  onSubmitEditing={() => busNumberInputRef.current?.focus()}
                  placeholder="e.g. Mirpur 10 to Permanent Campus"
                  placeholderTextColor={colors.slate500}
                  accessible={true}
                  accessibilityLabel="Route name"
                />
                {fieldErrors.route ? (
                  <Text
                    style={styles.errorText}
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                  >
                    {fieldErrors.route}
                  </Text>
                ) : null}
              </View>

              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel} maxFontSizeMultiplier={1.25}>
                  Bus Number *
                </Text>
                <TextInput
                  ref={busNumberInputRef}
                  style={[
                    styles.textInput,
                    fieldErrors.busNumber && styles.inputErrorBorder,
                  ]}
                  value={draft.busNumber}
                  onChangeText={(busNumber) => {
                    setDraft((prev) => ({ ...prev, busNumber }));
                    clearFieldError("busNumber");
                  }}
                  maxLength={BUS_ADMIN_LIMITS.maxBusNumberLength}
                  autoCapitalize="characters"
                  returnKeyType="done"
                  placeholder="e.g. Bus 15 or Shuttle A"
                  placeholderTextColor={colors.slate500}
                  accessible={true}
                  accessibilityLabel="Bus number"
                />
                {fieldErrors.busNumber ? (
                  <Text
                    style={styles.errorText}
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                  >
                    {fieldErrors.busNumber}
                  </Text>
                ) : null}
              </View>

              <BusStopsBuilder
                stops={draft.stops}
                stopInput={stopInput}
                error={fieldErrors.stops}
                onChangeStopInput={setStopInput}
                onAddStops={handleAddStops}
                onMoveStop={handleMoveStop}
                onRemoveStop={handleRemoveStop}
              />

              <BusDriverNotesSection
                driverName={draft.driverName}
                driverPhone={draft.driverPhone}
                notes={draft.notes}
                isActive={draft.isActive}
                fieldErrors={fieldErrors}
                onChangeDriverName={(driverName) => {
                  setDraft((prev) => ({ ...prev, driverName }));
                  clearFieldError("driverName");
                }}
                onChangeDriverPhone={(driverPhone) => {
                  setDraft((prev) => ({ ...prev, driverPhone }));
                  clearFieldError("driverPhone");
                }}
                onChangeNotes={(notes) => {
                  setDraft((prev) => ({ ...prev, notes }));
                  clearFieldError("notes");
                }}
                onToggleActive={(isActive) =>
                  setDraft((prev) => ({ ...prev, isActive }))
                }
              />
            </ScrollView>

            <View style={styles.footerBar}>
              <View style={styles.footerBarInner}>
                <BusPressable
                  containerStyle={styles.cancelFooterClip}
                  style={styles.cancelFooterBtn}
                  onPress={onClose}
                  disabled={isSubmitting}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSubmitting }}
                  accessibilityLabel="Cancel"
                >
                  <Text
                    style={styles.cancelFooterText}
                    maxFontSizeMultiplier={1.25}
                  >
                    Cancel
                  </Text>
                </BusPressable>

                <BusPressable
                  containerStyle={[
                    styles.submitFooterClip,
                    (isSubmitting || isOffline) && styles.submitFooterDisabled,
                  ]}
                  style={styles.submitFooterBtn}
                  onPress={() => {
                    void handleSubmit();
                  }}
                  disabled={isSubmitting || isOffline}
                  rippleColor={colors.whiteAlpha20}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: isSubmitting || isOffline,
                    busy: isSubmitting,
                  }}
                  accessibilityLabel={
                    isEditing ? "Save route changes" : "Create bus route"
                  }
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text
                      style={styles.submitFooterText}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      maxFontSizeMultiplier={1.25}
                    >
                      {isEditing ? "Save Changes" : "Create Route"}
                    </Text>
                  )}
                </BusPressable>
              </View>
            </View>
          </SafeAreaView>

          <BusTimePicker
            visible={isTimePickerOpen}
            value={draft.departureTime}
            onSelect={handleSelectDepartureTime}
            onClose={() => setIsTimePickerOpen(false)}
          />
        </ModalKeyboardAvoidingView>
        {syncedVisible ? (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        ) : null}
      </View>
    </Modal>
  );
});
