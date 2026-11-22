import React, { useState } from "react";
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
  CreateAcademicCalendarInput,
  getCalendarApiErrorMessage,
} from "@/services/calendar-service";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { colors } from "@/theme/colors";
import { FacultyProgramSelector } from "./FacultyProgramSelector";
import { BENTO_COLORS, SMUCT_SEMESTERS, SmuctSemester, fontFamily } from "../constants";

interface CreateCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (payload: CreateAcademicCalendarInput) => Promise<string | undefined>;
}

export const CreateCalendarModal: React.FC<CreateCalendarModalProps> = ({
  visible,
  onClose,
  onCreate,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isNarrow = width < 380;
  const isTablet = width >= 768;
  const currentYear = new Date().getFullYear();
  const [title, setTitle] = useState(`Summer ${currentYear}`);
  const [semester, setSemester] = useState<SmuctSemester>("Summer");
  const [academicYear, setAcademicYear] = useState<string>(currentYear.toString());
  const [hasCustomTitle, setHasCustomTitle] = useState(false);
  const [isGlobal, setIsGlobal] = useState(true);
  const [selectedFaculties, setSelectedFaculties] = useState<string[]>([]);
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>([]);
  const [semesterDuration, setSemesterDuration] = useState("6 Months");
  const [targetBatch, setTargetBatch] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const handleSelectSemester = (s: SmuctSemester) => {
    setSemester(s);
    if (!hasCustomTitle) {
      setTitle(`${s} ${academicYear || currentYear}`);
    }
  };

  const handleYearChange = (val: string) => {
    const clean = val.replace(/[^0-9]/g, "");
    setAcademicYear(clean);
    if (!hasCustomTitle) {
      setTitle(`${semester} ${clean}`);
    }
  };

  const handleDurationChange = (dur: string) => {
    setSemesterDuration(dur);
    if (!hasCustomTitle) {
      const suffix = dur === "4 Months" ? " (4-Month)" : "";
      setTitle(`${semester} ${academicYear || currentYear}${suffix}`);
    }
  };

  const handleCreate = async () => {
    const finalYear = parseInt(academicYear, 10);
    if (!finalYear || isNaN(finalYear) || finalYear < 2000 || finalYear > 2100) {
      Alert.alert(
        "Invalid Academic Year",
        "Please enter a valid 4-digit academic year (e.g. 2026).",
      );
      return;
    }

    const finalTitle = title.trim() || `${semester} ${finalYear}`;

    const trimmedBatch = targetBatch.trim();
    if (trimmedBatch && (isGlobal || selectedPrograms.length === 0)) {
      Alert.alert(
        "Target Program Required",
        "Targeting a specific batch requires at least one targeted program to be selected. Please disable 'All Faculties & Programs' and select the applicable program(s).",
      );
      return;
    }

    try {
      setIsCreating(true);
      await onCreate({
        title: finalTitle,
        semester,
        academicYear: finalYear,
        targetFaculties: isGlobal ? [] : selectedFaculties,
        targetPrograms: isGlobal ? [] : selectedPrograms,
        semesterDuration,
        targetBatch: targetBatch.trim() || undefined,
        status: "DRAFT",
      });
      onClose();
      // Reset form
      setTitle(`Summer ${currentYear}`);
      setSemester("Summer");
      setAcademicYear(currentYear.toString());
      setHasCustomTitle(false);
      setIsGlobal(true);
      setSelectedFaculties([]);
      setSelectedPrograms([]);
      setTargetBatch("");
    } catch (err: unknown) {
      Alert.alert(
        "Creation Failed",
        getCalendarApiErrorMessage(err, "Could not create calendar."),
      );
    } finally {
      setIsCreating(false);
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
              <Text style={styles.sheetTitle}>New Academic Calendar</Text>
              <Text style={styles.sheetSubtitle}>
                Create a fresh semester draft schedule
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
            {/* Semester Selector (4 options) */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Semester Term <Text style={styles.requiredAsterisk}>*</Text>
              </Text>
              <Text style={styles.fieldHint}>
                Select one of the 4 university term schedules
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
                      onPress={() => handleSelectSemester(s)}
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
            </View>

            {/* Academic Year & Semester Duration Row */}
            <View style={[styles.twoColRow, isNarrow && styles.twoColRowStacked]}>
              <View style={isNarrow ? undefined : { flex: 1 }}>
                <Text style={styles.fieldLabel}>
                  Academic Year <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. 2026"
                  placeholderTextColor={colors.slate500}
                  value={academicYear}
                  onChangeText={handleYearChange}
                  keyboardType="number-pad"
                  returnKeyType="next"
                  maxLength={4}
                />
              </View>
              <View style={isNarrow ? undefined : { flex: 1.35 }}>
                <Text style={styles.fieldLabel}>
                  Semester Duration <Text style={styles.requiredAsterisk}>*</Text>
                </Text>
                <View style={styles.durationRow}>
                  {["6 Months", "4 Months"].map((dur) => {
                    const isSelected = semesterDuration === dur;
                    return (
                      <Pressable
                        key={dur}
                        style={({ pressed }) => [
                          styles.durationPill,
                          isSelected && styles.durationPillActive,
                          pressed && styles.btnPressed,
                        ]}
                        android_ripple={{
                          color: isSelected
                            ? "rgba(255, 255, 255, 0.16)"
                            : "rgba(15, 23, 42, 0.08)",
                        }}
                        onPress={() => handleDurationChange(dur)}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        accessibilityLabel={`${dur} semester duration`}
                      >
                        <Text
                          style={[
                            styles.durationPillText,
                            isSelected && styles.durationPillTextActive,
                          ]}
                          maxFontSizeMultiplier={1.2}
                        >
                          {dur}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Calendar Title */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Calendar Title <Text style={styles.requiredAsterisk}>*</Text>
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder={`e.g. ${semester} ${academicYear || currentYear}`}
                placeholderTextColor={colors.slate500}
                value={title}
                onChangeText={(t) => {
                  setTitle(t);
                  setHasCustomTitle(t.trim().length > 0);
                }}
                returnKeyType="done"
              />
            </View>

            {/* Granular Scope Selector */}
            <FacultyProgramSelector
              isGlobal={isGlobal}
              onChangeIsGlobal={setIsGlobal}
              selectedPrograms={selectedPrograms}
              onChangeSelectedPrograms={setSelectedPrograms}
              selectedFaculties={selectedFaculties}
              onChangeSelectedFaculties={setSelectedFaculties}
              semesterDuration={semesterDuration}
              onChangeSemesterDuration={handleDurationChange}
              targetBatch={targetBatch}
              onChangeTargetBatch={setTargetBatch}
              hideDuration={true}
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
                styles.createBtn,
                isCreating && { opacity: 0.6 },
                pressed && !isCreating && styles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(255, 255, 255, 0.18)" }}
              onPress={handleCreate}
              disabled={isCreating}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Create Draft Calendar"
              accessibilityState={{ disabled: isCreating, busy: isCreating }}
            >
              {isCreating ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.createBtnText} maxFontSizeMultiplier={1.2}>
                  Create Draft Calendar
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
  fieldBlock: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 6,
  },
  requiredAsterisk: {
    color: "#dc2626",
    fontWeight: "800",
  },
  textInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#0f172a",
  },
  fieldHint: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 8,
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
  twoColRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  twoColRowStacked: {
    flexDirection: "column",
  },
  durationRow: {
    flexDirection: "row",
    gap: 6,
  },
  durationPill: {
    flex: 1,
    minHeight: 42,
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
  durationPillActive: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
  },
  durationPillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  durationPillTextActive: {
    color: colors.white,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    backgroundColor: colors.white,
  },
  createBtn: {
    minHeight: 48,
    backgroundColor: BENTO_COLORS.deepNavy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  createBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
});
