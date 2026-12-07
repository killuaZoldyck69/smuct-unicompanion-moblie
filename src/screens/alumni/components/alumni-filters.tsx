import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getDepartmentFullName } from "@/data/programs";
import { ALUMNI_SEARCH_MAX_LENGTH } from "@/features/alumni/alumni-logic";
import { BENTO, fontFamily } from "../constants";

interface AlumniFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedDepartment: string | null;
  onClearDepartment: () => void;
  onOpenFilterModal: () => void;
}

export const AlumniFilters: React.FC<AlumniFiltersProps> = React.memo(
  ({
    searchQuery,
    onSearchChange,
    selectedDepartment,
    onClearDepartment,
    onOpenFilterModal,
  }) => {
    const isFilterActive = selectedDepartment !== null;
    const deptFullName = selectedDepartment
      ? getDepartmentFullName(selectedDepartment)
      : "";
    const displayLabel = deptFullName
      ? `${selectedDepartment} (${deptFullName})`
      : selectedDepartment || "";

    return (
      <View style={styles.container}>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Feather
              name="search"
              size={16}
              color={BENTO.placeholder}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, company, or skill"
              placeholderTextColor={BENTO.placeholder}
              value={searchQuery}
              onChangeText={onSearchChange}
              maxLength={ALUMNI_SEARCH_MAX_LENGTH}
              accessible={true}
              accessibilityLabel="Search alumni by name, company, or skill"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => onSearchChange("")}
                style={styles.clearSearchBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear search text"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x" size={14} color={BENTO.placeholder} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterBtn,
              isFilterActive && styles.filterBtnActive,
            ]}
            onPress={onOpenFilterModal}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Filter alumni by department. Currently ${selectedDepartment || "All"}`}
          >
            <Feather
              name="filter"
              size={18}
              color={isFilterActive ? BENTO.white : BENTO.navy}
            />
            {isFilterActive && <View style={styles.activeDot} />}
          </TouchableOpacity>
        </View>

        {isFilterActive && (
          <View style={styles.activeFiltersRow}>
            <View style={styles.activeDeptChip}>
              <Text style={styles.activeDeptChipText} numberOfLines={1}>
                Department: {displayLabel}
              </Text>
              <TouchableOpacity
                onPress={onClearDepartment}
                style={styles.clearDeptBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear department filter"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather name="x" size={12} color={BENTO.white} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: BENTO.canvas,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 8,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: BENTO.border,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: BENTO.navy,
    fontFamily,
    padding: 0,
  },
  clearSearchBtn: {
    padding: 4,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: BENTO.card,
    borderWidth: 1,
    borderColor: BENTO.border,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  filterBtnActive: {
    backgroundColor: BENTO.navy,
    borderColor: BENTO.navy,
  },
  activeDot: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: BENTO.indigoAccent,
    borderWidth: 1,
    borderColor: BENTO.white,
  },
  activeFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  activeDeptChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.navy,
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  activeDeptChipText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BENTO.white,
    marginRight: 6,
    flexShrink: 1,
  },
  clearDeptBtn: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BENTO.whiteAlpha25,
    alignItems: "center",
    justifyContent: "center",
  },
});
