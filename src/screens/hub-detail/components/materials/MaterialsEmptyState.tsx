import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { MaterialSectionTab } from "./types";
import { fontFamily, titleFontFamily } from "@/theme/typography";

interface MaterialsEmptyStateProps {
  activeTab: MaterialSectionTab;
  canManage: boolean;
  onUploadPress: () => void;
  onSwitchToStudentNotes?: () => void;
  readOnly?: boolean;
}

export const MaterialsEmptyState: React.FC<MaterialsEmptyStateProps> = React.memo(
  ({ activeTab, canManage, onUploadPress, onSwitchToStudentNotes, readOnly = false }) => {
    const isOfficial = activeTab === "OFFICIAL";
    // If readOnly (e.g. Administrator), cannot upload
    const canUpload = readOnly ? false : isOfficial ? canManage : true;

    return (
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <Feather
            name={isOfficial ? "book-open" : "users"}
            size={28}
            color={
              isOfficial
                ? colors.semantic.blue.accent
                : colors.semantic.emerald.darker
            }
            importantForAccessibility="no"
          />
        </View>

        <Text style={styles.title}>
          {isOfficial ? "No Course Materials Yet" : "No Student Resources Yet"}
        </Text>

        <Text style={styles.subtitle}>
          {isOfficial
            ? "Teachers and CRs will post official syllabus, lecture slides, and course files here."
            : "Share lecture summaries, handwritten notes, reference materials, or solved questions with classmates."}
        </Text>

        {canUpload ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: isOfficial
                  ? colors.navyInk
                  : colors.semantic.emerald.darker,
              },
            ]}
            onPress={onUploadPress}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={isOfficial ? "Upload Course Material" : "Share Student Resource"}
          >
            <Feather
              name={isOfficial ? "upload-cloud" : "plus"}
              size={15}
              color={colors.white}
              style={{ marginRight: 6 }}
              importantForAccessibility="no"
            />
            <Text style={styles.actionBtnText}>
              {isOfficial ? "Upload Course Material" : "Share Student Resource"}
            </Text>
          </TouchableOpacity>
        ) : (
          !readOnly &&
          onSwitchToStudentNotes && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { backgroundColor: colors.semantic.emerald.darker },
              ]}
              onPress={onSwitchToStudentNotes}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Share Study Notes in Student Resources"
            >
              <Feather
                name="plus"
                size={15}
                color={colors.white}
                style={{ marginRight: 6 }}
                importantForAccessibility="no"
              />
              <Text style={styles.actionBtnText}>
                Share in Student Resources
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 40,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 16.5,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  actionBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
