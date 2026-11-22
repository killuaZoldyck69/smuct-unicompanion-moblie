import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AcademicCalendarItem,
  getCalendarApiErrorMessage,
} from "@/services/calendar-service";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { colors } from "@/theme/colors";
import { FacultyProgramSelector } from "./FacultyProgramSelector";
import { BENTO_COLORS, SMUCT_SEMESTERS, SmuctSemester, fontFamily } from "../constants";

interface EditAudienceModalProps {
  visible: boolean;
  calendar: AcademicCalendarItem;
  onClose: () => void;
  onSave: (payload: {
    title?: string;
    semester?: string;
    academicYear?: number;
    targetFaculties: string[];
    targetPrograms: string[];
    semesterDuration: string;
    targetBatch: string;
  }) => Promise<void>;
}

export const EditAudienceModal: React.FC<EditAudienceModalProps> = ({
  visible,
  calendar,
  onClose,
  onSave,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const currentYear = new Date().getFullYear();
  const [title, setTitle] = useState("");
  const [semester, setSemester] = useState<SmuctSemester>("Summer");
  const [academicYear, setAcademicYear] = useState<string>(currentYear.toString());
  const [isGlobal, setIsGlobal] = useState(true);
  const [selectedFaculties, setSelectedFaculties] = useState<string[]>([]);
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>([]);
  const [semesterDuration, setSemesterDuration] = useState("6 Months");
  const [targetBatch, setTargetBatch] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible && calendar) {
      setTitle(calendar.title || "");
      const validSemester = (SMUCT_SEMESTERS as readonly string[]).includes(calendar.semester)
        ? (calendar.semester as SmuctSemester)
        : "Summer";
      setSemester(validSemester);
      setAcademicYear((calendar.academicYear || currentYear).toString());
      const isAudienceGlobal =
        calendar.isGlobal ??
        (!calendar.targetPrograms?.length && !calendar.targetFaculties?.length);
      setIsGlobal(isAudienceGlobal);
      setSelectedFaculties(calendar.targetFaculties || []);
      setSelectedPrograms(calendar.targetPrograms || []);
      setSemesterDuration(calendar.semesterDuration || "6 Months");
      setTargetBatch(calendar.targetBatch || "");
    }
  }, [visible, calendar, currentYear]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const parsedYear = parseInt(academicYear, 10);
      const finalYear =
        !isNaN(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
          ? parsedYear
          : calendar.academicYear || currentYear;

      const trimmedBatch = targetBatch.trim();
      if (trimmedBatch && (isGlobal || selectedPrograms.length === 0)) {
        Alert.alert(
          "Target Program Required",
          "Targeting a specific batch requires at least one targeted program to be selected. Please disable 'All Faculties & Programs' and select the applicable program(s).",
        );
        return;
      }

      await onSave({
        title: title.trim() || calendar.title,
        semester,
        academicYear: finalYear,
        targetFaculties: isGlobal ? [] : selectedFaculties,
        targetPrograms: isGlobal ? [] : selectedPrograms,
        semesterDuration,
        targetBatch: isGlobal ? "" : targetBatch.trim(),
      });
      onClose();
    } catch (err: unknown) {
      Alert.alert(
        "Save Failed",
        getCalendarApiErrorMessage(err, "Failed to update target scope."),
      );
    } finally {
      setIsSaving(false);
    }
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
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.sheetTitle}>Edit Scope & Term Structure</Text>
              <Text style={styles.sheetSubtitle}>
                {calendar.semester} {calendar.academicYear ? `• AY ${calendar.academicYear}` : ""}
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
              <Feather name="x" size={18} color={colors.navyInk} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Calendar Title Edit Option */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Academic Calendar Title</Text>
              <Text style={styles.sectionSubtitle}>
                Official title displayed across faculty and student portals
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Academic Calendar - Summer 2026"
                placeholderTextColor={colors.slate500}
                value={title}
                onChangeText={setTitle}
                returnKeyType="done"
              />
            </View>

            {/* Semester & Academic Year Edit */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Semester & Academic Year</Text>
              <Text style={styles.sectionSubtitle}>
                Select the university term and 4-digit academic year
              </Text>

              <View style={styles.semesterRow}>
                {SMUCT_SEMESTERS.map((s) => {
                  const isSelected = semester === s;
                  return (
                    <Pressable
                      key={s}
                      style={({ pressed }) => [
                        styles.semesterPill,
                        isSelected && styles.semesterPillActive,
                        pressed && styles.btnPressed,
                      ]}
                      android_ripple={{
                        color: isSelected
                          ? "rgba(255, 255, 255, 0.16)"
                          : "rgba(15, 23, 42, 0.08)",
                      }}
                      onPress={() => setSemester(s)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${s} semester`}
                    >
                      <Text
                        style={[
                          styles.semesterPillText,
                          isSelected && styles.semesterPillTextActive,
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {s}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ marginTop: 12 }}>
                <Text style={styles.inputSubLabel}>Academic Year</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. 2026"
                  placeholderTextColor={colors.slate500}
                  value={academicYear}
                  onChangeText={(val) => setAcademicYear(val.replace(/[^0-9]/g, ""))}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  maxLength={4}
                />
              </View>
            </View>

            <FacultyProgramSelector
              isGlobal={isGlobal}
              onChangeIsGlobal={setIsGlobal}
              selectedPrograms={selectedPrograms}
              onChangeSelectedPrograms={setSelectedPrograms}
              selectedFaculties={selectedFaculties}
              onChangeSelectedFaculties={setSelectedFaculties}
              semesterDuration={semesterDuration}
              onChangeSemesterDuration={setSemesterDuration}
              targetBatch={targetBatch}
              onChangeTargetBatch={setTargetBatch}
            />
          </ScrollView>

          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom + 14, 22) },
            ]}
          >
            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                isSaving && { opacity: 0.6 },
                pressed && !isSaving && styles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
              onPress={handleSave}
              disabled={isSaving}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Save Target Scope"
              accessibilityState={{ disabled: isSaving, busy: isSaving }}
            >
              {isSaving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.saveBtnText} maxFontSizeMultiplier={1.2}>
                  Save Target Scope
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </ModalKeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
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
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  sheetTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
  },
  sheetSubtitle: {
    fontFamily,
    fontSize: 12,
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
  scroll: {
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingVertical: 16,
  },
  sectionCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: "#64748b",
    marginBottom: 10,
  },
  inputSubLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
  },
  semesterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
  },
  semesterPill: {
    flex: 1,
    minHeight: 40,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: colors.adminBackground,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  semesterPillActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
  },
  semesterPillText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  semesterPillTextActive: {
    color: colors.white,
  },
  textInput: {
    backgroundColor: colors.adminBackground,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.navyInk,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    backgroundColor: colors.white,
  },
  saveBtn: {
    minHeight: 48,
    backgroundColor: BENTO_COLORS.deepNavy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },
});
