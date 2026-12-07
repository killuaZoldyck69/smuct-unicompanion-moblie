import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  useWindowDimensions,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import {
  SMUCT_PROGRAM_DEPARTMENTS,
  ProgramDepartmentOption,
} from "@/data/programs";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { ALUMNI_SEARCH_MAX_LENGTH } from "@/features/alumni/alumni-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BENTO, fontFamily } from "../constants";
import { getDeptTheme } from "../utils";

export interface AlumniFilterModalProps {
  visible: boolean;
  onClose: () => void;
  selectedDepartment: string | null;
  onApplyDepartment: (dept: string | null) => void;
}

export const AlumniFilterModal: React.FC<AlumniFilterModalProps> = React.memo(
  ({ visible, onClose, selectedDepartment, onApplyDepartment }) => {
    const insets = useSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const syncedVisible = useStatusBarSyncedModalVisible(visible);
    useModalStatusBar(visible, "light-content", "dark-content");
    const isKeyboardOpen = useSoftKeyboardOpen(visible);

    const [tempDepartment, setTempDepartment] = useState<string | null>(
      selectedDepartment,
    );
    const [searchFilter, setSearchFilter] = useState("");

    useEffect(() => {
      if (visible) {
        setTempDepartment(selectedDepartment);
        setSearchFilter("");
      }
    }, [visible, selectedDepartment]);

    const filteredDepartments = useMemo(() => {
      if (!searchFilter.trim()) return SMUCT_PROGRAM_DEPARTMENTS;
      const q = searchFilter.toLowerCase().trim();
      return SMUCT_PROGRAM_DEPARTMENTS.filter(
        (dept) =>
          dept.name.toLowerCase().includes(q) ||
          dept.code.toLowerCase().includes(q) ||
          dept.faculty.toLowerCase().includes(q),
      );
    }, [searchFilter]);

    const handleSelectOption = (deptCode: string | null) => {
      setTempDepartment(deptCode);
    };

    const handleApply = () => {
      onApplyDepartment(tempDepartment);
      onClose();
    };

    const handleReset = () => {
      setTempDepartment(null);
    };

    const bottomPadding = isKeyboardOpen
      ? 12
      : Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 12 : 6);
    const maxSheetHeight = isKeyboardOpen
      ? "100%"
      : Math.min(windowHeight - insets.top - 20, 680);

    return (
      <Modal
        visible={syncedVisible}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
        animationType="fade"
        onRequestClose={onClose}
      >
        <ModalKeyboardAvoidingView
          style={[styles.backdrop, { paddingTop: insets.top + 16 }]}
          statusBarTranslucent={true}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close filter modal"
          />

          <View
            style={[
              styles.sheetContainer,
              {
                maxHeight: maxSheetHeight,
                paddingBottom: bottomPadding,
              },
            ]}
          >
            <View style={styles.dragHandle} />

            <View style={styles.header}>
              <View style={styles.headerTextCol}>
                <Text style={styles.title}>Filter by Department</Text>
                <Text style={styles.subtitle}>
                  Official SMUCT academic programs
                </Text>
              </View>

              <View style={styles.headerRightActions}>
                {tempDepartment !== null && (
                  <TouchableOpacity
                    onPress={handleReset}
                    style={styles.resetBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Reset department filter"
                  >
                    <Text style={styles.resetBtnText}>Reset</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close modal"
                >
                  <Feather name="x" size={20} color={BENTO.navy} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.searchWrap}>
              <View style={styles.searchBar}>
                <Feather
                  name="search"
                  size={15}
                  color={BENTO.slate}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search department by name or code..."
                  placeholderTextColor={BENTO.slate}
                  value={searchFilter}
                  onChangeText={setSearchFilter}
                  maxLength={ALUMNI_SEARCH_MAX_LENGTH}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessible={true}
                  accessibilityLabel="Search academic departments"
                />
                {searchFilter.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setSearchFilter("")}
                    style={styles.clearSearchBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Clear department search"
                  >
                    <Feather name="x" size={13} color={BENTO.slate} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <ScrollView
              style={styles.optionsList}
              contentContainerStyle={styles.optionsListContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {!searchFilter.trim() && (
                <TouchableOpacity
                  style={[
                    styles.optionItem,
                    tempDepartment === null && styles.optionItemActive,
                  ]}
                  onPress={() => handleSelectOption(null)}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: tempDepartment === null }}
                  accessibilityLabel="All Departments"
                >
                  <View style={styles.optionLeftCol}>
                    <View
                      style={[
                        styles.deptBadge,
                        {
                          backgroundColor:
                            tempDepartment === null
                              ? BENTO.navy
                              : BENTO.slate200,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.deptBadgeText,
                          {
                            color:
                              tempDepartment === null
                                ? BENTO.white
                                : BENTO.navy,
                          },
                        ]}
                      >
                        ALL
                      </Text>
                    </View>
                    <View style={styles.optionTextCol}>
                      <Text
                        style={[
                          styles.optionName,
                          tempDepartment === null && styles.optionNameActive,
                        ]}
                      >
                        All Departments
                      </Text>
                      <Text style={styles.optionFaculty}>
                        View alumni from all university programs
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      tempDepartment === null && styles.radioCircleActive,
                    ]}
                  >
                    {tempDepartment === null && (
                      <Feather name="check" size={13} color={BENTO.white} />
                    )}
                  </View>
                </TouchableOpacity>
              )}

              {filteredDepartments.map((dept: ProgramDepartmentOption) => {
                const isSelected =
                  tempDepartment?.toLowerCase() === dept.code.toLowerCase() ||
                  tempDepartment?.toLowerCase() === dept.name.toLowerCase();
                const deptTheme = getDeptTheme(dept.code);

                return (
                  <TouchableOpacity
                    key={dept.code}
                    style={[
                      styles.optionItem,
                      isSelected && styles.optionItemActive,
                    ]}
                    onPress={() => handleSelectOption(dept.code)}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${dept.name} (${dept.code})`}
                  >
                    <View style={styles.optionLeftCol}>
                      <View
                        style={[
                          styles.deptBadge,
                          {
                            backgroundColor: isSelected
                              ? BENTO.navy
                              : deptTheme.bg,
                            borderColor: isSelected
                              ? BENTO.navy
                              : deptTheme.border,
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.deptBadgeText,
                            {
                              color: isSelected ? BENTO.white : deptTheme.text,
                            },
                          ]}
                        >
                          {dept.code}
                        </Text>
                      </View>
                      <View style={styles.optionTextCol}>
                        <Text
                          style={[
                            styles.optionName,
                            isSelected && styles.optionNameActive,
                          ]}
                          numberOfLines={1}
                        >
                          {dept.name}
                        </Text>
                        <Text style={styles.optionFaculty} numberOfLines={1}>
                          {dept.faculty}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleActive,
                      ]}
                    >
                      {isSelected && (
                        <Feather name="check" size={13} color={BENTO.white} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}

              {filteredDepartments.length === 0 && (
                <View style={styles.emptyResults}>
                  <Feather name="search" size={24} color={BENTO.slate} />
                  <Text style={styles.emptyResultsText}>
                    No departments match &ldquo;{searchFilter}&rdquo;
                  </Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.footer}>
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={handleApply}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Apply department filter"
              >
                <Text style={styles.applyBtnText}>Apply Filter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ModalKeyboardAvoidingView>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: BENTO.scrim,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: BENTO.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    flexShrink: 1,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: BENTO.slate200,
    alignSelf: "center",
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerTextCol: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily,
    fontSize: 12.5,
    color: BENTO.slate,
    marginTop: 2,
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  resetBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  resetBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.indigoAccent,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BENTO.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BENTO.slate200,
    paddingHorizontal: 12,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    color: BENTO.navy,
    padding: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  optionsList: {
    flexGrow: 0,
    marginBottom: 12,
  },
  optionsListContent: {
    gap: 8,
    paddingBottom: 4,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: BENTO.white,
    borderWidth: 1,
    borderColor: BENTO.slate200,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionItemActive: {
    borderColor: BENTO.navy,
    backgroundColor: BENTO.slate50,
  },
  optionLeftCol: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: 12,
  },
  deptBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 12,
    minWidth: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  deptBadgeText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
  },
  optionTextCol: {
    flex: 1,
  },
  optionName: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BENTO.navy,
    marginBottom: 2,
  },
  optionNameActive: {
    color: BENTO.navy,
    fontWeight: "800",
  },
  optionFaculty: {
    fontFamily,
    fontSize: 11.5,
    color: BENTO.slate,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: BENTO.slate300,
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleActive: {
    borderColor: BENTO.navy,
    backgroundColor: BENTO.navy,
  },
  emptyResults: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 8,
  },
  emptyResultsText: {
    fontFamily,
    fontSize: 13,
    color: BENTO.slate,
    textAlign: "center",
  },
  footer: {
    paddingTop: 8,
  },
  applyBtn: {
    backgroundColor: BENTO.navy,
    borderRadius: 14,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  applyBtnText: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "700",
    color: BENTO.white,
  },
});
