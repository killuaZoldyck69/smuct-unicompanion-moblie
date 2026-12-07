import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  COMPLAINT_CATEGORIES,
  type ComplaintCategory,
} from "@/features/complaints/complaint-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import { COMPLAINT_THEME } from "../constants";

type CategoryMeta = {
  description: string;
  icon: React.ComponentProps<typeof Feather>["name"];
};

const CATEGORY_METADATA: Record<ComplaintCategory, CategoryMeta> = {
  Facilities: {
    description: "Campus maintenance, classrooms & physical spaces",
    icon: "tool",
  },
  Academic: {
    description: "Courses, examinations, grading & scheduling",
    icon: "book-open",
  },
  Hostel: {
    description: "Accommodation, dormitory & residential affairs",
    icon: "home",
  },
  "IT Support": {
    description: "Lab PCs, network, portal & campus technology",
    icon: "monitor",
  },
  Administrative: {
    description: "Accounts, admissions, registrar & official campus offices",
    icon: "briefcase",
  },
  Other: {
    description: "General campus concerns & inquiries",
    icon: "help-circle",
  },
};

export const COMPLAINT_CATEGORY_OPTIONS = [
  {
    key: "ALL" as const,
    label: "All Categories",
    description: "Display all submitted campus grievances",
    icon: "layers" as const,
  },
  ...COMPLAINT_CATEGORIES.map((category) => ({
    key: category,
    label: category,
    description: CATEGORY_METADATA[category].description,
    icon: CATEGORY_METADATA[category].icon,
  })),
] as const;

export interface ComplaintFilterModalProps {
  visible: boolean;
  onClose: () => void;
  selectedCategory: string;
  onApplyCategory: (category: string) => void;
  categoryCounts?: Record<string, number>;
}

export const ComplaintFilterModal = React.memo(function ComplaintFilterModal({
  visible,
  onClose,
  selectedCategory,
  onApplyCategory,
  categoryCounts = {},
}: ComplaintFilterModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useModalStatusBar(visible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);

  const [tempCategory, setTempCategory] = useState<string>(
    selectedCategory || "ALL",
  );

  useEffect(() => {
    if (visible) {
      setTempCategory(selectedCategory || "ALL");
    }
  }, [visible, selectedCategory]);

  const handleSelectOption = (catKey: string) => {
    setTempCategory(catKey);
  };

  const handleApply = () => {
    onApplyCategory(tempCategory);
    onClose();
  };

  const handleReset = () => {
    setTempCategory("ALL");
  };

  const isResetDisabled = tempCategory === "ALL";
  const bottomPadding =
    Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 10 : 4);
  const maxSheetHeight = Math.max(
    240,
    Math.min(windowHeight - insets.top - 20, 620),
  );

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
      <View
        style={[
          styles.backdrop,
          { paddingTop: Math.max(insets.top, 16) },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View
          style={[
            styles.sheetContainer,
            {
              maxHeight: maxSheetHeight,
              paddingBottom: bottomPadding,
              paddingLeft: Math.max(insets.left, 20),
              paddingRight: Math.max(insets.right, 20),
            },
          ]}
        >
          <View style={styles.dragHandle} />

          <View style={styles.header}>
            <View style={styles.headerTextCol}>
              <Text style={styles.title}>Filter by Category</Text>
              <Text style={styles.subtitle}>
                Narrow grievances by campus department
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleReset}
              disabled={isResetDisabled}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[
                styles.resetButton,
                isResetDisabled && styles.resetButtonDisabled,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ disabled: isResetDisabled }}
              accessibilityLabel="Reset category selection to all"
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.resetButtonText,
                  isResetDisabled && styles.resetButtonTextDisabled,
                ]}
              >
                Reset
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Complaint categories"
              style={styles.scrollContent}
            >
              {COMPLAINT_CATEGORY_OPTIONS.map((item) => {
                const isSelected = tempCategory === item.key;
                const count = categoryCounts[item.key];
                const accessibilityLabel =
                  count !== undefined
                    ? `${item.label} category filter, ${count} complaints`
                    : `${item.label} category filter`;

                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.categoryCard,
                      isSelected && styles.categoryCardSelected,
                    ]}
                    onPress={() => handleSelectOption(item.key)}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={accessibilityLabel}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        isSelected && styles.iconCircleSelected,
                      ]}
                    >
                      <Feather
                        name={item.icon}
                        size={18}
                        color={
                          isSelected
                            ? COMPLAINT_THEME.white
                            : COMPLAINT_THEME.navyDeep
                        }
                      />
                    </View>

                    <View style={styles.categoryInfoCol}>
                      <View style={styles.categoryNameRow}>
                        <Text
                          style={[
                            styles.categoryName,
                            isSelected && styles.categoryNameSelected,
                          ]}
                        >
                          {item.label}
                        </Text>
                        {count !== undefined && (
                          <View
                            style={[
                              styles.countBadge,
                              isSelected && styles.countBadgeSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.countBadgeText,
                                isSelected && styles.countBadgeTextSelected,
                              ]}
                            >
                              {count}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.categoryDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInnerDot} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel category selection"
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={handleApply}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply category filter"
            >
              <Text style={styles.applyBtnText}>Apply Filter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.scrim,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: COMPLAINT_THEME.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
    ...COMPLAINT_THEME.heroShadow,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COMPLAINT_THEME.borderStrong,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COMPLAINT_THEME.surfaceMuted,
  },
  headerTextCol: {
    flex: 1,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    color: COMPLAINT_THEME.textMuted,
    marginTop: 2,
    fontWeight: "500",
  },
  resetButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
  },
  resetButtonDisabled: {
    opacity: 0.5,
  },
  resetButtonText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  resetButtonTextDisabled: {
    color: COMPLAINT_THEME.textMuted,
  },
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
    marginVertical: 12,
  },
  scrollContent: {
    gap: 8,
  },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COMPLAINT_THEME.borderInput,
  },
  categoryCardSelected: {
    backgroundColor: COMPLAINT_THEME.statusAccepted.surface,
    borderColor: COMPLAINT_THEME.navyDeep,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COMPLAINT_THEME.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
    marginRight: 12,
  },
  iconCircleSelected: {
    backgroundColor: COMPLAINT_THEME.navyDeep,
    borderColor: COMPLAINT_THEME.navyDeep,
  },
  categoryInfoCol: {
    flex: 1,
    marginRight: 8,
  },
  categoryNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryName: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  categoryNameSelected: {
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
  },
  countBadge: {
    backgroundColor: COMPLAINT_THEME.borderInput,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  countBadgeSelected: {
    backgroundColor: COMPLAINT_THEME.statusAccepted.border,
  },
  countBadgeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
  },
  countBadgeTextSelected: {
    color: COMPLAINT_THEME.statusAccepted.text,
  },
  categoryDesc: {
    fontFamily,
    fontSize: 11.5,
    color: COMPLAINT_THEME.textMuted,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COMPLAINT_THEME.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleSelected: {
    borderColor: COMPLAINT_THEME.navyDeep,
  },
  radioInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COMPLAINT_THEME.navyDeep,
  },
  actionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COMPLAINT_THEME.surfaceMuted,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: COMPLAINT_THEME.textPrimary,
  },
  applyBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.navyDeep,
    alignItems: "center",
    justifyContent: "center",
    ...COMPLAINT_THEME.shadow,
  },
  applyBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
  },
});
