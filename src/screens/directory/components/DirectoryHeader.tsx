import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MAX_DIRECTORY_SEARCH_LENGTH } from "@/features/directory/directory-logic";
import { THEME, fontFamily, titleFontFamily } from "../constants";

interface DirectoryHeaderProps {
  searchQuery: string;
  debouncedSearch: string;
  onSearchChange: (text: string) => void;
  onClearSearch: () => void;
  onOpenFilter: () => void;
  selectedDepartmentCount?: number;
  totalCount?: number;
}

export const DirectoryHeader = React.memo(
  ({
    searchQuery,
    debouncedSearch,
    onSearchChange,
    onClearSearch,
    onOpenFilter,
    selectedDepartmentCount = 0,
    totalCount,
  }: DirectoryHeaderProps) => {
    const hasActiveFilters = selectedDepartmentCount > 0;

    return (
      <View style={styles.header}>
        <View style={styles.headerTitlesContainer}>
          <View style={styles.titleRow}>
            <Text style={styles.screenTitle}>Faculty Directory</Text>
            {typeof totalCount === "number" && totalCount > 0 ? (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText} maxFontSizeMultiplier={1.1}>
                  {totalCount}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.screenSubtitle}>
            Find and connect with professors at SMUCT
          </Text>
        </View>

        <View style={styles.searchBarContainer}>
          <Feather
            name="search"
            size={19}
            color={THEME.textMuted}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, ID, or email..."
            placeholderTextColor={THEME.textMuted}
            value={searchQuery}
            onChangeText={onSearchChange}
            maxLength={MAX_DIRECTORY_SEARCH_LENGTH}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            accessible={true}
            accessibilityLabel="Search faculty members by name, teacher ID, or email"
          />

          {searchQuery !== debouncedSearch ? (
            <ActivityIndicator
              size="small"
              color={THEME.primary}
              style={styles.searchSpinner}
            />
          ) : searchQuery.length > 0 ? (
            <TouchableOpacity
              onPress={onClearSearch}
              style={styles.clearSearchBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search text"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={17} color={THEME.textMuted} />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={onOpenFilter}
            style={[
              styles.slidersButton,
              hasActiveFilters && styles.slidersButtonActive,
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              hasActiveFilters
                ? `Filter faculty by department (${selectedDepartmentCount} selected)`
                : "Filter faculty by department"
            }
            activeOpacity={0.75}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Feather
              name="sliders"
              size={18}
              color={hasActiveFilters ? THEME.primary : THEME.textSecondary}
            />
            {hasActiveFilters ? (
              <View style={styles.filterCountPill}>
                <Text
                  style={styles.filterCountPillText}
                  maxFontSizeMultiplier={1.1}
                >
                  {selectedDepartmentCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerTitlesContainer: {
    alignItems: "flex-start",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: THEME.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  countBadge: {
    backgroundColor: THEME.primaryBg,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
  },
  countBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: THEME.primary,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: THEME.textSecondary,
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.inputBg,
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 52,
    marginTop: 14,
    borderWidth: 1,
    borderColor: THEME.inputBorder,
    shadowColor: colors.slate500,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontFamily,
    fontSize: 15,
    color: THEME.textPrimary,
    fontWeight: "500",
  },
  searchSpinner: {
    marginRight: 6,
  },
  clearSearchBtn: {
    padding: 6,
    marginRight: 2,
  },
  slidersButton: {
    padding: 8,
    marginLeft: 4,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    position: "relative",
  },
  slidersButtonActive: {
    backgroundColor: THEME.primaryBg,
  },
  filterCountPill: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: THEME.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  filterCountPillText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.white,
  },
});
