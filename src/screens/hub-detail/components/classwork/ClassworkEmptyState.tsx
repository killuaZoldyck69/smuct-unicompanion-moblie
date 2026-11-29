import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

interface ClassworkEmptyStateProps {
  canManage: boolean;
  onCreatePress: () => void;
}

export const ClassworkEmptyState: React.FC<ClassworkEmptyStateProps> = React.memo(
  ({ canManage, onCreatePress }) => {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconBox}>
          <Feather name="book-open" size={32} color={colors.slate400} />
        </View>
        <Text style={styles.emptyTitle}>No Classwork Assigned</Text>
        <Text style={styles.emptySubtitle}>
          {canManage
            ? "Publish assignments, schedule CT quizzes, or setup presentation milestones for students."
            : "Assignments, CT quizzes, and presentations will appear here once assigned by faculty."}
        </Text>
        {canManage && (
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={onCreatePress}
            activeOpacity={0.85}
          >
            <Feather
              name="plus"
              size={16}
              color={colors.white}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionText}>Create Classwork</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }
);

ClassworkEmptyState.displayName = "ClassworkEmptyState";

const styles = StyleSheet.create({
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  emptyActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.navyInk,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  emptyActionText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
  },
});
