import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
  Alert,
  Switch,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  AcademicEventItem,
  CreateEventInput,
  EventCategory,
  UpdateEventInput,
  getCalendarApiErrorMessage,
} from "@/services/calendar-service";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { colors } from "@/theme/colors";
import { formatDisplayDate } from "@/utils/calendar-date";
import { cleanDateYmd, formatLocalDateYmd } from "../utils/date-helpers";
import {
  ALL_EVENT_CATEGORIES,
  BENTO_COLORS,
  CATEGORY_VISUALS,
  fontFamily,
} from "../constants";
import { AdminConfirmModal } from "./AdminConfirmModal";

interface NodeInspectorModalProps {
  visible: boolean;
  editingEvent: AcademicEventItem | null;
  defaultWeekNumber?: number | null;
  onClose: () => void;
  onSave: (payload: CreateEventInput | UpdateEventInput) => Promise<void>;
  onDelete?: (eventId: string, title: string) => Promise<boolean | void> | boolean | void;
}

const CATEGORY_TAGS = ALL_EVENT_CATEGORIES.map((key) => ({
  key,
  label: CATEGORY_VISUALS[key].label,
  color: CATEGORY_VISUALS[key].text,
  bg: CATEGORY_VISUALS[key].surfaceBg,
  border: CATEGORY_VISUALS[key].border,
}));

export const NodeInspectorModal: React.FC<NodeInspectorModalProps> = ({
  visible,
  editingEvent,
  defaultWeekNumber,
  onClose,
  onSave,
  onDelete,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isNarrow = width < 380;
  const isTablet = width >= 768;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("CLASS");
  const [startDateStr, setStartDateStr] = useState("");
  const [endDateStr, setEndDateStr] = useState("");
  const [weekNumber, setWeekNumber] = useState("");
  const [description, setDescription] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isHoliday, setIsHoliday] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // Native Picker States
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  useEffect(() => {
    if (visible) {
      setValidationError(null);
      if (editingEvent) {
        setTitle(editingEvent.title || "");
        setCategory(editingEvent.category || "CLASS");
        setStartDateStr(cleanDateYmd(editingEvent.startDate));
        setEndDateStr(cleanDateYmd(editingEvent.endDate));
        setWeekNumber(
          editingEvent.weekNumber !== null && editingEvent.weekNumber !== undefined
            ? String(editingEvent.weekNumber)
            : "",
        );
        setDescription(editingEvent.description || "");
        setRemarks(editingEvent.remarks || "");
        setIsHoliday(Boolean(editingEvent.isHoliday));
      } else {
        setTitle("");
        setCategory("CLASS");
        setStartDateStr(formatLocalDateYmd(new Date()));
        setEndDateStr("");
        setWeekNumber(
          defaultWeekNumber !== null && defaultWeekNumber !== undefined
            ? String(defaultWeekNumber)
            : "1",
        );
        setDescription("");
        setRemarks("");
        setIsHoliday(false);
      }
    }
  }, [visible, editingEvent, defaultWeekNumber]);

  const handleSubmit = async () => {
    setValidationError(null);
    if (!title.trim() || !startDateStr.trim()) {
      setValidationError("Node title and start date are required.");
      return;
    }

    const normalizedStart = cleanDateYmd(startDateStr);
    const normalizedEnd = endDateStr.trim() ? cleanDateYmd(endDateStr) : null;
    if (normalizedEnd && normalizedEnd < normalizedStart) {
      setValidationError("End date cannot be earlier than start date.");
      return;
    }

    let parsedWeek: number | null = null;
    if (weekNumber.trim()) {
      parsedWeek = Number(weekNumber.trim());
      if (!Number.isInteger(parsedWeek) || parsedWeek < 1 || parsedWeek > 52) {
        setValidationError("Week number must be a whole number between 1 and 52.");
        return;
      }
    }

    const payload: CreateEventInput = {
      title: title.trim(),
      category,
      startDate: normalizedStart,
      endDate: normalizedEnd,
      weekNumber: parsedWeek,
      isHoliday,
      isAllDay: true,
      remarks: remarks.trim() || null,
      description: description.trim() || null,
    };

    try {
      setIsSubmitting(true);
      await onSave(payload);
      onClose();
    } catch (err: unknown) {
      Alert.alert(
        "Save Failed",
        getCalendarApiErrorMessage(err, "Failed to update node."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!editingEvent || !onDelete) return;
    setIsDeleteConfirmOpen(true);
  };

  const getStartDateObj = () => {
    if (!startDateStr) return new Date();
    const parts = startDateStr.split("-");
    if (parts.length >= 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return new Date();
  };

  const getEndDateObj = () => {
    if (!endDateStr) return getStartDateObj();
    const parts = endDateStr.split("-");
    if (parts.length >= 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
    return new Date();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <ModalKeyboardAvoidingView
        style={[
          styles.modalOverlay,
          { paddingTop: Math.max(insets.top, 24) },
        ]}
        statusBarTranslucent={true}
      >
        {/* Backdrop tap to dismiss */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />

        <View style={[styles.sheetContainer, isTablet && styles.tabletSheet]}>
          {/* Drag Handle */}
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <View style={styles.headerTitleRow}>
                <View style={styles.purpleDot} />
                <Text style={styles.sheetTitle}>Node Inspector</Text>
              </View>
              <Text style={styles.sheetSubtitle}>
                Edit calendar nodes & cohort schedules
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.btnPressed]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
            >
              <Feather name="x" size={17} color={colors.navyInk} />
            </Pressable>
          </View>

          {/* Form Scroll */}
          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* NODE TITLE */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>NODE TITLE</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Mid-term Examination - Summer 2026"
                placeholderTextColor={colors.slate500}
                value={title}
                onChangeText={setTitle}
                returnKeyType="next"
                autoFocus={!editingEvent}
              />
            </View>

            {/* CATEGORY TAG */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>CATEGORY TAG</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
              >
                {CATEGORY_TAGS.map((tag) => {
                  const isSel = category === tag.key;
                  return (
                    <Pressable
                      key={tag.key}
                      style={({ pressed }) => [
                        styles.catTag,
                        {
                          backgroundColor: isSel ? tag.bg : colors.white,
                          borderColor: isSel ? tag.border : colors.slate200,
                        },
                        pressed && styles.btnPressed,
                      ]}
                      android_ripple={{ color: "rgba(15, 23, 42, 0.08)" }}
                      onPress={() => {
                        setCategory(tag.key);
                        if (tag.key === "HOLIDAY") {
                          setIsHoliday(true);
                        }
                      }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSel }}
                      accessibilityLabel={`${tag.label} category`}
                    >
                      <Text
                        style={[
                          styles.catTagText,
                          { color: isSel ? tag.color : colors.slate600 },
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {tag.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* START DATE & END DATE ROW */}
            <View style={[styles.twoColRow, isNarrow && styles.twoColRowStacked]}>
              {/* Start Date */}
              <View style={isNarrow ? undefined : { flex: 1 }}>
                <Text style={styles.fieldLabel}>START DATE</Text>
                <Pressable
                  style={({ pressed }) => [styles.datePickerInput, pressed && styles.btnPressed]}
                  android_ripple={{ color: "rgba(3, 105, 161, 0.1)" }}
                  onPress={() => setShowStartPicker(true)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Start date: ${formatDisplayDate(startDateStr) || "Select Start Date"}`}
                >
                  <Text style={styles.datePickerText}>
                    {formatDisplayDate(startDateStr) || "Select Start Date"}
                  </Text>
                  <Feather name="calendar" size={15} color={colors.semantic.sky.deep} />
                </Pressable>
              </View>

              {/* End Date */}
              <View style={isNarrow ? undefined : { flex: 1 }}>
                <Text style={styles.fieldLabel}>END DATE</Text>
                <View style={styles.endDateRow}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.datePickerInput,
                      { flex: 1 },
                      pressed && styles.btnPressed,
                    ]}
                    android_ripple={{ color: "rgba(109, 40, 217, 0.1)" }}
                    onPress={() => setShowEndPicker(true)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`End date: ${formatDisplayDate(endDateStr) || "Single Day"}`}
                  >
                    <Text style={styles.datePickerText}>
                      {formatDisplayDate(endDateStr) || "Single Day"}
                    </Text>
                    <Feather name="calendar" size={15} color={colors.semantic.violet.deep} />
                  </Pressable>
                  {Boolean(endDateStr) && (
                    <Pressable
                      style={({ pressed }) => [styles.clearEndBtn, pressed && styles.btnPressed]}
                      android_ripple={{ color: "rgba(15, 23, 42, 0.08)" }}
                      onPress={() => setEndDateStr("")}
                      accessible
                      accessibilityRole="button"
                      accessibilityLabel="Clear end date"
                    >
                      <Feather name="x" size={14} color={colors.slate600} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>

            {/* Week & Remarks Row */}
            <View style={[styles.twoColRow, isNarrow && styles.twoColRowStacked]}>
              <View style={isNarrow ? undefined : { width: 96 }}>
                <Text style={styles.fieldLabel}>WEEK #</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. 1"
                  placeholderTextColor={colors.slate500}
                  value={weekNumber}
                  onChangeText={setWeekNumber}
                  keyboardType="numeric"
                  returnKeyType="next"
                />
              </View>

              <View style={isNarrow ? undefined : { flex: 1 }}>
                <Text style={styles.fieldLabel}>SCHEDULE NOTES / REMARKS</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Offline on campus • Multi-shift"
                  placeholderTextColor={colors.slate500}
                  value={remarks}
                  onChangeText={setRemarks}
                  returnKeyType="done"
                />
              </View>
            </View>

            {/* Description */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>DESCRIPTION (OPTIONAL)</Text>
              <TextInput
                style={[styles.textInput, styles.descriptionInput]}
                placeholder="Additional details for students & faculty"
                placeholderTextColor={colors.slate500}
                value={description}
                onChangeText={setDescription}
                multiline
              />
            </View>

            {/* Holiday Toggle */}
            <View style={styles.holidayToggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.holidayToggleTitle}>Campus Holiday / Off-Day</Text>
                <Text style={styles.holidayToggleSub}>
                  Marks regular classes suspended for this event
                </Text>
              </View>
              <Switch
                value={isHoliday}
                onValueChange={setIsHoliday}
                trackColor={{ false: "#cbd5e1", true: "#10b981" }}
                thumbColor="#ffffff"
              />
            </View>

            {validationError && (
              <View style={styles.validationBanner}>
                <Feather name="alert-circle" size={15} color="#dc2626" />
                <Text style={styles.validationText}>{validationError}</Text>
              </View>
            )}

            {/* Native Pickers */}
            {showStartPicker && (
              <DateTimePicker
                value={getStartDateObj()}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(event, selectedDate) => {
                  setShowStartPicker(false);
                  if (event.type === "set" && selectedDate) {
                    setStartDateStr(formatLocalDateYmd(selectedDate));
                  }
                }}
              />
            )}

            {showEndPicker && (
              <DateTimePicker
                value={getEndDateObj()}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(event, selectedDate) => {
                  setShowEndPicker(false);
                  if (event.type === "set" && selectedDate) {
                    setEndDateStr(formatLocalDateYmd(selectedDate));
                  }
                }}
              />
            )}
          </ScrollView>

          {/* Sticky Footer */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom + 14, 22) },
            ]}
          >
            {editingEvent && onDelete ? (
              <Pressable
                style={({ pressed }) => [styles.deleteSquircleBtn, pressed && styles.btnPressed]}
                android_ripple={{ color: "rgba(190, 18, 60, 0.12)" }}
                onPress={handleDelete}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Delete event node"
              >
                <Feather name="trash-2" size={18} color={colors.semantic.rose.deep} />
              </Pressable>
            ) : null}

            <Pressable
              style={({ pressed }) => [
                styles.commitBtn,
                isSubmitting && { opacity: 0.6 },
                pressed && !isSubmitting && styles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
              onPress={handleSubmit}
              disabled={isSubmitting}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={editingEvent ? "Commit node updates" : "Create calendar node"}
              accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
            >
              <Text style={styles.commitBtnText} maxFontSizeMultiplier={1.2}>
                {isSubmitting
                  ? "COMMITTING..."
                  : editingEvent
                    ? "COMMIT NODE UPDATES"
                    : "CREATE CALENDAR NODE"}
              </Text>
            </Pressable>
          </View>
        </View>

        <AdminConfirmModal
          visible={isDeleteConfirmOpen}
          renderInline={true}
          isLoading={isDeleting}
          onClose={() => setIsDeleteConfirmOpen(false)}
          variant="delete"
          title="Delete Calendar Node"
          targetBadge={editingEvent?.title}
          message={`Are you sure you want to permanently remove "${editingEvent?.title}" from this schedule stream?`}
          confirmLabel="Delete Node"
          onConfirm={async () => {
            if (!editingEvent || !onDelete || isDeleting) return;
            try {
              setIsDeleting(true);
              const result = await onDelete(editingEvent.id, editingEvent.title);
              setIsDeleteConfirmOpen(false);
              if (result !== false) {
                onClose();
              }
            } catch {
              setIsDeleteConfirmOpen(false);
            } finally {
              setIsDeleting(false);
            }
          }}
        />
      </ModalKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%",
  },
  tabletSheet: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  btnPressed: {
    opacity: 0.85,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate300,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  purpleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.indigo.solid,
  },
  sheetTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.2,
  },
  sheetSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate600,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  formScroll: {
    paddingHorizontal: 20,
  },
  formScrollContent: {
    paddingVertical: 16,
    paddingBottom: 20,
  },
  fieldBlock: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: colors.adminBackground,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: "600",
    color: colors.navyInk,
  },
  categoryScroll: {
    flexDirection: "row",
    gap: 8,
  },
  catTag: {
    minHeight: 36,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    overflow: "hidden",
  },
  catTagText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    includeFontPadding: false,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  twoColRowStacked: {
    flexDirection: "column",
  },
  datePickerInput: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.adminBackground,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: "hidden",
  },
  datePickerText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0f172a",
  },
  endDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  clearEndBtn: {
    width: 34,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  descriptionInput: {
    minHeight: 70,
    textAlignVertical: "top",
  },
  holidayToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  holidayToggleTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0f172a",
  },
  holidayToggleSub: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  validationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecdd3",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  validationText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: "#dc2626",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    backgroundColor: "#ffffff",
  },
  deleteSquircleBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecdd3",
    justifyContent: "center",
    alignItems: "center",
  },
  commitBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: BENTO_COLORS.heroNavy,
    borderRadius: 24,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    elevation: 2,
  },
  commitBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
    letterSpacing: 0.6,
    includeFontPadding: false,
  },
});
