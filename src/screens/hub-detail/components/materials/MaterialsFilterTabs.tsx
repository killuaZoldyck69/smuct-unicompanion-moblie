import React from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MaterialSectionTab } from "./types";
import { fontFamily } from "@/theme/typography";

interface MaterialsFilterTabsProps {
  activeTab: MaterialSectionTab;
  onTabChange: (tab: MaterialSectionTab) => void;
}

export const MaterialsFilterTabs: React.FC<MaterialsFilterTabsProps> = React.memo(
  ({ activeTab, onTabChange }) => {
    return (
      <View style={styles.container}>
        <View style={styles.tabsTrack} accessibilityRole="tablist">
          {/* Tab 1: Course Material */}
          <Pressable
            style={({ pressed }) => [
              styles.tabBtn,
              activeTab === "OFFICIAL" && styles.tabBtnActive,
              pressed && Platform.OS === "ios" && { opacity: 0.8 },
            ]}
            android_ripple={{ color: colors.navyAlpha08, borderless: false }}
            onPress={() => onTabChange("OFFICIAL")}
            accessible={true}
            accessibilityRole="tab"
            accessibilityLabel="Course Material tab"
            accessibilityState={{ selected: activeTab === "OFFICIAL" }}
          >
            <Feather
              name="book-open"
              size={14}
              color={activeTab === "OFFICIAL" ? colors.navyInk : colors.slate500}
              style={{ marginRight: 6 }}
              importantForAccessibility="no"
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "OFFICIAL" && styles.tabTextActive,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              Course Material
            </Text>
          </Pressable>

          {/* Tab 2: Student Resources */}
          <Pressable
            style={({ pressed }) => [
              styles.tabBtn,
              activeTab === "STUDENT_NOTES" && styles.tabBtnActive,
              pressed && Platform.OS === "ios" && { opacity: 0.8 },
            ]}
            android_ripple={{ color: colors.navyAlpha08, borderless: false }}
            onPress={() => onTabChange("STUDENT_NOTES")}
            accessible={true}
            accessibilityRole="tab"
            accessibilityLabel="Student Resources tab"
            accessibilityState={{ selected: activeTab === "STUDENT_NOTES" }}
          >
            <Feather
              name="users"
              size={14}
              color={activeTab === "STUDENT_NOTES" ? colors.navyInk : colors.slate500}
              style={{ marginRight: 6 }}
              importantForAccessibility="no"
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "STUDENT_NOTES" && styles.tabTextActive,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
            >
              Student Resources
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  tabsTrack: {
    flexDirection: "row",
    backgroundColor: colors.slate100,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.navyAlpha05,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 11,
    overflow: "hidden",
  },
  tabBtnActive: {
    backgroundColor: colors.white,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  tabText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  tabTextActive: {
    color: colors.navyInk,
    fontWeight: "800",
  },
});
