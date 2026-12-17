import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "./types";

interface ReviewPromptCardProps {
  isReviewOpen: boolean;
  onOpenCreate: () => void;
}

export const ReviewPromptCard: React.FC<ReviewPromptCardProps> = React.memo(
  ({ isReviewOpen, onOpenCreate }) => {
    if (isReviewOpen) {
      return (
        <View style={styles.promptCard}>
          <View style={styles.promptIconBox}>
            <Ionicons
              name="star"
              size={20}
              color={colors.semantic.amber.solid}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.promptTitle}>Share Your Course Evaluation</Text>
            <Text style={styles.promptSubtitle}>
              Your anonymous evaluation directly supports faculty improvement and course quality.
            </Text>
            <TouchableOpacity
              style={styles.submitReviewBtn}
              onPress={onOpenCreate}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Write anonymous review"
            >
              <Feather
                name="edit-3"
                size={15}
                color={colors.white}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.submitReviewBtnText}>Write Anonymous Review</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.closedCard}>
        <Feather
          name="lock"
          size={16}
          color={colors.slate500}
          style={{ marginRight: 10 }}
        />
        <Text style={styles.closedCardText}>
          Course evaluations are currently closed by the course instructor.
        </Text>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  promptCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    ...BENTO.shadow,
  },
  promptIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.semantic.amber.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  promptTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 4,
  },
  promptSubtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    lineHeight: 17,
    marginBottom: 12,
  },
  submitReviewBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  submitReviewBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
  },
  closedCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate100,
    borderRadius: 10,
    padding: 14,
  },
  closedCardText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    fontWeight: "500",
  },
});
