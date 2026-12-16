import React, { useState, useEffect, useCallback } from "react";
import {
  Modal,
  View,
  Text,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";
import {
  BENTO_THEME,
  DayPickerModal,
  DepartmentPickerModal,
} from "@/screens/hubs/components/create-hub";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";

import { useEditHub } from "./use-edit-hub";
import { editHubStyles as s } from "./styles";
import {
  CourseDetailsSection,
  CohortTermSection,
  ScheduleSection,
  OnlineClassroomSection,
  ExamsSection,
  FooterActions,
} from "./components";
import type { EditHubModalProps, ExamState } from "./types";

export function EditHubModal({
  isVisible,
  onClose,
  onSubmit,
  isPending,
  hubDetails,
  submitError,
}: EditHubModalProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "android" ? Math.max(insets.top, 24) : 0;

  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const [isScheduleExpanded, setIsScheduleExpanded] = useState(false);
  const [isExamsExpanded, setIsExamsExpanded] = useState(false);
  const [isDepartmentPickerOpen, setIsDepartmentPickerOpen] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsScheduleExpanded(false);
      setIsExamsExpanded(false);
      setIsDepartmentPickerOpen(false);
    }
  }, [isVisible]);

  const handleExpandSection = useCallback((section: "schedule" | "exams") => {
    if (section === "schedule") {
      setIsScheduleExpanded(true);
    } else {
      setIsExamsExpanded(true);
    }
  }, []);

  const {
    form,
    updateField,
    schedules,
    addSchedule,
    removeSchedule,
    updateScheduleField,
    midterm,
    setMidterm,
    final,
    setFinal,
    activePicker,
    setActivePicker,
    activeDayPickerId,
    setActiveDayPickerId,
    selectedDayForPicker,
    handleSelectDay,
    handlePickerChange,
    handlePickerDismiss,
    pickerDateValue,
    handleSubmit,
    handleResetChanges,
    isFormValid,
  } = useEditHub({
    isVisible,
    isPending,
    hubDetails,
    onSubmit,
    onExpandSection: handleExpandSection,
  });

  const handleMidtermChange = (patch: Partial<ExamState>) =>
    setMidterm((prev) => ({ ...prev, ...patch }));

  const handleFinalChange = (patch: Partial<ExamState>) =>
    setFinal((prev) => ({ ...prev, ...patch }));

  return (
    <>
      {isVisible && <ExpoStatusBar style="dark" />}
      <Modal
        visible={nativeVisible}
        animationType="slide"
        presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
        onRequestClose={isPending ? undefined : onClose}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
      >
        <View
          style={[s.container, { paddingTop: topPadding }]}
          accessibilityViewIsModal={true}
        >
          <ModalKeyboardAvoidingView
            style={{ flex: 1 }}
            statusBarTranslucent={true}
          >
            <View style={s.header}>
              <View style={s.headerLeft}>
                <Text accessibilityRole="header" style={s.headerTitle}>
                  Edit Course Hub
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                disabled={isPending}
                style={({ pressed }) => [
                  s.closeBtn,
                  pressed && !isPending && s.pressedOpacity,
                ]}
                android_ripple={{
                  color: colors.navyAlpha08,
                  borderless: false,
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Close edit hub modal"
                accessibilityState={{ disabled: isPending }}
              >
                <Feather
                  name="x"
                  size={18}
                  color={BENTO_THEME.navy}
                  importantForAccessibility="no"
                />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={[
                s.scrollContent,
                s.scrollContentInner,
                { paddingBottom: Math.max(insets.bottom + 24, 32) },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={s.subtitle}>
                Update course metadata, schedule, cohort parameters &amp; exams
              </Text>

              <CourseDetailsSection form={form} onFieldChange={updateField} />

              <CohortTermSection
                form={form}
                onFieldChange={updateField}
                onOpenDepartmentPicker={() => setIsDepartmentPickerOpen(true)}
              />

              <ScheduleSection
                schedules={schedules}
                isExpanded={isScheduleExpanded}
                onToggleExpanded={() => setIsScheduleExpanded((prev) => !prev)}
                onAddSchedule={addSchedule}
                onRemoveSchedule={removeSchedule}
                onUpdateField={updateScheduleField}
                onOpenDayPicker={setActiveDayPickerId}
                onOpenTimePicker={setActivePicker}
              />

              <OnlineClassroomSection
                meetUrl={form.meetUrl}
                onMeetUrlChange={(v) => updateField("meetUrl", v)}
              />

              <ExamsSection
                midterm={midterm}
                final={final}
                isExpanded={isExamsExpanded}
                onToggleExpanded={() => setIsExamsExpanded((prev) => !prev)}
                onMidtermChange={handleMidtermChange}
                onFinalChange={handleFinalChange}
                onOpenPicker={setActivePicker}
              />

              {submitError ? (
                <View
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={s.submitErrorBanner}
                >
                  <Feather
                    name="alert-circle"
                    size={16}
                    color={colors.semantic.red.darkText}
                    importantForAccessibility="no"
                  />
                  <Text style={s.submitErrorText}>{submitError}</Text>
                </View>
              ) : null}

              <FooterActions
                isFormValid={isFormValid}
                isPending={isPending}
                onSave={handleSubmit}
                onReset={handleResetChanges}
                onCancel={onClose}
              />
            </ScrollView>
          </ModalKeyboardAvoidingView>
        </View>

        {Platform.OS === "android" && activePicker && (
          <DateTimePicker
            value={pickerDateValue}
            mode={
              activePicker.target === "schedule" ? "time" : activePicker.mode
            }
            is24Hour={false}
            display="default"
            onValueChange={handlePickerChange}
            onDismiss={handlePickerDismiss}
            onNeutralButtonPress={handlePickerDismiss}
          />
        )}

        {Platform.OS === "ios" && activePicker && (
          <View
            style={[
              s.iosPickerWrap,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <View style={s.iosPickerBar}>
              <Pressable
                onPress={handlePickerDismiss}
                style={({ pressed }) => [
                  s.iosPickerDoneBtn,
                  pressed && s.pressedOpacity,
                ]}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Done selecting date or time"
              >
                <Text style={s.iosPickerDoneText}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={pickerDateValue}
              mode={
                activePicker.target === "schedule" ? "time" : activePicker.mode
              }
              is24Hour={false}
              display="spinner"
              onValueChange={handlePickerChange}
            />
          </View>
        )}

        <DayPickerModal
          visible={!!activeDayPickerId}
          selectedDay={selectedDayForPicker}
          bottomInset={insets.bottom}
          renderInline={true}
          onSelectDay={handleSelectDay}
          onClose={() => setActiveDayPickerId(null)}
        />

        <DepartmentPickerModal
          visible={isDepartmentPickerOpen}
          selectedDepartment={form.department}
          renderInline={true}
          onSelectDepartment={(dept) => updateField("department", dept)}
          onClose={() => setIsDepartmentPickerOpen(false)}
        />

        {isVisible && (
          <Toast
            config={toastConfig}
            topOffset={Math.max(insets.top + 8, 44)}
          />
        )}
      </Modal>
    </>
  );
}
