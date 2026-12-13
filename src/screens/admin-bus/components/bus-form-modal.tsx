import React, { useEffect, useState, useCallback } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import { colors } from "@/theme/colors";
import {
  BUS_ADMIN_LIMITS,
  BUS_DAY_SHORT_LABELS,
  BUS_OPERATING_DAYS,
  BUS_QUICK_TIME_PRESETS,
  DEFAULT_BUS_OPERATING_DAYS,
  BusFormDraft,
  BusFormFieldErrors,
  busScheduleToFormDraft,
  createEmptyBusFormDraft,
  moveStopInList,
  normalizeAdminStops,
  parseStopsFromText,
  toggleOperatingDayInList,
  validateAndBuildBusCreatePayload,
  validateAndBuildBusUpdatePayload,
} from "@/features/bus/bus-admin-logic";
import type {
  BusDirection,
  BusScheduleItem,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "@/features/bus/types";
import { ADMIN_BUS_THEME, fontFamily, titleFontFamily } from "../constants";
import { BusTimePicker } from "./bus-time-picker";

interface BusFormModalProps {
  visible: boolean;
  editingRoute: BusScheduleItem | null;
  isSubmitting: boolean;
  isOffline: boolean;
  onClose: () => void;
  onSubmitCreate: (payload: CreateBusScheduleInput) => Promise<void>;
  onSubmitUpdate: (
    id: string,
    payload: UpdateBusScheduleInput,
  ) => Promise<void>;
}

export const BusFormModal = React.memo(function BusFormModal({
  visible,
  editingRoute,
  isSubmitting,
  isOffline,
  onClose,
  onSubmitCreate,
  onSubmitUpdate,
}: BusFormModalProps) {
  const isEditing = Boolean(editingRoute);
  const [draft, setDraft] = useState<BusFormDraft>(() =>
    createEmptyBusFormDraft(),
  );
  const [stopInput, setStopInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState<BusFormFieldErrors>({});
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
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
      if (!prev[key]) {
        return prev;
      }
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleSetDirection = useCallback((direction: BusDirection) => {
    setDraft((prev) => ({ ...prev, direction }));
  }, []);

  const handleAddStops = useCallback(() => {
    const parsed = parseStopsFromText(stopInput);
    if (parsed.length === 0) {
      return;
    }
    setDraft((prev) => {
      const combined = normalizeAdminStops([...prev.stops, ...parsed]);
      if (combined.length > BUS_ADMIN_LIMITS.maxStopsCount) {
        Toast.show({
          type: "error",
          text1: "Stop limit reached",
          text2: `At most ${BUS_ADMIN_LIMITS.maxStopsCount} stops per route.`,
        });
        return {
          ...prev,
          stops: combined.slice(0, BUS_ADMIN_LIMITS.maxStopsCount),
        };
      }
      return { ...prev, stops: combined };
    });
    setStopInput("");
    clearFieldError("stops");
  }, [stopInput, clearFieldError]);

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

  const handleRemoveStop = useCallback(
    (idx: number) => {
      setDraft((prev) => ({
        ...prev,
        stops: prev.stops.filter((_, i) => i !== idx),
      }));
    },
    [],
  );

  const handleSubmit = useCallback(async () => {
    if (isSubmitting || isOffline) {
      return;
    }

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
        Toast.show({
          type: "info",
          text1: "No changes to save",
        });
        onClose();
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
    onClose,
    onSubmitCreate,
    onSubmitUpdate,
  ]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <View style={styles.modalBackdrop}>
        <ModalKeyboardAvoidingView style={styles.modalSheet}>
          <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={onClose}
                disabled={isSubmitting}
                style={styles.closeBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close route form"
              >
                <Feather name="x" size={20} color={colors.navyDeep} />
              </TouchableOpacity>
              <View style={styles.headerTextCol}>
                <Text style={styles.modalTitle}>
                  {isEditing ? "Edit Bus Route" : "Add Bus Route"}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {isEditing
                    ? "Update schedule, stops, or driver details"
                    : "Configure shuttle schedule for students"}
                </Text>
              </View>
              <View style={styles.headerSpacer} />
            </View>

            {/* Form Body */}
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* 1. Direction Segmented Control */}
              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Travel Direction</Text>
                <View style={styles.segmentRow}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      draft.direction === "TO_CAMPUS" &&
                        styles.segmentBtnActiveTo,
                    ]}
                    onPress={() => handleSetDirection("TO_CAMPUS")}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="tab"
                    accessibilityState={{
                      selected: draft.direction === "TO_CAMPUS",
                    }}
                    accessibilityLabel="To Campus direction"
                  >
                    <Feather
                      name="arrow-up-right"
                      size={14}
                      color={
                        draft.direction === "TO_CAMPUS"
                          ? colors.semantic.emerald.darker
                          : colors.slate500
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        draft.direction === "TO_CAMPUS" &&
                          styles.segmentTextTo,
                      ]}
                    >
                      To Campus
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      draft.direction === "FROM_CAMPUS" &&
                        styles.segmentBtnActiveFrom,
                    ]}
                    onPress={() => handleSetDirection("FROM_CAMPUS")}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="tab"
                    accessibilityState={{
                      selected: draft.direction === "FROM_CAMPUS",
                    }}
                    accessibilityLabel="From Campus direction"
                  >
                    <Feather
                      name="arrow-down-left"
                      size={14}
                      color={
                        draft.direction === "FROM_CAMPUS"
                          ? colors.semantic.blue.darker
                          : colors.slate500
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        draft.direction === "FROM_CAMPUS" &&
                          styles.segmentTextFrom,
                      ]}
                    >
                      From Campus
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 2. Route Name & Bus Number */}
              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Route Name *</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    fieldErrors.route && styles.inputErrorBorder,
                  ]}
                  value={draft.route}
                  onChangeText={(text) => {
                    setDraft((prev) => ({ ...prev, route: text }));
                    clearFieldError("route");
                  }}
                  maxLength={BUS_ADMIN_LIMITS.maxRouteLength}
                  placeholder="e.g. Mirpur 10 to Permanent Campus"
                  placeholderTextColor={colors.slate400}
                  accessible={true}
                  accessibilityLabel="Route name"
                />
                {fieldErrors.route ? (
                  <Text style={styles.errorText}>{fieldErrors.route}</Text>
                ) : null}
              </View>

              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Bus Number *</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    fieldErrors.busNumber && styles.inputErrorBorder,
                  ]}
                  value={draft.busNumber}
                  onChangeText={(text) => {
                    setDraft((prev) => ({ ...prev, busNumber: text }));
                    clearFieldError("busNumber");
                  }}
                  maxLength={BUS_ADMIN_LIMITS.maxBusNumberLength}
                  placeholder="e.g. Bus 15 or Shuttle A"
                  placeholderTextColor={colors.slate400}
                  accessible={true}
                  accessibilityLabel="Bus number"
                />
                {fieldErrors.busNumber ? (
                  <Text style={styles.errorText}>{fieldErrors.busNumber}</Text>
                ) : null}
              </View>

              {/* 3. Departure Time + Presets */}
              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Departure Time *</Text>
                <TouchableOpacity
                  style={[
                    styles.timePickerButton,
                    fieldErrors.departureTime && styles.inputErrorBorder,
                  ]}
                  onPress={() => setIsTimePickerOpen(true)}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Select departure time, current ${draft.departureTime}`}
                >
                  <View style={styles.timePickerLeft}>
                    <Feather name="clock" size={16} color={colors.navyDeep} />
                    <Text style={styles.timePickerValue}>
                      {draft.departureTime}
                    </Text>
                  </View>
                  <Text style={styles.timePickerAction}>Change Time</Text>
                </TouchableOpacity>
                {fieldErrors.departureTime ? (
                  <Text style={styles.errorText}>
                    {fieldErrors.departureTime}
                  </Text>
                ) : null}

                <View style={styles.presetRow}>
                  {BUS_QUICK_TIME_PRESETS.map((preset) => {
                    const isSelected = draft.departureTime === preset;
                    return (
                      <TouchableOpacity
                        key={preset}
                        style={[
                          styles.presetChip,
                          isSelected && styles.presetChipActive,
                        ]}
                        onPress={() => {
                          setDraft((prev) => ({
                            ...prev,
                            departureTime: preset,
                          }));
                          clearFieldError("departureTime");
                        }}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Set time to ${preset}`}
                      >
                        <Text
                          style={[
                            styles.presetChipText,
                            isSelected && styles.presetChipTextActive,
                          ]}
                          maxFontSizeMultiplier={1.35}
                        >
                          {preset}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 4. Operating Days */}
              <View style={styles.sectionBlock}>
                <View style={styles.labelWithActions}>
                  <Text style={styles.fieldLabel}>Operating Days *</Text>
                  <View style={styles.dayPresetsRow}>
                    <TouchableOpacity
                      style={styles.miniPresetBtn}
                      onPress={() => {
                        setDraft((prev) => ({
                          ...prev,
                          operatingDays: [...DEFAULT_BUS_OPERATING_DAYS],
                        }));
                        clearFieldError("operatingDays");
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Select Sunday through Thursday"
                    >
                      <Text style={styles.miniPresetText}>Sun–Thu</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.miniPresetBtn}
                      onPress={() => {
                        setDraft((prev) => ({
                          ...prev,
                          operatingDays: [...BUS_OPERATING_DAYS],
                        }));
                        clearFieldError("operatingDays");
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Select all days daily"
                    >
                      <Text style={styles.miniPresetText}>Daily</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.daysGrid}>
                  {BUS_OPERATING_DAYS.map((day) => {
                    const selected = draft.operatingDays.includes(day);
                    return (
                      <TouchableOpacity
                        key={day}
                        style={[
                          styles.dayChip,
                          selected && styles.dayChipActive,
                        ]}
                        onPress={() => {
                          setDraft((prev) => ({
                            ...prev,
                            operatingDays: toggleOperatingDayInList(
                              prev.operatingDays,
                              day,
                            ),
                          }));
                          clearFieldError("operatingDays");
                        }}
                        accessible={true}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        accessibilityLabel={BUS_DAY_SHORT_LABELS[day]}
                      >
                        <Text
                          style={[
                            styles.dayChipText,
                            selected && styles.dayChipTextActive,
                          ]}
                          maxFontSizeMultiplier={1.35}
                        >
                          {BUS_DAY_SHORT_LABELS[day]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {fieldErrors.operatingDays ? (
                  <Text style={styles.errorText}>
                    {fieldErrors.operatingDays}
                  </Text>
                ) : null}
              </View>

              {/* 5. Interactive Stop Builder */}
              <View style={styles.sectionBlock}>
                <View style={styles.labelWithActions}>
                  <Text style={styles.fieldLabel}>Route Stops *</Text>
                  <Text style={styles.counterText}>
                    {draft.stops.length} / {BUS_ADMIN_LIMITS.maxStopsCount}
                  </Text>
                </View>

                <View style={styles.stopAddRow}>
                  <TextInput
                    style={styles.stopInput}
                    value={stopInput}
                    onChangeText={setStopInput}
                    onSubmitEditing={handleAddStops}
                    returnKeyType="done"
                    placeholder="Add stop or paste comma-separated..."
                    placeholderTextColor={colors.slate400}
                    accessible={true}
                    accessibilityLabel="Add route stop input"
                  />
                  <TouchableOpacity
                    style={[
                      styles.addStopBtn,
                      !stopInput.trim() && styles.addStopBtnDisabled,
                    ]}
                    onPress={handleAddStops}
                    disabled={!stopInput.trim()}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Add stop to route"
                  >
                    <Feather name="plus" size={16} color={colors.white} />
                    <Text style={styles.addStopBtnText}>Add</Text>
                  </TouchableOpacity>
                </View>

                {fieldErrors.stops ? (
                  <Text style={styles.errorText}>{fieldErrors.stops}</Text>
                ) : null}

                {draft.stops.length > 0 ? (
                  <View style={styles.stopsListBox}>
                    {draft.stops.map((stop, idx) => (
                      <View
                        key={`${stop}-${idx}`}
                        style={[
                          styles.stopRow,
                          idx > 0 && styles.stopRowDivider,
                        ]}
                      >
                        <View style={styles.stopIndexPill}>
                          <Text
                            style={styles.stopIndexText}
                            maxFontSizeMultiplier={1.35}
                          >
                            {idx + 1}
                          </Text>
                        </View>
                        <Text style={styles.stopNameText} numberOfLines={2}>
                          {stop}
                        </Text>

                        <View style={styles.stopControls}>
                          <TouchableOpacity
                            style={[
                              styles.stopControlBtn,
                              idx === 0 && styles.stopControlDisabled,
                            ]}
                            onPress={() => handleMoveStop(idx, idx - 1)}
                            disabled={idx === 0}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Move ${stop} up`}
                          >
                            <Feather
                              name="chevron-up"
                              size={15}
                              color={colors.slate700}
                            />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={[
                              styles.stopControlBtn,
                              idx === draft.stops.length - 1 &&
                                styles.stopControlDisabled,
                            ]}
                            onPress={() => handleMoveStop(idx, idx + 1)}
                            disabled={idx === draft.stops.length - 1}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Move ${stop} down`}
                          >
                            <Feather
                              name="chevron-down"
                              size={15}
                              color={colors.slate700}
                            />
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.stopRemoveBtn}
                            onPress={() => handleRemoveStop(idx)}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove stop ${stop}`}
                          >
                            <Feather
                              name="x"
                              size={15}
                              color={colors.semantic.red.deep}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.helperText}>
                    Tip: You can paste multiple stops separated by commas.
                  </Text>
                )}
              </View>

              {/* 6. Driver Details */}
              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Driver Name (Optional)</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    fieldErrors.driverName && styles.inputErrorBorder,
                  ]}
                  value={draft.driverName}
                  onChangeText={(text) => {
                    setDraft((prev) => ({ ...prev, driverName: text }));
                    clearFieldError("driverName");
                  }}
                  maxLength={BUS_ADMIN_LIMITS.maxDriverNameLength}
                  placeholder="e.g. Md. Karim"
                  placeholderTextColor={colors.slate400}
                  accessible={true}
                  accessibilityLabel="Driver name"
                />
                {fieldErrors.driverName ? (
                  <Text style={styles.errorText}>{fieldErrors.driverName}</Text>
                ) : null}
              </View>

              <View style={styles.sectionBlock}>
                <Text style={styles.fieldLabel}>Driver Phone (Optional)</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    fieldErrors.driverPhone && styles.inputErrorBorder,
                  ]}
                  value={draft.driverPhone}
                  onChangeText={(text) => {
                    setDraft((prev) => ({ ...prev, driverPhone: text }));
                    clearFieldError("driverPhone");
                  }}
                  keyboardType="phone-pad"
                  placeholder="e.g. 01712345678"
                  placeholderTextColor={colors.slate400}
                  accessible={true}
                  accessibilityLabel="Driver phone number"
                />
                {fieldErrors.driverPhone ? (
                  <Text style={styles.errorText}>
                    {fieldErrors.driverPhone}
                  </Text>
                ) : null}
              </View>

              {/* 7. Notes */}
              <View style={styles.sectionBlock}>
                <View style={styles.labelWithActions}>
                  <Text style={styles.fieldLabel}>Route Notes (Optional)</Text>
                  <Text style={styles.counterText}>
                    {draft.notes.length} / {BUS_ADMIN_LIMITS.maxNotesLength}
                  </Text>
                </View>
                <TextInput
                  style={[
                    styles.textArea,
                    fieldErrors.notes && styles.inputErrorBorder,
                  ]}
                  value={draft.notes}
                  onChangeText={(text) => {
                    setDraft((prev) => ({ ...prev, notes: text }));
                    clearFieldError("notes");
                  }}
                  multiline={true}
                  numberOfLines={3}
                  textAlignVertical="top"
                  maxLength={BUS_ADMIN_LIMITS.maxNotesLength}
                  placeholder="Pickup instructions, gate number, or seasonal remarks..."
                  placeholderTextColor={colors.slate400}
                  accessible={true}
                  accessibilityLabel="Route notes"
                />
                {fieldErrors.notes ? (
                  <Text style={styles.errorText}>{fieldErrors.notes}</Text>
                ) : null}
              </View>

              {/* 8. Visibility Toggle */}
              <View style={styles.visibilityCard}>
                <View style={styles.visibilityTextCol}>
                  <Text style={styles.visibilityTitle}>
                    {draft.isActive
                      ? "Active — Visible to students"
                      : "Paused — Hidden from students"}
                  </Text>
                  <Text style={styles.visibilitySub}>
                    Paused schedules remain saved for quick seasonal re-enabling.
                  </Text>
                </View>
                <Switch
                  value={draft.isActive}
                  onValueChange={(val) =>
                    setDraft((prev) => ({ ...prev, isActive: val }))
                  }
                  trackColor={{
                    false: colors.slate300,
                    true: colors.semantic.emerald.solid,
                  }}
                  thumbColor={colors.white}
                  accessible={true}
                  accessibilityLabel="Toggle route active visibility"
                />
              </View>
            </ScrollView>

            {/* Footer Actions */}
            <View style={styles.footerBar}>
              <TouchableOpacity
                style={styles.cancelFooterBtn}
                onPress={onClose}
                disabled={isSubmitting}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.cancelFooterText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitFooterBtn,
                  (isSubmitting || isOffline) && styles.submitFooterDisabled,
                ]}
                onPress={() => {
                  void handleSubmit();
                }}
                disabled={isSubmitting || isOffline}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={isEditing ? "Save route changes" : "Create bus route"}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.submitFooterText}>
                    {isEditing ? "Save Changes" : "Create Route"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          <BusTimePicker
            visible={isTimePickerOpen}
            value={draft.departureTime}
            onSelect={(formattedTime) => {
              setDraft((prev) => ({ ...prev, departureTime: formattedTime }));
              clearFieldError("departureTime");
            }}
            onClose={() => setIsTimePickerOpen(false)}
          />
        </ModalKeyboardAvoidingView>

        <Toast config={toastConfig} />
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.scrimDark,
  },
  modalSheet: {
    flex: 1,
    backgroundColor: colors.homeBackground,
  },
  safeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    backgroundColor: colors.white,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.slate100,
  },
  headerTextCol: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerSpacer: {
    width: 44,
  },
  modalTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyDeep,
  },
  modalSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 32,
  },
  sectionBlock: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.slate700,
    marginBottom: 6,
  },
  labelWithActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  counterText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate500,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  segmentBtnActiveTo: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.solid,
  },
  segmentBtnActiveFrom: {
    backgroundColor: colors.semantic.blue.tint,
    borderColor: colors.semantic.blue.solid,
  },
  segmentText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
  },
  segmentTextTo: {
    color: colors.semantic.emerald.darker,
  },
  segmentTextFrom: {
    color: colors.semantic.blue.darker,
  },
  textInput: {
    fontFamily,
    fontSize: 14,
    color: colors.onSurface,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  textArea: {
    fontFamily,
    fontSize: 14,
    color: colors.onSurface,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 84,
  },
  inputErrorBorder: {
    borderColor: colors.semantic.red.accent,
  },
  errorText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.semantic.red.accent,
    marginTop: 5,
  },
  helperText: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 6,
  },
  timePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  timePickerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  timePickerValue: {
    fontFamily: titleFontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyDeep,
  },
  timePickerAction: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  presetChipActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  presetChipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
  },
  presetChipTextActive: {
    color: colors.white,
  },
  dayPresetsRow: {
    flexDirection: "row",
    gap: 6,
  },
  miniPresetBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: ADMIN_BUS_THEME.pillRadius,
    backgroundColor: colors.slate100,
  },
  miniPresetText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.navyDeep,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  dayChip: {
    minWidth: 46,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
  },
  dayChipActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  dayChipText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate600,
  },
  dayChipTextActive: {
    color: colors.white,
  },
  stopAddRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stopInput: {
    flex: 1,
    fontFamily,
    fontSize: 14,
    color: colors.onSurface,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  addStopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.navyDeep,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  addStopBtnDisabled: {
    opacity: 0.45,
  },
  addStopBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
  stopsListBox: {
    marginTop: 10,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  stopRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.dividerSubtle,
  },
  stopIndexPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  stopIndexText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.navyDeep,
  },
  stopNameText: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  stopControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stopControlBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.slate50,
    alignItems: "center",
    justifyContent: "center",
  },
  stopControlDisabled: {
    opacity: 0.3,
  },
  stopRemoveBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  visibilityCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 14,
    gap: 12,
  },
  visibilityTextCol: {
    flex: 1,
  },
  visibilityTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.onSurface,
  },
  visibilitySub: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    marginTop: 2,
    lineHeight: 16,
  },
  footerBar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  cancelFooterBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelFooterText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.slate700,
  },
  submitFooterBtn: {
    flex: 2,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.navyDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  submitFooterDisabled: {
    opacity: 0.6,
  },
  submitFooterText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.white,
  },
});
