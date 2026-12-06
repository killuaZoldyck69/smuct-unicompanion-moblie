import React, { useCallback } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import {
  EVENT_DESCRIPTION_PLAIN_MAX_LENGTH,
  EVENT_LOCATION_MAX_LENGTH,
  EVENT_ORGANIZER_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
} from "@/features/events/event-logic";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { CampusEventItem } from "@/services/event-service";
import { BENTO_COLORS, EVENT_CATEGORIES } from "../constants";
import { EventWysiwygEditor } from "./event-wysiwyg-editor";
import {
  EventFieldError,
  EventScheduleFields,
  EventSectionHeader,
} from "./authoring/EventScheduleFields";
import { createEventStyles as styles } from "./authoring/create-event-styles";
import { useEventComposer } from "./authoring/use-event-composer";

export interface CreateEventModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (mode: "create" | "edit", title: string) => void;
  onPendingChange?: (pending: boolean) => void;
  eventToEdit?: CampusEventItem | null;
}

export const CreateEventModal = React.memo(function CreateEventModal({
  visible,
  onClose,
  onSuccess,
  onPendingChange,
  eventToEdit,
}: CreateEventModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "dark-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);

  const composer = useEventComposer({
    visible,
    modalVisible,
    eventToEdit,
    onClose,
    onSuccess,
    onPendingChange,
  });

  const { setShowDatePicker, setShowTimePicker } = composer;
  const openDatePicker = useCallback(
    () => setShowDatePicker(true),
    [setShowDatePicker],
  );
  const openTimePicker = useCallback(
    () => setShowTimePicker(true),
    [setShowTimePicker],
  );
  const dismissDatePicker = useCallback(
    () => setShowDatePicker(false),
    [setShowDatePicker],
  );
  const dismissTimePicker = useCallback(
    () => setShowTimePicker(false),
    [setShowTimePicker],
  );

  if (!modalVisible) return null;

  const isDescriptionOverLimit =
    composer.descriptionPlainLength > EVENT_DESCRIPTION_PLAIN_MAX_LENGTH;

  return (
    <Modal
      visible={modalVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={composer.handleRequestClose}
    >
      {visible && <ExpoStatusBar style="dark" />}
      <SafeAreaView
        style={styles.fullScreenContainer}
        edges={["top", "left", "right"]}
      >
        <View style={styles.topHeader}>
          <TouchableOpacity
            onPress={composer.handleClose}
            disabled={composer.isPending}
            style={styles.circleBtn}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close event modal"
            activeOpacity={0.7}
          >
            <Feather name="x" size={19} color={BENTO_COLORS.deepNavy} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text
              style={styles.headerTitle}
              numberOfLines={1}
              maxFontSizeMultiplier={1.25}
            >
              {composer.isEditing ? "Edit Campus Event" : "Add Campus Event"}
            </Text>
            <View
              style={[
                styles.headerBadge,
                composer.isEditing ? styles.editBadge : styles.createBadge,
              ]}
            >
              <Text
                style={[
                  styles.headerBadgeText,
                  composer.isEditing
                    ? styles.editBadgeText
                    : styles.createBadgeText,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {composer.isEditing ? "EDITING EVENT" : "NEW CAMPUS EVENT"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={composer.handleSubmit}
            disabled={composer.isPending}
            style={[
              styles.headerSaveBtn,
              composer.isPending && styles.headerSaveBtnDisabled,
            ]}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              composer.isEditing ? "Save event changes" : "Publish event"
            }
          >
            {composer.isPending ? (
              <ActivityIndicator color={BENTO_COLORS.white} size="small" />
            ) : (
              <Text
                style={styles.headerSaveBtnText}
                maxFontSizeMultiplier={1.2}
              >
                {composer.isEditing ? "Save" : "Publish"}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ModalKeyboardAvoidingView
          statusBarTranslucent={true}
          style={styles.flexOne}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            nestedScrollEnabled={true}
          >
            <EventSectionHeader icon="info" title="EVENT INFORMATION" />

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Event Title <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  composer.errors.title ? styles.inputError : null,
                ]}
                placeholder="e.g. CSE Project Showcase, Cultural Fest"
                placeholderTextColor={BENTO_COLORS.subtleText}
                value={composer.title}
                onChangeText={composer.handleTitleChange}
                maxLength={EVENT_TITLE_MAX_LENGTH}
                accessible={true}
                accessibilityLabel="Event Title"
              />
              <EventFieldError message={composer.errors.title} />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Category <Text style={styles.required}>*</Text>
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScrollContainer}
              >
                {EVENT_CATEGORIES.map((cat) => {
                  const isSelected = composer.category === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      onPress={() => composer.handleCategorySelect(cat.key)}
                      disabled={composer.isPending}
                      style={[
                        styles.categoryChip,
                        isSelected && {
                          backgroundColor: cat.badgeBg,
                          borderColor: cat.badgeText,
                          borderWidth: 1.5,
                        },
                      ]}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{
                        selected: isSelected,
                        disabled: composer.isPending,
                      }}
                      accessibilityLabel={`Category: ${cat.label}`}
                    >
                      <View
                        style={[
                          styles.categoryChipIconBox,
                          isSelected && styles.categoryChipIconBoxSelected,
                        ]}
                      >
                        <Feather
                          name={cat.icon}
                          size={13}
                          color={
                            isSelected ? cat.badgeText : BENTO_COLORS.subtleText
                          }
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryChipText,
                          isSelected && {
                            color: cat.badgeText,
                            fontWeight: "700",
                          },
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <EventFieldError message={composer.errors.category} />
            </View>

            <EventScheduleFields
              eventDate={composer.eventDate}
              error={composer.errors.eventDate}
              isPending={composer.isPending}
              showDatePicker={composer.showDatePicker}
              showTimePicker={composer.showTimePicker}
              onOpenDatePicker={openDatePicker}
              onOpenTimePicker={openTimePicker}
              onDismissDatePicker={dismissDatePicker}
              onDismissTimePicker={dismissTimePicker}
              onDateValueChange={composer.handleDateValueChange}
              onTimeValueChange={composer.handleTimeValueChange}
              onWebDateChange={composer.handleWebDateChange}
              onWebTimeChange={composer.handleWebTimeChange}
            />

            <EventSectionHeader icon="map-pin" title="VENUE & HOSTING" />

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Venue / Location <Text style={styles.required}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWithIcon,
                  composer.errors.location ? styles.inputError : null,
                ]}
              >
                <View style={[styles.pickerIconBox, styles.emeraldIconBox]}>
                  <Feather
                    name="map-pin"
                    size={14}
                    color={BENTO_COLORS.emeraldAccent}
                  />
                </View>
                <TextInput
                  style={styles.iconInput}
                  placeholder="e.g. Main Auditorium, 5th Floor Room 1501"
                  placeholderTextColor={BENTO_COLORS.subtleText}
                  value={composer.location}
                  onChangeText={composer.handleLocationChange}
                  maxLength={EVENT_LOCATION_MAX_LENGTH}
                  accessible={true}
                  accessibilityLabel="Venue or Location"
                />
              </View>
              <EventFieldError message={composer.errors.location} />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Organizer / Club (Optional)</Text>
              <View
                style={[
                  styles.inputWithIcon,
                  composer.errors.organizer ? styles.inputError : null,
                ]}
              >
                <View style={[styles.pickerIconBox, styles.indigoIconBox]}>
                  <Feather
                    name="users"
                    size={14}
                    color={BENTO_COLORS.indigoDeep}
                  />
                </View>
                <TextInput
                  style={styles.iconInput}
                  placeholder="e.g. CSE Dept, Cultural Club"
                  placeholderTextColor={BENTO_COLORS.subtleText}
                  value={composer.organizer}
                  onChangeText={composer.handleOrganizerChange}
                  maxLength={EVENT_ORGANIZER_MAX_LENGTH}
                  accessible={true}
                  accessibilityLabel="Organizer or Club"
                />
              </View>
              <EventFieldError message={composer.errors.organizer} />
            </View>

            <EventSectionHeader icon="align-left" title="DESCRIPTION & DETAILS" />

            <View style={styles.fieldGroup}>
              <View style={styles.charCountRow}>
                <Text style={styles.charCountText} maxFontSizeMultiplier={1.2}>
                  Optional agenda, rules &amp; highlights
                </Text>
                <Text
                  style={[
                    styles.charCountText,
                    isDescriptionOverLimit && styles.charCountOverLimit,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {composer.descriptionPlainLength.toLocaleString()} /{" "}
                  {EVENT_DESCRIPTION_PLAIN_MAX_LENGTH.toLocaleString()}
                </Text>
              </View>

              <EventWysiwygEditor
                initialValue={composer.description}
                onChange={composer.handleDescriptionChange}
                maxLength={EVENT_DESCRIPTION_PLAIN_MAX_LENGTH}
                minHeight={220}
                placeholder="Provide a brief overview, agenda, eligibility, rules, or key highlights... Select any text to apply Bold, Italic, Underline, Bullet Lists, and Justify alignment."
              />
              <EventFieldError message={composer.errors.description} />
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.submitButton,
                composer.isPending && styles.submitButtonDisabled,
              ]}
              onPress={composer.handleSubmit}
              disabled={composer.isPending}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                composer.isEditing ? "Save event changes" : "Publish event"
              }
            >
              {composer.isPending ? (
                <ActivityIndicator color={BENTO_COLORS.white} size="small" />
              ) : (
                <>
                  <Feather
                    name={composer.isEditing ? "check-circle" : "check"}
                    size={18}
                    color={BENTO_COLORS.white}
                    style={styles.submitButtonIcon}
                  />
                  <Text
                    style={styles.submitButtonText}
                    maxFontSizeMultiplier={1.25}
                  >
                    {composer.isEditing ? "Save Changes" : "Publish Event"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ModalKeyboardAvoidingView>
      </SafeAreaView>
      {visible && (
        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      )}
    </Modal>
  );
});
