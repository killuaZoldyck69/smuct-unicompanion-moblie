import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  SMUCT_PROGRAM_DEPARTMENTS,
  ProgramDepartmentOption,
  universityPrograms,
  AcademicProgram,
} from "@/data/programs";
import { ALUMNI_SEARCH_MAX_LENGTH } from "@/features/alumni/alumni-logic";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { BENTO } from "../constants";
import { getDeptTheme } from "../utils";
import { alumniFormModalStyles as styles } from "./alumni-form-modal-styles";

export type AlumniPickerMode = "department" | "degree" | null;

interface AlumniFormPickerOverlayProps {
  mode: AlumniPickerMode;
  selectedDepartment: string;
  selectedDegree: string;
  onSelectDepartment: (departmentName: string) => void;
  onSelectDegree: (program: AcademicProgram) => void;
  onClose: () => void;
}

export const AlumniFormPickerOverlay: React.FC<AlumniFormPickerOverlayProps> =
  React.memo(
    ({
      mode,
      selectedDepartment,
      selectedDegree,
      onSelectDepartment,
      onSelectDegree,
      onClose,
    }) => {
      const insets = useSafeAreaInsets();
      const { height: windowHeight } = useWindowDimensions();
      const isKeyboardOpen = useSoftKeyboardOpen(mode !== null);
      const [searchQuery, setSearchQuery] = useState("");

      useEffect(() => {
        if (mode !== null) {
          setSearchQuery("");
        }
      }, [mode]);

      const filteredDepartments = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return SMUCT_PROGRAM_DEPARTMENTS;
        return SMUCT_PROGRAM_DEPARTMENTS.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.code.toLowerCase().includes(q) ||
            d.faculty.toLowerCase().includes(q),
        );
      }, [searchQuery]);

      const filteredPrograms = useMemo(() => {
        const q = searchQuery.toLowerCase().trim();
        if (!q) return universityPrograms;
        return universityPrograms.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.shortName.toLowerCase().includes(q) ||
            p.department.toLowerCase().includes(q) ||
            p.faculty.toLowerCase().includes(q),
        );
      }, [searchQuery]);

      if (mode === null) return null;

      const isDeptMode = mode === "department";
      const maxSheetHeight = isKeyboardOpen
        ? "100%"
        : Math.min(windowHeight * 0.78, 600);
      const bottomPadding = isKeyboardOpen
        ? 12
        : Math.max(insets.bottom, 16) + 12;
      const resultCount = isDeptMode
        ? filteredDepartments.length
        : filteredPrograms.length;

      return (
        <View style={styles.pickerOverlay} accessibilityViewIsModal={true}>
          <ModalKeyboardAvoidingView
            style={[
              styles.pickerBackdrop,
              { paddingTop: insets.top + 16 },
            ]}
            statusBarTranslucent={true}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={onClose}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close selection sheet"
            />

            <View
              style={[
                styles.pickerSheet,
                {
                  maxHeight: maxSheetHeight,
                  paddingBottom: bottomPadding,
                },
              ]}
            >
              <View style={styles.pickerDragHandle} />

              <View style={styles.pickerHeader}>
                <View style={styles.pickerHeaderTextCol}>
                  <Text style={styles.pickerTitle}>
                    {isDeptMode ? "Select Department" : "Select Degree Program"}
                  </Text>
                  <Text style={styles.pickerSubtitle}>
                    {isDeptMode
                      ? "Official SMUCT academic departments"
                      : "All academic programs from university catalog"}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.pickerCloseBtn}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close picker"
                >
                  <Feather name="x" size={18} color={BENTO.navy} />
                </TouchableOpacity>
              </View>

              <View style={styles.pickerSearchWrap}>
                <Feather
                  name="search"
                  size={14}
                  color={BENTO.slate}
                  style={styles.pickerSearchIcon}
                />
                <TextInput
                  style={styles.pickerSearchInput}
                  placeholder={
                    isDeptMode
                      ? "Search department by name or code..."
                      : "Search program by name or short code..."
                  }
                  placeholderTextColor={BENTO.slate}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  maxLength={ALUMNI_SEARCH_MAX_LENGTH}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessible={true}
                  accessibilityLabel={
                    isDeptMode ? "Search departments" : "Search degree programs"
                  }
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => setSearchQuery("")}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                  >
                    <Feather name="x" size={13} color={BENTO.slate} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <ScrollView
                style={styles.pickerList}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {isDeptMode
                  ? filteredDepartments.map(
                      (dept: ProgramDepartmentOption) => {
                        const isSelected =
                          selectedDepartment.toLowerCase() ===
                            dept.name.toLowerCase() ||
                          selectedDepartment.toLowerCase() ===
                            dept.code.toLowerCase();
                        const deptTheme = getDeptTheme(dept.code);

                        return (
                          <TouchableOpacity
                            key={dept.code}
                            style={[
                              styles.pickerItem,
                              isSelected && styles.pickerItemActive,
                            ]}
                            onPress={() => onSelectDepartment(dept.name)}
                            activeOpacity={0.7}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            accessibilityLabel={`${dept.name} (${dept.code})`}
                          >
                            <View style={styles.pickerItemLeft}>
                              <View
                                style={[
                                  styles.pickerDeptBadge,
                                  {
                                    backgroundColor: isSelected
                                      ? BENTO.navy
                                      : deptTheme.bg,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.pickerDeptBadgeText,
                                    {
                                      color: isSelected
                                        ? BENTO.white
                                        : deptTheme.text,
                                    },
                                  ]}
                                >
                                  {dept.code}
                                </Text>
                              </View>
                              <View style={styles.pickerItemTextCol}>
                                <Text
                                  style={[
                                    styles.pickerItemName,
                                    isSelected && styles.pickerItemNameActive,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {dept.name}
                                </Text>
                                <Text
                                  style={styles.pickerItemSubtitle}
                                  numberOfLines={1}
                                >
                                  {dept.faculty}
                                </Text>
                              </View>
                            </View>

                            {isSelected ? (
                              <Feather
                                name="check"
                                size={18}
                                color={BENTO.navy}
                              />
                            ) : null}
                          </TouchableOpacity>
                        );
                      },
                    )
                  : filteredPrograms.map((prog: AcademicProgram) => {
                      const isSelected = selectedDegree === prog.name;

                      return (
                        <TouchableOpacity
                          key={prog.id}
                          style={[
                            styles.pickerItem,
                            isSelected && styles.pickerItemActive,
                          ]}
                          onPress={() => onSelectDegree(prog)}
                          activeOpacity={0.7}
                          accessible={true}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isSelected }}
                          accessibilityLabel={`${prog.name} (${prog.shortName})`}
                        >
                          <View style={styles.pickerItemLeft}>
                            <View style={styles.pickerProgramBadge}>
                              <Text style={styles.pickerProgramBadgeText}>
                                {prog.shortName}
                              </Text>
                            </View>
                            <View style={styles.pickerItemTextCol}>
                              <Text
                                style={[
                                  styles.pickerItemName,
                                  isSelected && styles.pickerItemNameActive,
                                ]}
                                numberOfLines={1}
                              >
                                {prog.name}
                              </Text>
                              <Text
                                style={styles.pickerItemSubtitle}
                                numberOfLines={1}
                              >
                                {prog.level} · {prog.department}
                              </Text>
                            </View>
                          </View>

                          {isSelected ? (
                            <Feather
                              name="check"
                              size={18}
                              color={BENTO.navy}
                            />
                          ) : null}
                        </TouchableOpacity>
                      );
                    })}

                {resultCount === 0 ? (
                  <View style={styles.pickerEmptyState}>
                    <Feather name="search" size={22} color={BENTO.slate} />
                    <Text style={styles.pickerEmptyText}>
                      No matches found for &ldquo;{searchQuery.trim()}&rdquo;
                    </Text>
                  </View>
                ) : null}
              </ScrollView>
            </View>
          </ModalKeyboardAvoidingView>
        </View>
      );
    },
  );
