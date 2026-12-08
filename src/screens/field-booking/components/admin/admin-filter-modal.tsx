import React, { memo, useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { FIELD_THEME } from "../../constants";

export type FilterStatus = "PENDING" | "ALL" | "APPROVED" | "REJECTED";

interface AdminFilterModalProps {
  visible: boolean;
  onClose: () => void;
  activeFilter: FilterStatus;
  onApplyFilter: (status: FilterStatus) => void;
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
}

interface FilterOptionConfig {
  key: FilterStatus;
  label: string;
  subtitle: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  bgColor: string;
}

const FILTER_OPTIONS: FilterOptionConfig[] = [
  {
    key: "PENDING",
    label: "Pending Requests",
    subtitle: "Waiting for admin review & approval",
    icon: "clock",
    color: FIELD_THEME.amber,
    bgColor: FIELD_THEME.amberBg,
  },
  {
    key: "ALL",
    label: "All Requests",
    subtitle: "View all reservation records",
    icon: "layers",
    color: FIELD_THEME.navy,
    bgColor: FIELD_THEME.slateSubtle,
  },
  {
    key: "APPROVED",
    label: "Approved Bookings",
    subtitle: "Active & live on public schedule",
    icon: "check-circle",
    color: FIELD_THEME.emerald,
    bgColor: FIELD_THEME.emeraldBg,
  },
  {
    key: "REJECTED",
    label: "Rejected Requests",
    subtitle: "Declined reservation requests",
    icon: "x-circle",
    color: FIELD_THEME.rose,
    bgColor: FIELD_THEME.roseBg,
  },
];

function formatFilterCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export const AdminFilterModal = memo(function AdminFilterModal({
  visible,
  onClose,
  activeFilter,
  onApplyFilter,
  counts,
}: AdminFilterModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  useModalStatusBar(visible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);

  const [tempFilter, setTempFilter] = useState<FilterStatus>(activeFilter);

  useEffect(() => {
    if (visible) {
      setTempFilter(activeFilter);
    }
  }, [visible, activeFilter]);

  const handleApply = () => {
    onApplyFilter(tempFilter);
    onClose();
  };

  const handleReset = () => {
    setTempFilter("ALL");
    onApplyFilter("ALL");
    onClose();
  };

  const bottomPadding =
    Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 4 : 0);
  const maxSheetHeight = Math.min(
    Math.max(240, windowHeight - insets.top - 24),
    560,
  );

  return (
    <Modal
      visible={syncedVisible}
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop} accessibilityViewIsModal={true}>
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
            },
          ]}
        >
          <View style={styles.dragHandle} accessible={false} />

          <View style={styles.header}>
            <View style={styles.headerTitleCol}>
              <Text style={styles.title} accessibilityRole="header">
                Filter Requests
              </Text>
              <Text style={styles.subtitle}>
                Filter field bookings by review status
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close filter modal"
              activeOpacity={0.7}
            >
              <Feather name="x" size={18} color={FIELD_THEME.navy} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.optionsList}
            contentContainerStyle={styles.optionsListContent}
            showsVerticalScrollIndicator={false}
          >
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Filter by booking status"
              style={styles.radioGroup}
            >
              {FILTER_OPTIONS.map((opt) => {
                const isSelected = tempFilter === opt.key;
                const count =
                  opt.key === "PENDING"
                    ? counts.pending
                    : opt.key === "APPROVED"
                      ? counts.approved
                      : opt.key === "REJECTED"
                        ? counts.rejected
                        : counts.all;

                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setTempFilter(opt.key)}
                    style={[
                      styles.optionRow,
                      isSelected && styles.optionRowSelected,
                    ]}
                    activeOpacity={0.75}
                    accessible={true}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={`${opt.label}, ${count} ${count === 1 ? "request" : "requests"}`}
                    accessibilityHint={opt.subtitle}
                  >
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: isSelected ? opt.color : opt.bgColor },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={17}
                        color={isSelected ? FIELD_THEME.white : opt.color}
                      />
                    </View>

                    <View style={styles.optionTextCol}>
                      <View style={styles.labelRow}>
                        <Text
                          style={[
                            styles.optionLabel,
                            isSelected && styles.optionLabelSelected,
                          ]}
                        >
                          {opt.label}
                        </Text>
                        <View
                          style={[
                            styles.countBadge,
                            isSelected
                              ? styles.countBadgeSelected
                              : { backgroundColor: opt.bgColor },
                          ]}
                        >
                          <Text
                            style={[
                              styles.countBadgeText,
                              isSelected
                                ? styles.countBadgeTextSelected
                                : { color: opt.color },
                            ]}
                          >
                            {formatFilterCount(count)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
                    </View>

                    <View
                      style={[
                        styles.radioCircle,
                        isSelected && styles.radioCircleSelected,
                      ]}
                    >
                      {isSelected && (
                        <Feather
                          name="check"
                          size={13}
                          color={FIELD_THEME.white}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity
              onPress={handleReset}
              style={styles.resetBtn}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reset all filters"
            >
              <Text style={styles.resetBtnText}>Reset to All</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              style={styles.applyBtn}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply filter"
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
    backgroundColor: FIELD_THEME.scrim,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: FIELD_THEME.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    paddingHorizontal: 20,
    paddingTop: 10,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: FIELD_THEME.slateBorder,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.dividerSubtle,
  },
  headerTitleCol: {
    flex: 1,
    paddingRight: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    color: FIELD_THEME.slate,
    marginTop: 2,
    fontWeight: "500",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsList: {
    flexShrink: 1,
    marginTop: 8,
  },
  optionsListContent: {
    flexGrow: 0,
    paddingVertical: 6,
  },
  radioGroup: {
    gap: 8,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.canvas,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: FIELD_THEME.border,
  },
  optionRowSelected: {
    backgroundColor: FIELD_THEME.selectedRowBg,
    borderColor: FIELD_THEME.navy,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionTextCol: {
    flex: 1,
  },
  labelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  optionLabel: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  optionLabelSelected: {
    color: FIELD_THEME.navy,
    fontWeight: "800",
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 8,
  },
  countBadgeSelected: {
    backgroundColor: FIELD_THEME.navy,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  countBadgeTextSelected: {
    color: FIELD_THEME.white,
  },
  optionSubtitle: {
    fontSize: 11.5,
    color: FIELD_THEME.slate,
    marginTop: 2,
    fontWeight: "500",
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: FIELD_THEME.slateBorder,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  radioCircleSelected: {
    backgroundColor: FIELD_THEME.navy,
    borderColor: FIELD_THEME.navy,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.dividerSubtle,
  },
  resetBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.navySecondary,
  },
  applyBtn: {
    flex: 2,
    minHeight: 44,
    backgroundColor: FIELD_THEME.navy,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
