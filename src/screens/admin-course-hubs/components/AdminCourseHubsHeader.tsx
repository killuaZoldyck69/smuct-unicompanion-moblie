import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Feather, Ionicons } from "@expo/vector-icons";
import { getDepartmentShortName } from "@/data/programs";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

interface AdminCourseHubsHeaderProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onClearSearch: () => void;
  onOpenFilter: () => void;
  status: "ALL" | "ACTIVE" | "ARCHIVED";
  onStatusReset: () => void;
  department: string;
  onDepartmentReset: () => void;
}

export const AdminCourseHubsHeader: React.FC<AdminCourseHubsHeaderProps> = ({
  searchQuery,
  onSearchChange,
  onClearSearch,
  onOpenFilter,
  status,
  onStatusReset,
  department,
  onDepartmentReset,
}) => {
  const isStatusFiltered = status !== "ALL";
  const isDeptFiltered = Boolean(department && department !== "ALL");
  const filterCount = (isStatusFiltered ? 1 : 0) + (isDeptFiltered ? 1 : 0);

  return (
    <View style={styles.container}>
      {/* Background Soft Glow */}
      <View
        style={styles.decorativeLayer}
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.glowCircle} />
      </View>

      {/* 1. Top Row: Title Column + Illustration */}
      <View style={styles.topRow}>
        <View style={styles.titleColumn}>
          <Text style={styles.screenTitle}>Course Hubs</Text>
          <Text style={styles.screenSubtitle}>
            Search & audit all university course hubs
          </Text>
        </View>

        <View
          style={styles.illustrationWrap}
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Image
            source={require("@/assets/icons/student-benefits.png")}
            style={styles.headerIllustration}
            contentFit="contain"
            cachePolicy="memory-disk"
            accessible={false}
          />
        </View>
      </View>

      {/* 2. Search Box & Filter Row */}
      <View style={styles.searchFilterRow}>
        {/* Search Input Box */}
        <View style={styles.searchInputContainer}>
          <Feather
            name="search"
            size={18}
            color={colors.slate500}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search course name or code..."
            placeholderTextColor={colors.slate400}
            value={searchQuery}
            onChangeText={onSearchChange}
            maxLength={100}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="never"
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity
              style={styles.clearSearchBtn}
              onPress={onClearSearch}
              hitSlop={10}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear search text"
            >
              <Feather
                name="x"
                size={14}
                color={colors.slate500}
                importantForAccessibility="no"
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Option Button beside Search Box */}
        <TouchableOpacity
          style={[
            styles.filterTriggerBtn,
            filterCount > 0 && styles.filterTriggerBtnActive,
          ]}
          onPress={onOpenFilter}
          activeOpacity={0.8}
          accessibilityLabel={`Open course hub filters. ${filterCount} active`}
        >
          <Feather
            name="sliders"
            size={18}
            color={filterCount > 0 ? colors.white : colors.navyInk}
          />
          {filterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* 3. Active Filter Pills (Dismissible shortcuts) */}
      {(isStatusFiltered || isDeptFiltered) && (
        <View style={styles.activePillsRow}>
          {isStatusFiltered && (
            <TouchableOpacity
              style={styles.activePill}
              onPress={onStatusReset}
              activeOpacity={0.7}
            >
              <Text style={styles.activePillText}>
                Status: {status === "ACTIVE" ? "Active" : "Archived"}
              </Text>
              <Feather
                name="x"
                size={12}
                color={colors.semantic.blue.accent}
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          )}

          {isDeptFiltered && (
            <TouchableOpacity
              style={styles.activePill}
              onPress={onDepartmentReset}
              activeOpacity={0.7}
            >
              <Ionicons
                name="school"
                size={11}
                color={colors.semantic.blue.accent}
                style={{ marginRight: 3 }}
              />
              <Text style={styles.activePillText}>
                {getDepartmentShortName(department) || department}
              </Text>
              <Feather
                name="x"
                size={12}
                color={colors.semantic.blue.accent}
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    position: "relative",
    overflow: "hidden",
    backgroundColor: colors.homeBackground,
  },
  decorativeLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowCircle: {
    position: "absolute",
    top: -40,
    right: -10,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.semantic.blue.alpha06,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  titleColumn: {
    flex: 1,
    paddingTop: 4,
    marginRight: 8,
  },
  illustrationWrap: {
    width: 105,
    height: 68,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -4,
  },
  headerIllustration: {
    width: 125,
    height: 80,
    opacity: 0.95,
  },
  screenTitle: {
    fontFamily: Platform.select({
      web: "'Bricolage Grotesque', sans-serif",
      android: "BricolageGrotesque_800ExtraBold",
      default: "BricolageGrotesque_800ExtraBold",
    }),
    fontSize: 24,
    fontWeight: "800",
    color: colors.navyDeep,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  screenSubtitle: {
    fontFamily: Platform.select({
      web: "'Onest', sans-serif",
      android: "Onest_500Medium",
      default: "Onest_500Medium",
    }),
    fontSize: 13,
    color: colors.slate500,
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  searchFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily,
    fontSize: 14,
    color: colors.navyInk,
    paddingVertical: 0,
  },
  clearSearchBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  filterTriggerBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  filterTriggerBtnActive: {
    backgroundColor: colors.navyDeep,
    borderColor: colors.navyDeep,
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.semantic.red.solid,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
  filterBadgeText: {
    fontFamily,
    fontSize: 9,
    fontWeight: "800",
    color: colors.white,
  },
  activePillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.blue.tint,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
  },
  activePillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
  },
});
