import React, { useCallback, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import {
  CreateHubModalProps,
  useCreateHub,
  styles,
  CreateHubHeader,
  CourseDetailsSection,
  CohortSection,
  ScheduleSection,
  InstructorSection,
  CreateHubFooter,
  DayPickerModal,
  DepartmentPickerModal,
} from "./create-hub";

export default function CreateHubModal({
  isVisible,
  onClose,
  onSubmit,
  isPending,
  submitError,
  currentUser,
}: CreateHubModalProps) {
  const insets = useSafeAreaInsets();
  const [isDepartmentPickerOpen, setIsDepartmentPickerOpen] = useState(false);
  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const {
    form,
    updateFormField,
    schedules,
    addSchedule,
    removeSchedule,
    updateScheduleField,
    activePicker,
    setActivePicker,
    activeDayPickerId,
    setActiveDayPickerId,
    handleTimeChange,
    handleResetForm,
    handleCreate,
    localError,
    isTeacher,
    isCR,
    pickerDateValue,
  } = useCreateHub({
    isVisible,
    isPending,
    submitError,
    currentUser,
    onSubmit,
  });

  const displayError = localError || submitError || null;

  const selectedDayForPicker = useMemo(() => {
    return schedules.find((s) => s.id === activeDayPickerId)?.day;
  }, [schedules, activeDayPickerId]);

  const handleSelectDay = useCallback(
    (day: string) => {
      if (activeDayPickerId) {
        updateScheduleField(activeDayPickerId, "day", day);
      }
      setActiveDayPickerId(null);
    },
    [activeDayPickerId, updateScheduleField, setActiveDayPickerId],
  );

  const handleCloseDayPicker = useCallback(() => {
    setActiveDayPickerId(null);
  }, [setActiveDayPickerId]);

  const handleOpenDayPicker = useCallback(
    (id: string) => {
      setActiveDayPickerId(id);
    },
    [setActiveDayPickerId],
  );

  const handleOpenTimePicker = useCallback(
    (id: string, type: "start" | "end") => {
      setActivePicker({ id, type });
    },
    [setActivePicker],
  );

  const handleUpdateRoom = useCallback(
    (id: string, room: string) => {
      updateScheduleField(id, "room", room);
    },
    [updateScheduleField],
  );

  return (
    <>
      {isVisible && <ExpoStatusBar style="dark" />}
      <Modal
        visible={nativeVisible}
        animationType="slide"
        presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
        onRequestClose={isPending ? undefined : onClose}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <SafeAreaView
          style={styles.modalContainer}
          edges={["top"]}
          accessibilityViewIsModal={true}
        >
          <ModalKeyboardAvoidingView style={{ flex: 1 }} statusBarTranslucent>
            <CreateHubHeader onClose={isPending ? () => {} : onClose} />

            <ScrollView
              contentContainerStyle={[
                styles.modalScrollContent,
                { paddingBottom: Math.max(insets.bottom + 24, 32) },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Subtitle */}
              <Text style={styles.pageSubtitle}>
                Configure course metadata, schedule, and cohort parameters
              </Text>

              {displayError ? (
                <View style={localStyles.errorBanner}>
                  <Feather
                    name="alert-circle"
                    size={16}
                    color={colors.semantic.red.accent}
                  />
                  <Text style={localStyles.errorBannerText}>
                    {displayError}
                  </Text>
                </View>
              ) : null}

              {/* 2. Bento 1: Course Details (Soft Blue) */}
              <CourseDetailsSection
                courseName={form.courseName}
                courseCode={form.courseCode}
                credit={form.credit}
                onChangeName={(val) => updateFormField("courseName", val)}
                onChangeCode={(val) => updateFormField("courseCode", val)}
                onChangeCredit={(val) => updateFormField("credit", val)}
              />

              {/* 3. Bento 2: Cohort Details (Soft Mint) */}
              <CohortSection
                isCR={isCR}
                department={form.department}
                batch={form.batch}
                section={form.section}
                semesterNumber={form.semesterNumber}
                termOffer={form.termOffer}
                userDepartment={currentUser?.studentProfile?.department}
                userBatch={currentUser?.studentProfile?.batch}
                userSection={currentUser?.studentProfile?.section}
                userSemester={currentUser?.studentProfile?.currentSemester}
                userTerm={currentUser?.studentProfile?.currentTerm}
                onChangeDepartment={(val) => updateFormField("department", val)}
                onChangeBatch={(val) => updateFormField("batch", val)}
                onChangeSection={(val) => updateFormField("section", val)}
                onChangeSemester={(val) =>
                  updateFormField("semesterNumber", val)
                }
                onChangeTerm={(val) => updateFormField("termOffer", val)}
                onOpenDepartmentPicker={() => setIsDepartmentPickerOpen(true)}
              />

              {/* 4. Bento 3: Weekly Class Schedule (Soft Amber) */}
              <ScheduleSection
                schedules={schedules}
                onOpenDayPicker={handleOpenDayPicker}
                onOpenTimePicker={handleOpenTimePicker}
                onUpdateRoom={handleUpdateRoom}
                onRemoveSchedule={removeSchedule}
                onAddSchedule={addSchedule}
              />

              {/* 5. Bento 4: Instructor Assignment (Soft Purple) */}
              <InstructorSection
                isVisible={isVisible}
                isCR={isCR}
                isTeacher={isTeacher}
                selectedTeacherId={form.teacherId}
                currentUser={currentUser}
                onSelectTeacher={(id) => updateFormField("teacherId", id)}
              />

              {/* 6. Bottom Actions */}
              <CreateHubFooter
                isPending={isPending}
                onCreate={handleCreate}
                onReset={handleResetForm}
              />
            </ScrollView>
          </ModalKeyboardAvoidingView>
        </SafeAreaView>

        {/* Time Picker Dialog */}
        {Platform.OS === "android" && activePicker && (
          <DateTimePicker
            value={pickerDateValue}
            mode="time"
            is24Hour={false}
            display="default"
            onValueChange={handleTimeChange}
            onDismiss={() => setActivePicker(null)}
            onNeutralButtonPress={() => setActivePicker(null)}
          />
        )}

        {Platform.OS === "ios" && activePicker && (
          <View
            style={[
              localStyles.iosPickerWrap,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <View style={localStyles.iosPickerBar}>
              <Pressable
                onPress={() => setActivePicker(null)}
                style={localStyles.iosPickerDoneBtn}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Done selecting time"
              >
                <Text style={localStyles.iosPickerDoneText}>Done</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={pickerDateValue}
              mode="time"
              is24Hour={false}
              display="spinner"
              onValueChange={handleTimeChange}
            />
          </View>
        )}

        <DayPickerModal
          visible={!!activeDayPickerId}
          selectedDay={selectedDayForPicker}
          bottomInset={insets.bottom}
          renderInline={true}
          onSelectDay={handleSelectDay}
          onClose={handleCloseDayPicker}
        />

        <DepartmentPickerModal
          visible={isDepartmentPickerOpen}
          selectedDepartment={form.department}
          renderInline={true}
          onSelectDepartment={(val) => updateFormField("department", val)}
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

const localStyles = StyleSheet.create({
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 14,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.semantic.red.darkText,
  },
  iosPickerWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.navyAlpha08,
  },
  iosPickerBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  iosPickerDoneBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  iosPickerDoneText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
  },
});
