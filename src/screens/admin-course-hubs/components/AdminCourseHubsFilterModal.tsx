import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { SMUCT_PROGRAM_DEPARTMENTS } from "@/data/programs";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

interface AdminCourseHubsFilterModalProps {
  isVisible: boolean;
  onClose: () => void;
  status: "ALL" | "ACTIVE" | "ARCHIVED";
  onStatusChange: (status: "ALL" | "ACTIVE" | "ARCHIVED") => void;
  department: string;
  onDepartmentChange: (dept: string) => void;
  availableDepartments: string[];
  totalActive: number;
  totalArchived: number;
  onReset: () => void;
}

export const AdminCourseHubsFilterModal: React.FC<
  AdminCourseHubsFilterModalProps
> = ({
  isVisible,
  onClose,
  status,
  onStatusChange,
  department,
  onDepartmentChange,
  availableDepartments,
  totalActive,
  totalArchived,
  onReset,
}) => {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const isFiltered = status !== "ALL" || (department && department !== "ALL");

  const departmentsList = React.useMemo(() => {
    const list = [...SMUCT_PROGRAM_DEPARTMENTS];
    if (availableDepartments && availableDepartments.length > 0) {
      availableDepartments.forEach((serverDept) => {
        const trimmed = serverDept.trim();
        if (!trimmed) return;
        const exists = list.some(
          (d) =>
            d.name.toLowerCase() === trimmed.toLowerCase() ||
            d.code.toLowerCase() === trimmed.toLowerCase(),
        );
        if (!exists) {
          list.push({
            code: trimmed,
            name: trimmed,
            faculty: "Other",
          });
        }
      });
    }
    return list;
  }, [availableDepartments]);

  return (
    <Modal
      visible={nativeVisible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close filter modal"
        />
        <View
          style={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom + 16, 28) },
          ]}
          accessibilityViewIsModal={true}
        >
          {/* Header Handle */}
          <View style={styles.handleBar} />

          {/* Title & Close Row */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleGroup}>
              <Text style={styles.headerTitle} accessibilityRole="header">
                Filter Course Hubs
              </Text>
              <Text style={styles.headerSubtitle}>
                Refine by status and academic department
              </Text>
            </View>

            {isFiltered && (
              <TouchableOpacity
                style={styles.resetButton}
                hitSlop={6}
                onPress={onReset}
                activeOpacity={0.7}
              >
                <Text style={styles.resetButtonText}>Reset</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.closeBtn}
              hitSlop={8}
              onPress={onClose}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Close filter"
            >
              <Feather name="x" size={18} color={colors.navyInk} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scrollBody}
            nestedScrollEnabled
          >
            {/* 1. Status Filter Section */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>COURSE STATUS</Text>
              <View style={styles.chipRow}>
                <TouchableOpacity
                  style={[
                    styles.chip,
                    status === "ALL" && styles.chipActive,
                  ]}
                  onPress={() => onStatusChange("ALL")}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: status === "ALL" }}
                  accessibilityLabel="All Classes"
                >
                  <Text
                    style={[
                      styles.chipText,
                      status === "ALL" && styles.chipTextActive,
                    ]}
                  >
                    All Classes
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.chip,
                    status === "ACTIVE" && styles.chipActive,
                  ]}
                  onPress={() => onStatusChange("ACTIVE")}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: status === "ACTIVE" }}
                  accessibilityLabel={`Active courses (${totalActive})`}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          status === "ACTIVE"
                            ? colors.white
                            : colors.semantic.emerald.solid,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      status === "ACTIVE" && styles.chipTextActive,
                    ]}
                  >
                    Active ({totalActive})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.chip,
                    status === "ARCHIVED" && styles.chipActive,
                  ]}
                  onPress={() => onStatusChange("ARCHIVED")}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: status === "ARCHIVED" }}
                  accessibilityLabel={`Archived courses (${totalArchived})`}
                >
                  <Feather
                    name="archive"
                    size={12}
                    color={
                      status === "ARCHIVED" ? colors.white : colors.slate500
                    }
                    style={{ marginRight: 5 }}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      status === "ARCHIVED" && styles.chipTextActive,
                    ]}
                  >
                    Archived ({totalArchived})
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. Department Filter Section */}
            <View style={styles.sectionBlock}>
              <Text style={styles.sectionLabel}>ACADEMIC DEPARTMENT</Text>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[
                    styles.chip,
                    (!department || department === "ALL") && styles.chipActive,
                  ]}
                  onPress={() => onDepartmentChange("ALL")}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: !department || department === "ALL" }}
                  accessibilityLabel="All Departments"
                >
                  <Text
                    style={[
                      styles.chipText,
                      (!department || department === "ALL") &&
                        styles.chipTextActive,
                    ]}
                  >
                    All Departments
                  </Text>
                </TouchableOpacity>

                {departmentsList.map((dept) => {
                  const isSelected =
                    department.trim().toLowerCase() ===
                      dept.name.toLowerCase() ||
                    department.trim().toUpperCase() === dept.code.toUpperCase();
                  return (
                    <TouchableOpacity
                      key={dept.code}
                      style={[styles.chip, isSelected && styles.chipActive]}
                      onPress={() =>
                        onDepartmentChange(isSelected ? "ALL" : dept.name)
                      }
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={dept.name}
                    >
                      <Ionicons
                        name="school-outline"
                        size={13}
                        color={isSelected ? colors.white : colors.slate500}
                        style={{ marginRight: 5 }}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}
                      >
                        {dept.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Apply Button */}
          <View style={styles.footerActionRow}>
            <Pressable
              style={({ pressed }) => [
                styles.applyButton,
                pressed && Platform.OS === "ios" && { opacity: 0.85 },
              ]}
              android_ripple={{ color: colors.whiteAlpha20, borderless: false }}
              onPress={onClose}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply Filters"
            >
              <Text style={styles.applyButtonText} maxFontSizeMultiplier={1.2}>
                Apply Filters
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.inkAlpha40,
    justifyContent: "flex-end",
  },
  sheetContent: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: colors.navyAlpha08,
    maxHeight: "80%",
    paddingTop: 12,
    paddingHorizontal: 20,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate300,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerTitleGroup: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: Platform.select({
      web: "'Bricolage Grotesque', sans-serif",
      android: "BricolageGrotesque_800ExtraBold",
      default: "BricolageGrotesque_800ExtraBold",
    }),
    fontSize: 20,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: Platform.select({
      web: "'Onest', sans-serif",
      android: "Onest_500Medium",
      default: "Onest_500Medium",
    }),
    fontSize: 13,
    color: colors.slate500,
    marginTop: 2,
    fontWeight: "500",
  },
  resetButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
  },
  resetButtonText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollBody: {
    maxHeight: 380,
  },
  sectionBlock: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.slate500,
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  chipActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  chipText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: colors.slate700,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  chipTextActive: {
    color: colors.white,
    fontWeight: "700",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  footerActionRow: {
    marginTop: 14,
    paddingTop: 10,
  },
  applyButton: {
    backgroundColor: colors.navyDeep,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    overflow: "hidden",
  },
  applyButtonText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: 0.2,
  },
});

