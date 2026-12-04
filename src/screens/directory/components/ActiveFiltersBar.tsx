import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { getDepartmentShortName } from "@/data/programs";
import { colors } from "@/theme/colors";
import { THEME, fontFamily } from "../constants";

interface ActiveFiltersBarProps {
  selectedDepartments: string[];
  onRemoveDepartment: (dept: string) => void;
  onClearAll: () => void;
}

export const ActiveFiltersBar = React.memo(
  ({
    selectedDepartments,
    onRemoveDepartment,
    onClearAll,
  }: ActiveFiltersBarProps) => {
    if (selectedDepartments.length === 0) {
      return null;
    }

    return (
      <View style={styles.activeFilterRow}>
        {selectedDepartments.map((dept) => {
          const label = getDepartmentShortName(dept) || dept;
          return (
            <View key={dept} style={styles.activeFilterPill}>
              <Feather
                name="filter"
                size={12}
                color={THEME.primary}
                style={styles.filterIcon}
              />
              <Text style={styles.activeFilterText}>{label}</Text>
              <TouchableOpacity
                onPress={() => onRemoveDepartment(dept)}
                style={styles.activeFilterRemoveBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${label} department filter`}
                hitSlop={{ top: 12, bottom: 12, left: 10, right: 12 }}
              >
                <Feather name="x" size={13} color={THEME.textSecondary} />
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity
          onPress={onClearAll}
          style={styles.clearAllFiltersBtn}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Clear all filters"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.clearAllFiltersText}>Clear all</Text>
        </TouchableOpacity>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  activeFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexWrap: "wrap",
    gap: 8,
  },
  activeFilterPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate100,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  filterIcon: {
    marginRight: 5,
  },
  activeFilterText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: THEME.textPrimary,
    marginRight: 6,
  },
  activeFilterRemoveBtn: {
    padding: 2,
  },
  clearAllFiltersBtn: {
    minHeight: 32,
    paddingVertical: 4,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  clearAllFiltersText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: THEME.primary,
  },
});
