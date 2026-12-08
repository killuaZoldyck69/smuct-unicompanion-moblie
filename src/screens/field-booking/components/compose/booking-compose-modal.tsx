import React, { memo } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { FIELD_THEME } from "../../constants";
import { useFieldBookingForm } from "../../hooks/use-field-booking-form";
import { PurposeSection } from "./purpose-section";
import { DateSection } from "./date-section";
import { TimeSection } from "./time-section";
import { GuidelinesCard } from "./guidelines-card";

interface BookingComposeModalProps {
  visible: boolean;
  initialDate?: string | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const BookingComposeModal = memo(function BookingComposeModal({
  visible,
  initialDate,
  onClose,
  onSuccess,
}: BookingComposeModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "dark-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  const isKeyboardOpen = useSoftKeyboardOpen(visible);

  const {
    purpose,
    setPurpose,
    selectedDate,
    selectedDateStr,
    setSelectedDate,
    startTime,
    endTime,
    nativePickerMode,
    openNativePicker,
    handleDismissNativePicker,
    shortcutDateKeys,
    durationInfo,
    dateBounds,
    minDate,
    maxDate,
    isOffline,
    isSubmitting,
    applyDateOffset,
    applyUpcomingWeekend,
    applyTimeSlotPreset,
    handleNativePickerChange,
    handleSubmit,
    setStartTime,
    setEndTime,
  } = useFieldBookingForm({
    visible,
    initialDate,
    onSuccess: onSuccess ?? onClose,
  });

  const topPadding =
    Platform.OS === "android" ? Math.max(insets.top, 24) : insets.top;
  const bottomPadding = isKeyboardOpen ? 10 : Math.max(insets.bottom, 16);

  const pickerDateValue =
    nativePickerMode === "date"
      ? selectedDate
      : new Date(
          2026,
          0,
          1,
          nativePickerMode === "start"
            ? parseInt(startTime.split(":")[0], 10)
            : parseInt(endTime.split(":")[0], 10),
          nativePickerMode === "start"
            ? parseInt(startTime.split(":")[1] || "0", 10)
            : parseInt(endTime.split(":")[1] || "0", 10),
        );

  const iosPickerTitle =
    nativePickerMode === "date"
      ? "Select Event Date"
      : nativePickerMode === "start"
        ? "Select Start Time"
        : "Select End Time";

  return (
    <Modal
      visible={syncedVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <View
        style={[styles.modalContainer, { paddingTop: topPadding }]}
        accessibilityViewIsModal={true}
      >
        <ModalKeyboardAvoidingView
          style={styles.flexOne}
          statusBarTranslucent={true}
        >
          <View style={styles.sheetInner}>
            <View style={styles.modalHeader}>
              <View style={styles.titleWrapLeft}>
                <Text style={styles.modalTitle} accessibilityRole="header">
                  Request Sports Ground
                </Text>
                <Text style={styles.modalSub}>SMUCT Main Campus Field</Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                disabled={isSubmitting}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={[
                  styles.modalCloseBtn,
                  isSubmitting && styles.btnDisabled,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isSubmitting }}
                accessibilityLabel="Close request form"
                activeOpacity={0.7}
              >
                <Feather name="x" size={20} color={FIELD_THEME.navy} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScrollView}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {isOffline && (
                <View style={styles.offlineBanner} accessibilityRole="alert">
                  <Feather
                    name="wifi-off"
                    size={14}
                    color={FIELD_THEME.offlineAccent}
                  />
                  <Text style={styles.offlineBannerText}>
                    You are offline. Reconnect to submit your reservation.
                  </Text>
                </View>
              )}

              <PurposeSection purpose={purpose} onChangePurpose={setPurpose} />

              <DateSection
                selectedDateStr={selectedDateStr}
                minDateStr={dateBounds.todayDateKey}
                maxDateStr={dateBounds.maxBookableDateKey}
                shortcutDateKeys={shortcutDateKeys}
                onDateChange={setSelectedDate}
                onOpenNativePicker={() => openNativePicker("date")}
                applyDateOffset={applyDateOffset}
                applyUpcomingWeekend={applyUpcomingWeekend}
              />

              <TimeSection
                startTime={startTime}
                endTime={endTime}
                durationInfo={durationInfo}
                onSelectPreset={applyTimeSlotPreset}
                onChangeStartTime={setStartTime}
                onChangeEndTime={setEndTime}
                onOpenNativePicker={openNativePicker}
              />

              <GuidelinesCard />
            </ScrollView>
          </View>

          <View style={[styles.bottomBar, { paddingBottom: bottomPadding }]}>
            <View style={styles.bottomBarInner}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isSubmitting || isOffline}
                style={[
                  styles.modalSubmitBtn,
                  (isSubmitting || isOffline) && styles.btnDisabled,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isSubmitting || isOffline,
                  busy: isSubmitting,
                }}
                accessibilityLabel="Submit booking request"
                activeOpacity={0.85}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={FIELD_THEME.white} />
                ) : (
                  <>
                    <Feather
                      name="check-circle"
                      size={16}
                      color={FIELD_THEME.white}
                      style={styles.submitBtnIcon}
                    />
                    <Text style={styles.modalSubmitBtnText}>
                      Submit Booking Request
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {nativePickerMode && Platform.OS === "ios" && (
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <Text style={styles.iosPickerTitle}>{iosPickerTitle}</Text>
                <TouchableOpacity
                  onPress={handleDismissNativePicker}
                  style={styles.iosPickerDoneBtn}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Done selecting date or time"
                >
                  <Text style={styles.iosPickerDoneText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={pickerDateValue}
                mode={nativePickerMode === "date" ? "date" : "time"}
                display="spinner"
                minimumDate={nativePickerMode === "date" ? minDate : undefined}
                maximumDate={nativePickerMode === "date" ? maxDate : undefined}
                onValueChange={handleNativePickerChange}
              />
            </View>
          )}

          {nativePickerMode && Platform.OS === "android" && (
            <DateTimePicker
              value={pickerDateValue}
              mode={nativePickerMode === "date" ? "date" : "time"}
              display="default"
              is24Hour={nativePickerMode === "date" ? undefined : false}
              minimumDate={nativePickerMode === "date" ? minDate : undefined}
              maximumDate={nativePickerMode === "date" ? maxDate : undefined}
              onValueChange={handleNativePickerChange}
              onDismiss={handleDismissNativePicker}
            />
          )}
        </ModalKeyboardAvoidingView>
      </View>
      {visible ? (
        <Toast
          config={toastConfig}
          topOffset={Math.max(insets.top + 8, 44)}
        />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: FIELD_THEME.canvas,
  },
  sheetInner: {
    flex: 1,
    width: "100%",
    maxWidth: FIELD_THEME.contentMaxWidth,
    alignSelf: "center",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: FIELD_THEME.canvas,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.dividerSubtle,
  },
  titleWrapLeft: {
    flex: 1,
    paddingRight: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
  },
  modalSub: {
    fontSize: 12,
    color: FIELD_THEME.slate,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: FIELD_THEME.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  modalScrollView: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 20,
    paddingBottom: 24,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FIELD_THEME.offlineBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.offlineBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 16,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: FIELD_THEME.offlineText,
  },
  bottomBar: {
    backgroundColor: FIELD_THEME.card,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  bottomBarInner: {
    width: "100%",
    maxWidth: FIELD_THEME.contentMaxWidth,
    alignSelf: "center",
  },
  modalSubmitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: FIELD_THEME.navy,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  submitBtnIcon: {
    marginRight: 6,
  },
  modalSubmitBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: FIELD_THEME.white,
    letterSpacing: -0.2,
  },
  iosPickerContainer: {
    backgroundColor: FIELD_THEME.card,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.border,
    paddingBottom: 16,
  },
  iosPickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.dividerSubtle,
  },
  iosPickerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  iosPickerDoneBtn: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  iosPickerDoneText: {
    fontSize: 15,
    fontWeight: "700",
    color: FIELD_THEME.indigo,
  },
});
