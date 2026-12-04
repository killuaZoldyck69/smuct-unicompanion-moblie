import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import {
  DEPARTMENT_SHORT_NAMES,
  getDepartmentShortName,
} from "@/data/programs";
import {
  isDepartmentSelected,
  normalizeSelectedDepartments,
  toggleDepartmentSelection,
} from "@/features/directory/directory-logic";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { THEME, fontFamily } from "../constants";

interface DirectoryFilterModalProps {
  visible: boolean;
  onClose: () => void;
  selectedDepartments: string[];
  availableDepartments?: string[];
  onApplyDepartments: (depts: string[]) => void;
  topInset: number;
  bottomInset: number;
}

export const DirectoryFilterModal = React.memo(
  ({
    visible,
    onClose,
    selectedDepartments,
    availableDepartments = [],
    onApplyDepartments,
    topInset,
    bottomInset,
  }: DirectoryFilterModalProps) => {
    useModalStatusBar(visible, "light-content", "dark-content");

    const [draftDepartments, setDraftDepartments] = useState<string[]>(() =>
      normalizeSelectedDepartments(selectedDepartments),
    );

    useEffect(() => {
      if (visible) {
        setDraftDepartments(normalizeSelectedDepartments(selectedDepartments));
      }
    }, [visible, selectedDepartments]);

    const departmentList = useMemo(() => {
      const options = Object.entries(DEPARTMENT_SHORT_NAMES).map(
        ([value, label]) => ({
          value,
          label,
        }),
      );

      const knownKeys = new Set<string>();
      for (const opt of options) {
        knownKeys.add(opt.value.toLowerCase());
        knownKeys.add(opt.label.toLowerCase());
      }

      for (const rawDept of availableDepartments) {
        const trimmed = rawDept.trim();
        if (!trimmed) continue;
        const lower = trimmed.toLowerCase();
        const shortLower = getDepartmentShortName(trimmed).toLowerCase();
        if (knownKeys.has(lower) || knownKeys.has(shortLower)) continue;
        knownKeys.add(lower);
        options.push({
          value: trimmed,
          label: getDepartmentShortName(trimmed) || trimmed,
        });
      }

      return options;
    }, [availableDepartments]);

    const isAllSelected = draftDepartments.length === 0;
    const selectedSummary = useMemo(() => {
      if (draftDepartments.length === 0) return "";
      if (draftDepartments.length <= 2) {
        return draftDepartments.map((d) => getDepartmentShortName(d)).join(", ");
      }
      return `${draftDepartments.length} selected`;
    }, [draftDepartments]);

    const handleToggleDepartment = (deptValue: string) => {
      setDraftDepartments((prev) => toggleDepartmentSelection(prev, deptValue));
    };

    const handleResetDraft = () => {
      setDraftDepartments([]);
    };

    return (
      <Modal
        visible={visible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        accessibilityViewIsModal={true}
        onRequestClose={onClose}
      >
        <View
          style={[
            styles.modalBackdrop,
            { paddingTop: Math.max(topInset, 24) + 16 },
          ]}
        >
          {visible && <ExpoStatusBar style="light" />}

          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessible={false}
          />

          <View
            style={[
              styles.filterSheet,
              {
                paddingBottom:
                  Math.max(bottomInset, Platform.OS === "android" ? 24 : 16) +
                  12,
              },
            ]}
          >
            <View style={styles.sheetHandleContainer}>
              <View style={styles.sheetHandle} />
            </View>

            <View style={styles.filterSheetHeader}>
              <View style={styles.headerTextCol}>
                <Text style={styles.filterSheetTitle}>Filter Directory</Text>
                <Text style={styles.filterSheetSubtitle}>
                  Select one or more academic departments
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.filterSheetClose}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close filter modal"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x" size={20} color={THEME.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.filterScrollView}
              contentContainerStyle={styles.filterScrollContent}
              bounces={false}
            >
              <View style={styles.filterSection}>
                <View style={styles.filterSectionHeaderRow}>
                  <Text style={styles.filterSectionLabel}>SMUCT DEPARTMENTS</Text>
                  {selectedSummary ? (
                    <Text
                      style={styles.filterSelectedDeptHint}
                      numberOfLines={1}
                    >
                      {selectedSummary}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.filterAllRow}>
                  <TouchableOpacity
                    style={[
                      styles.filterAllItem,
                      isAllSelected && styles.filterGridItemSelected,
                    ]}
                    onPress={handleResetDraft}
                    activeOpacity={0.75}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="All Departments"
                    accessibilityState={{ selected: isAllSelected }}
                  >
                    <Text
                      style={[
                        styles.filterGridText,
                        isAllSelected && styles.filterGridTextSelected,
                      ]}
                    >
                      All Departments
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.filterGrid}>
                  {departmentList.map((dept) => {
                    const isSelected = isDepartmentSelected(
                      draftDepartments,
                      dept.value,
                    );

                    return (
                      <TouchableOpacity
                        key={dept.value}
                        style={[
                          styles.filterGridItem,
                          isSelected && styles.filterGridItemSelected,
                        ]}
                        onPress={() => handleToggleDepartment(dept.value)}
                        activeOpacity={0.75}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Department ${dept.label}`}
                        accessibilityState={{ selected: isSelected }}
                      >
                        <Text
                          style={[
                            styles.filterGridText,
                            isSelected && styles.filterGridTextSelected,
                          ]}
                          numberOfLines={2}
                          ellipsizeMode="tail"
                        >
                          {dept.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.filterModalActions}>
              <TouchableOpacity
                style={[
                  styles.filterResetAction,
                  isAllSelected && styles.filterResetActionDisabled,
                ]}
                onPress={handleResetDraft}
                disabled={isAllSelected}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Reset selected departments"
                accessibilityState={{ disabled: isAllSelected }}
              >
                <Text
                  style={[
                    styles.filterResetText,
                    isAllSelected && styles.filterResetTextDisabled,
                  ]}
                >
                  Reset
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.filterApplyAction}
                onPress={() => onApplyDepartments(draftDepartments)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Apply filters"
              >
                <Text style={styles.filterApplyText}>
                  {draftDepartments.length > 0
                    ? `Apply Filters (${draftDepartments.length})`
                    : "Apply Filters"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.inkAlpha40,
    justifyContent: "flex-end",
  },
  filterSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "85%",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  sheetHandleContainer: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 4,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate300,
  },
  filterSheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerTextCol: {
    flex: 1,
  },
  filterSheetTitle: {
    fontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: THEME.textPrimary,
  },
  filterSheetSubtitle: {
    fontFamily,
    fontSize: 13,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  filterSheetClose: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.slate50,
  },
  filterScrollView: {
    paddingHorizontal: 20,
  },
  filterScrollContent: {
    paddingVertical: 16,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterSectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  filterSectionLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: THEME.textMuted,
    letterSpacing: 0.8,
  },
  filterSelectedDeptHint: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: THEME.primary,
    maxWidth: "60%",
  },
  filterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  filterAllRow: {
    alignItems: "center",
    marginBottom: 8,
  },
  filterAllItem: {
    width: "48%",
    minHeight: 48,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.slate50,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  filterGridItem: {
    width: "31%",
    minHeight: 48,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: colors.slate50,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  filterGridItemSelected: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  filterGridText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: THEME.textPrimary,
    textAlign: "center",
  },
  filterGridTextSelected: {
    color: colors.white,
    fontWeight: "800",
  },
  filterModalActions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  filterResetAction: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  filterResetActionDisabled: {
    opacity: 0.55,
  },
  filterResetText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: THEME.textSecondary,
  },
  filterResetTextDisabled: {
    color: THEME.textMuted,
  },
  filterApplyAction: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: THEME.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  filterApplyText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
});
