import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatReviewDateSafe, getReviewQuestionLabel } from "./reviews-logic";
import { BENTO, fontFamily, RATING_LABELS, ReviewItem } from "./types";

interface MyReviewCardProps {
  myReview: ReviewItem;
  reviewQuestions?: string[];
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

export const MyReviewCard: React.FC<MyReviewCardProps> = React.memo(
  ({
    myReview,
    reviewQuestions,
    canEdit = true,
    canDelete = true,
    onEdit,
    onDelete,
  }) => {
    const formattedDate = formatReviewDateSafe(
      myReview.updatedAt || myReview.createdAt,
    );

    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Feather
                name="user-check"
                size={12}
                color={colors.semantic.indigo.deep}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.badgeText}>Your Review</Text>
            </View>
            <View style={styles.privacyPill}>
              <Feather
                name="lock"
                size={10}
                color={colors.slate500}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.privacyText}>
                Visible to you • Anonymous to teacher & peers
              </Text>
            </View>
          </View>

          {canDelete && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.actionIconButton, styles.deleteIconButton]}
                onPress={onDelete}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Delete Review"
              >
                <Feather
                  name="trash-2"
                  size={14}
                  color={colors.semantic.red.solid}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.ratingRow}>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Ionicons
                key={s}
                name="star"
                size={16}
                color={
                  s <= myReview.rating
                    ? colors.semantic.amber.solid
                    : colors.slate200
                }
              />
            ))}
          </View>
          <Text style={styles.ratingLabel}>
            {RATING_LABELS[myReview.rating] || `${myReview.rating} Stars`}
          </Text>
        </View>

        {myReview.comment ? (
          <Text style={styles.comment}>{myReview.comment}</Text>
        ) : null}

        {myReview.answers && typeof myReview.answers === "object" && (
          <View style={styles.answersBox}>
            {Object.entries(myReview.answers).map(([key, a], idx) => {
              if (a === null || a === undefined || String(a).trim() === "")
                return null;
              const questionText = getReviewQuestionLabel(
                key,
                idx,
                reviewQuestions,
              );
              return (
                <View key={key || idx}>
                  <Text style={styles.answerQuestion}>{questionText}</Text>
                  <Text style={styles.answerText}>{String(a)}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.timestamp}>
            {formattedDate
              ? `${myReview.updatedAt ? "Updated" : "Submitted"} ${formattedDate}`
              : ""}
          </Text>
          {canEdit && (
            <TouchableOpacity
              onPress={onEdit}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Edit feedback"
            >
              <Text style={styles.editLinkText}>Edit feedback</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 18,
    borderWidth: 1.5,
    borderColor: colors.semantic.indigo.border,
    ...BENTO.shadow,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  badgeRow: {
    flex: 1,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.indigo.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.indigo.deep,
  },
  privacyPill: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  privacyText: {
    fontFamily,
    fontSize: 10,
    color: colors.slate500,
    fontWeight: "500",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 8,
  },
  actionIconButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteIconButton: {
    backgroundColor: colors.semantic.red.softBorder,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  starsRow: {
    flexDirection: "row",
    gap: 2,
  },
  ratingLabel: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.navyInk,
  },
  comment: {
    fontFamily,
    fontSize: 13,
    color: colors.slate700,
    lineHeight: 20,
    marginBottom: 12,
  },
  answersBox: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  answerQuestion: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    marginBottom: 2,
  },
  answerText: {
    fontFamily,
    fontSize: 12,
    color: colors.navyInk,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    paddingTop: 10,
  },
  timestamp: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    fontWeight: "500",
  },
  editLinkText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.indigo.solid,
  },
});
