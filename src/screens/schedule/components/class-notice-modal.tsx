import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { useCreateClassNotice, useDeleteClassNotice } from "@/features/hubs/useHubs";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { colors } from "@/theme/colors";
import {
  BENTO_COLORS,
  ClassNoticeType,
  ClassRoutineItem,
  fontFamily,
} from "../constants";
import {
  formatDhakaShortDate,
  formatMinutes12h,
  formatTimeDisplay,
  resolveUpcomingDateForWeekday,
} from "../utils";
import {
  CLASS_NOTICE_LIMITS,
  buildClassNoticeSubmission,
  buildDisplayTimeRange,
  extractClassNoticeErrorMessage,
  parseMinutesRangeFromNotice,
  resolveOriginalSessionMinutes,
  shiftSameDayMinutes,
  updateEndMinuteSameDay,
  updateStartMinuteSameDay,
} from "../schedule-logic";
import { ClassNoticeClearConfirm } from "./class-notice-clear-confirm";
import { ClassNoticeTimePicker } from "./class-notice-time-picker";

interface ClassNoticeModalProps {
  visible: boolean;
  item: ClassRoutineItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface TypeOption {
  type: ClassNoticeType;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bgColor: string;
  borderColor: string;
}

const TYPE_OPTIONS: TypeOption[] = [
  {
    type: "CANCELLED",
    label: "Cancelled",
    icon: "slash",
    color: colors.semantic.red.deep,
    bgColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  {
    type: "ROOM_CHANGE",
    label: "Room Change",
    icon: "map-pin",
    color: colors.semantic.amber.deep,
    bgColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  {
    type: "ONLINE_CLASS",
    label: "Online Class",
    icon: "video",
    color: colors.semantic.sky.deep,
    bgColor: colors.semantic.sky.tint,
    borderColor: colors.semantic.sky.border,
  },
  {
    type: "TIME_CHANGE",
    label: "Rescheduled",
    icon: "clock",
    color: colors.semantic.violet.deep,
    bgColor: colors.semantic.violet.tint,
    borderColor: colors.semantic.violet.border,
  },
  {
    type: "URGENT_NOTICE",
    label: "Notice",
    icon: "alert-circle",
    color: colors.slate700,
    bgColor: colors.slate50,
    borderColor: colors.slate200,
  },
];

export function ClassNoticeModal({
  visible,
  item,
  onClose,
  onSuccess,
}: ClassNoticeModalProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const { isOffline } = useNetworkStatus();

  const createNoticeMutation = useCreateClassNotice();
  const deleteNoticeMutation = useDeleteClassNotice();

  const [selectedType, setSelectedType] = useState<ClassNoticeType>("CANCELLED");
  const [message, setMessage] = useState<string>("");
  const [newRoom, setNewRoom] = useState<string>("");
  const [meetUrl, setMeetUrl] = useState<string>("");
  const [reschedStartMin, setReschedStartMin] = useState<number>(9 * 60);
  const [reschedEndMin, setReschedEndMin] = useState<number>(10 * 60 + 20);
  const [activePicker, setActivePicker] = useState<"start" | "end" | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState<boolean>(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const actionLockRef = useRef<boolean>(false);
  const messageInputRef = useRef<TextInput>(null);
  const isSubmitting = createNoticeMutation.isPending;
  const isDeleting = deleteNoticeMutation.isPending;
  const isBusy = isSubmitting || isDeleting;

  const originalSession = useMemo(
    () =>
      resolveOriginalSessionMinutes(item?.startTime, item?.endTime, 80),
    [item?.startTime, item?.endTime],
  );

  const targetDateLabel = useMemo(() => {
    if (!visible || !item?.day) return "";
    return formatDhakaShortDate(
      resolveUpcomingDateForWeekday(item.day, new Date()),
    );
  }, [visible, item?.day]);

  const bottomSafePadding = Platform.select({
    ios: Math.max(insets.bottom, 24),
    android: insets.bottom > 0 ? insets.bottom + 18 : 28,
    default: 24,
  });

  useEffect(() => {
    if (!visible || !item) return;

    setShowConfirmClear(false);
    setActivePicker(null);
    setInlineError(null);
    actionLockRef.current = false;

    if (item.activeNotice) {
      setSelectedType(item.activeNotice.type);
      setMessage(item.activeNotice.message || "");
      setNewRoom(item.activeNotice.newRoom || "");
      setMeetUrl(item.activeNotice.meetUrl || "");

      const range = parseMinutesRangeFromNotice(
        item.activeNotice.newTime,
        originalSession.startMin,
        originalSession.endMin,
        originalSession.durationMin,
      );
      setReschedStartMin(range.startMin);
      setReschedEndMin(range.endMin);
    } else {
      setSelectedType("CANCELLED");
      setMessage("");
      setNewRoom("");
      setMeetUrl("");
      setReschedStartMin(originalSession.startMin);
      setReschedEndMin(originalSession.endMin);
    }
  }, [
    visible,
    item,
    originalSession.startMin,
    originalSession.endMin,
    originalSession.durationMin,
  ]);

  const handleRequestClose = useCallback(() => {
    if (isBusy || actionLockRef.current) return;
    if (activePicker) {
      setActivePicker(null);
      return;
    }
    if (showConfirmClear) {
      setShowConfirmClear(false);
      return;
    }
    onClose();
  }, [isBusy, activePicker, showConfirmClear, onClose]);

  const handlePickerSelect = useCallback(
    (target: "start" | "end", nextMinutes: number) => {
      setInlineError(null);
      if (target === "start") {
        const next = updateStartMinuteSameDay(
          nextMinutes,
          reschedEndMin,
          originalSession.durationMin,
        );
        setReschedStartMin(next.startMin);
        setReschedEndMin(next.endMin);
      } else {
        const next = updateEndMinuteSameDay(
          reschedStartMin,
          nextMinutes,
          originalSession.durationMin,
        );
        setReschedStartMin(next.startMin);
        setReschedEndMin(next.endMin);
      }
    },
    [reschedEndMin, reschedStartMin, originalSession.durationMin],
  );

  const applyPresetOffset = useCallback(
    (offsetMinutes: number) => {
      setInlineError(null);
      const next = shiftSameDayMinutes(
        reschedStartMin,
        reschedEndMin,
        offsetMinutes,
      );
      setReschedStartMin(next.startMin);
      setReschedEndMin(next.endMin);
    },
    [reschedStartMin, reschedEndMin],
  );

  const resetToOriginal = useCallback(() => {
    setInlineError(null);
    setReschedStartMin(originalSession.startMin);
    setReschedEndMin(originalSession.endMin);
  }, [originalSession.startMin, originalSession.endMin]);

  const handleSubmit = useCallback(async () => {
    if (!item || actionLockRef.current || isBusy) return;

    if (isOffline) {
      setInlineError(
        "You appear to be offline. Reconnect before publishing a class notice.",
      );
      return;
    }

    const built = buildClassNoticeSubmission({
      selectedType,
      day: item.day,
      startTime: item.startTime,
      message,
      newRoom,
      reschedStartMin,
      reschedEndMin,
      meetUrl,
    });

    if (!built.ok) {
      setInlineError(built.message);
      return;
    }

    actionLockRef.current = true;
    setInlineError(null);
    try {
      await createNoticeMutation.mutateAsync({
        hubId: item.hubId,
        data: built.payload,
      });

      Keyboard.dismiss();
      onClose();
      onSuccess?.();
      Toast.show({
        type: "success",
        text1: "Notice Published",
        text2: "Students will now see this update on their schedule.",
        visibilityTime: 4000,
      });
    } catch (err) {
      setInlineError(
        extractClassNoticeErrorMessage(err, "Failed to publish notice."),
      );
    } finally {
      actionLockRef.current = false;
    }
  }, [
    item,
    isBusy,
    isOffline,
    selectedType,
    message,
    newRoom,
    reschedStartMin,
    reschedEndMin,
    meetUrl,
    createNoticeMutation,
    onClose,
    onSuccess,
  ]);

  const handleConfirmClear = useCallback(async () => {
    if (!item?.activeNotice || actionLockRef.current || isBusy) return;

    if (isOffline) {
      setShowConfirmClear(false);
      setInlineError(
        "You appear to be offline. Reconnect before clearing this notice.",
      );
      return;
    }

    actionLockRef.current = true;
    setInlineError(null);
    try {
      await deleteNoticeMutation.mutateAsync({
        hubId: item.hubId,
        noticeId: item.activeNotice.id,
      });

      Keyboard.dismiss();
      setShowConfirmClear(false);
      onClose();
      onSuccess?.();
      Toast.show({
        type: "success",
        text1: "Notice Cleared",
        text2: "Class routine has returned to standard schedule.",
        visibilityTime: 4000,
      });
    } catch (err) {
      setShowConfirmClear(false);
      setInlineError(
        extractClassNoticeErrorMessage(err, "Failed to clear notice."),
      );
    } finally {
      actionLockRef.current = false;
    }
  }, [item, isBusy, isOffline, deleteNoticeMutation, onClose, onSuccess]);

  if (!item) return null;

  const formattedDisplayRange = buildDisplayTimeRange(
    reschedStartMin,
    reschedEndMin,
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={handleRequestClose}
    >
      <View style={styles.modalOverlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleRequestClose}
          disabled={isBusy}
          accessible={false}
        />

        <ModalKeyboardAvoidingView
          style={[
            styles.keyboardWrap,
            { paddingTop: Math.max(insets.top + 8, 24) },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.sheetContainer,
              isTablet && styles.sheetContainerTablet,
              {
                maxHeight: "100%",
                flexShrink: 1,
                paddingBottom: bottomSafePadding,
              },
            ]}
          >
            <View style={styles.dragHandleWrap}>
              <View style={styles.dragHandle} />
            </View>

            <View style={styles.sheetHeader}>
              <View style={styles.headerTitles}>
                <Text style={styles.sheetTitle} accessibilityRole="header">
                  Class Notice & Status
                </Text>
                <Text style={styles.sheetSubtitle} numberOfLines={2}>
                  {item.courseCode} · {item.day}
                  {targetDateLabel ? `, ${targetDateLabel}` : ""} (
                  {formatTimeDisplay(item.startTime)} –{" "}
                  {formatTimeDisplay(item.endTime)})
                </Text>
              </View>

              <Pressable
                onPress={handleRequestClose}
                disabled={isBusy}
                hitSlop={8}
                style={styles.closeBtn}
                android_ripple={{ color: colors.slate200, borderless: true }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close notice modal"
                accessibilityState={{ disabled: isBusy }}
              >
                <Feather name="x" size={18} color={BENTO_COLORS.deepNavy} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
              keyboardShouldPersistTaps="handled"
            >
              {isOffline && (
                <View
                  style={styles.offlineBanner}
                  accessible={true}
                  accessibilityRole="alert"
                >
                  <Feather
                    name="wifi-off"
                    size={14}
                    color={colors.semantic.amber.darkText}
                    style={styles.bannerIcon}
                  />
                  <Text style={styles.offlineBannerText}>
                    You are offline. Reconnect to publish or clear notices.
                  </Text>
                </View>
              )}

              {inlineError && (
                <View
                  style={styles.errorBanner}
                  accessible={true}
                  accessibilityRole="alert"
                >
                  <Feather
                    name="alert-circle"
                    size={14}
                    color={colors.semantic.red.deep}
                    style={styles.bannerIcon}
                  />
                  <Text style={styles.errorBannerText}>{inlineError}</Text>
                </View>
              )}

              {item.activeNotice && (
                <View style={styles.activeNoticeBanner}>
                  <Feather
                    name="info"
                    size={14}
                    color={colors.semantic.sky.accent}
                    style={styles.bannerIcon}
                  />
                  <View style={styles.flexOne}>
                    <Text style={styles.activeNoticeTitle}>
                      Active Update: {item.activeNotice.type.replace(/_/g, " ")}
                    </Text>
                    <Text style={styles.activeNoticeText} numberOfLines={2}>
                      "{item.activeNotice.message}"
                    </Text>
                  </View>
                </View>
              )}

              <Text style={styles.sectionLabel}>UPDATE TYPE</Text>
              <View style={styles.typeGrid}>
                {TYPE_OPTIONS.map((opt) => {
                  const isSelected = selectedType === opt.type;
                  return (
                    <Pressable
                      key={opt.type}
                      onPress={() => {
                        setSelectedType(opt.type);
                        setInlineError(null);
                      }}
                      hitSlop={4}
                      android_ripple={{ color: colors.slate100 }}
                      style={[
                        styles.typeCard,
                        {
                          borderColor: isSelected
                            ? opt.color
                            : colors.slate200,
                        },
                        isSelected && { backgroundColor: opt.bgColor },
                      ]}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={opt.label}
                    >
                      <Feather
                        name={opt.icon}
                        size={15}
                        color={isSelected ? opt.color : colors.slate500}
                        style={styles.typeIcon}
                      />
                      <Text
                        style={[
                          styles.typeCardText,
                          isSelected && { color: opt.color, fontWeight: "800" },
                        ]}
                        maxFontSizeMultiplier={1.25}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedType === "ROOM_CHANGE" && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>NEW ROOM NUMBER</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g., 1501, UB 204 or Lab 3"
                    placeholderTextColor={colors.slate500}
                    value={newRoom}
                    maxLength={CLASS_NOTICE_LIMITS.newRoomMax}
                    onChangeText={(val) => {
                      setNewRoom(val);
                      setInlineError(null);
                    }}
                    blurOnSubmit={false}
                    onSubmitEditing={() => messageInputRef.current?.focus()}
                    returnKeyType="next"
                  />
                </View>
              )}

              {selectedType === "TIME_CHANGE" && (
                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={styles.fieldLabel}>RESCHEDULED CLASS TIME</Text>
                    <Text style={styles.fieldHint}>Tap card to pick time</Text>
                  </View>

                  <View style={styles.timePickerRow}>
                    <Pressable
                      style={[
                        styles.timePickerCard,
                        activePicker === "start" && styles.timePickerCardActive,
                      ]}
                      onPress={() => setActivePicker("start")}
                      android_ripple={{ color: colors.semantic.violet.soft }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Select rescheduled start time"
                    >
                      <Text style={styles.timePickerCardLabel}>START TIME</Text>
                      <View style={styles.timePickerValueWrap}>
                        <Feather
                          name="clock"
                          size={14}
                          color={colors.semantic.violet.accent}
                          style={styles.typeIcon}
                        />
                        <Text style={styles.timePickerValueText}>
                          {formatMinutes12h(reschedStartMin)}
                        </Text>
                      </View>
                    </Pressable>

                    <View style={styles.timeArrowBox}>
                      <Feather
                        name="arrow-right"
                        size={15}
                        color={colors.slate400}
                      />
                    </View>

                    <Pressable
                      style={[
                        styles.timePickerCard,
                        activePicker === "end" && styles.timePickerCardActive,
                      ]}
                      onPress={() => setActivePicker("end")}
                      android_ripple={{ color: colors.semantic.violet.soft }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Select rescheduled end time"
                    >
                      <Text style={styles.timePickerCardLabel}>END TIME</Text>
                      <View style={styles.timePickerValueWrap}>
                        <Feather
                          name="clock"
                          size={14}
                          color={colors.semantic.violet.accent}
                          style={styles.typeIcon}
                        />
                        <Text style={styles.timePickerValueText}>
                          {formatMinutes12h(reschedEndMin)}
                        </Text>
                      </View>
                    </Pressable>
                  </View>

                  <View style={styles.timeSummaryBanner}>
                    <Feather
                      name="calendar"
                      size={13}
                      color={colors.semantic.violet.deep}
                      style={styles.typeIcon}
                    />
                    <Text style={styles.timeSummaryText}>
                      New Routine:{" "}
                      <Text style={styles.timeSummaryBold}>
                        {formattedDisplayRange}
                      </Text>
                    </Text>
                  </View>

                  <View style={styles.timePresetsRow}>
                    <Text style={styles.timePresetsLabel}>Quick shift:</Text>
                    {[
                      { label: "+30 min", offset: 30 },
                      { label: "+1 hr", offset: 60 },
                      { label: "+2 hrs", offset: 120 },
                    ].map((preset) => (
                      <Pressable
                        key={preset.label}
                        onPress={() => applyPresetOffset(preset.offset)}
                        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                        style={styles.timePresetPill}
                        android_ripple={{ color: colors.slate200 }}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Shift class time by ${preset.label}`}
                      >
                        <Text
                          style={styles.timePresetPillText}
                          maxFontSizeMultiplier={1.25}
                        >
                          {preset.label}
                        </Text>
                      </Pressable>
                    ))}

                    <Pressable
                      onPress={resetToOriginal}
                      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                      style={[styles.timePresetPill, styles.timePresetResetPill]}
                      android_ripple={{ color: colors.slate200 }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Reset to original class time"
                    >
                      <Feather
                        name="rotate-ccw"
                        size={10}
                        color={colors.slate500}
                        style={styles.resetIcon}
                      />
                      <Text
                        style={styles.timePresetResetText}
                        maxFontSizeMultiplier={1.25}
                      >
                        Reset
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}

              {selectedType === "ONLINE_CLASS" && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>GOOGLE MEET / CLASS LINK</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="https://meet.google.com/xyz-abcd-efg"
                    placeholderTextColor={colors.slate500}
                    value={meetUrl}
                    maxLength={CLASS_NOTICE_LIMITS.meetUrlMax}
                    onChangeText={(val) => {
                      setMeetUrl(val);
                      setInlineError(null);
                    }}
                    blurOnSubmit={false}
                    onSubmitEditing={() => messageInputRef.current?.focus()}
                    autoCapitalize="none"
                    keyboardType="url"
                    returnKeyType="next"
                  />
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  REASON / MESSAGE FOR STUDENTS{" "}
                  <Text style={styles.optionalLabel}>(OPTIONAL)</Text>
                </Text>
                <TextInput
                  ref={messageInputRef}
                  style={styles.textArea}
                  placeholder={
                    selectedType === "CANCELLED"
                      ? "(Optional) e.g., Teacher is unwell / class suspended."
                      : selectedType === "ROOM_CHANGE"
                        ? "(Optional) e.g., Projector issue in previous room."
                        : selectedType === "ONLINE_CLASS"
                          ? "(Optional) e.g., Due to rain, class will be held online."
                          : "(Optional) Write any additional details..."
                  }
                  placeholderTextColor={colors.slate500}
                  value={message}
                  maxLength={CLASS_NOTICE_LIMITS.messageMax}
                  onChangeText={(val) => {
                    setMessage(val);
                    setInlineError(null);
                  }}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              {item.activeNotice && (
                <Pressable
                  onPress={() => setShowConfirmClear(true)}
                  style={styles.clearBtn}
                  disabled={isBusy}
                  android_ripple={{ color: colors.semantic.red.softBorder }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear active notice"
                  accessibilityState={{ disabled: isBusy }}
                >
                  {isDeleting ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.semantic.red.deep}
                    />
                  ) : (
                    <>
                      <Feather
                        name="trash-2"
                        size={15}
                        color={colors.semantic.red.deep}
                        style={styles.typeIcon}
                      />
                      <Text
                        style={styles.clearBtnText}
                        maxFontSizeMultiplier={1.25}
                      >
                        Clear Notice
                      </Text>
                    </>
                  )}
                </Pressable>
              )}

              <Pressable
                onPress={() => {
                  void handleSubmit();
                }}
                style={[
                  styles.submitBtn,
                  !item.activeNotice && styles.flexOne,
                  isOffline && styles.submitBtnDisabled,
                ]}
                disabled={isBusy}
                android_ripple={{ color: colors.whiteAlpha20 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={
                  item.activeNotice ? "Update Notice" : "Publish Notice"
                }
                accessibilityState={{ disabled: isBusy, busy: isSubmitting }}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Feather
                      name="check"
                      size={16}
                      color={colors.white}
                      style={styles.typeIcon}
                    />
                    <Text
                      style={styles.submitBtnText}
                      maxFontSizeMultiplier={1.25}
                    >
                      {item.activeNotice ? "Update Notice" : "Publish Notice"}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </ModalKeyboardAvoidingView>

        <ClassNoticeTimePicker
          activePicker={activePicker}
          startMinutes={reschedStartMin}
          endMinutes={reschedEndMin}
          onSelectMinutes={handlePickerSelect}
          onClose={() => setActivePicker(null)}
        />

        <ClassNoticeClearConfirm
          visible={showConfirmClear}
          activeNotice={item.activeNotice}
          isDeleting={isDeleting}
          onCancel={() => setShowConfirmClear(false)}
          onConfirm={() => {
            void handleConfirmClear();
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
  },
  keyboardWrap: {
    flex: 1,
    width: "100%",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 6,
    paddingHorizontal: 20,
    width: "100%",
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  sheetContainerTablet: {
    maxWidth: 560,
    alignSelf: "center",
  },
  dragHandleWrap: {
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 8,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate250,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerTitles: {
    flex: 1,
  },
  sheetTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    includeFontPadding: false,
  },
  sheetSubtitle: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: colors.slate500,
    marginTop: 3,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
    overflow: "hidden",
  },
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollBody: {
    paddingVertical: 14,
  },
  bannerIcon: {
    marginRight: 8,
    marginTop: 1,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  offlineBannerText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: colors.semantic.amber.darkText,
    flex: 1,
    includeFontPadding: false,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errorBannerText: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
    color: colors.semantic.red.deep,
    flex: 1,
    includeFontPadding: false,
  },
  activeNoticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  activeNoticeTitle: {
    fontFamily,
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    includeFontPadding: false,
  },
  activeNoticeText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 15,
    color: colors.slate700,
    marginTop: 1,
    includeFontPadding: false,
  },
  sectionLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.slate500,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  typeCard: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  typeIcon: {
    marginRight: 6,
  },
  typeCardText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate600,
    includeFontPadding: false,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.slate500,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  optionalLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.slate500,
  },
  textInput: {
    fontFamily,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
    fontSize: 13.5,
    color: BENTO_COLORS.deepNavy,
  },
  textArea: {
    fontFamily,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: BENTO_COLORS.deepNavy,
    minHeight: 74,
  },
  sheetFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  clearBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.semantic.red.deep,
    includeFontPadding: false,
  },
  submitBtn: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BENTO_COLORS.deepNavy,
    borderRadius: 12,
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  submitBtnDisabled: {
    opacity: 0.72,
  },
  submitBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  fieldHint: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: colors.semantic.violet.accent,
  },
  timePickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  timePickerCard: {
    flex: 1,
    minHeight: 56,
    backgroundColor: colors.slate50,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  timePickerCardActive: {
    borderColor: colors.semantic.violet.accent,
    backgroundColor: colors.semantic.violet.tint,
  },
  timePickerCardLabel: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.slate500,
    letterSpacing: 0.5,
    marginBottom: 4,
    includeFontPadding: false,
  },
  timePickerValueWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  timePickerValueText: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.slate800,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeArrowBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  timeSummaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  timeSummaryText: {
    fontFamily,
    fontSize: 12,
    color: colors.semantic.violet.darkText,
    fontVariant: ["tabular-nums"],
  },
  timeSummaryBold: {
    fontWeight: "800",
    color: colors.semantic.violet.deep,
  },
  timePresetsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  timePresetsLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate500,
    marginRight: 2,
  },
  timePresetPill: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  timePresetPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  timePresetResetPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.slate300,
  },
  resetIcon: {
    marginRight: 3,
  },
  timePresetResetText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate500,
    includeFontPadding: false,
  },
});
