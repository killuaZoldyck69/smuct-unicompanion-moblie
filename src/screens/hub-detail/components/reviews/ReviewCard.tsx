import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { formatReviewDateSafe, getReviewQuestionLabel } from "./reviews-logic";
import { BENTO, fontFamily, ReviewItem } from "./types";

interface ReviewCardProps {
  item: ReviewItem;
  reviewQuestions?: string[];
}

export const ReviewCard: React.FC<ReviewCardProps> = React.memo(
  ({ item, reviewQuestions }) => {
    const formattedDate = formatReviewDateSafe(item.createdAt);

    return (
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.anonAvatar}>
            <Feather name="shield" size={15} color={colors.navyInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.anonName}>Anonymous Student</Text>
            {formattedDate ? (
              <Text style={styles.date}>{formattedDate}</Text>
            ) : null}
          </View>

          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Ionicons
                key={s}
                name="star"
                size={13}
                color={
                  s <= item.rating
                    ? colors.semantic.amber.solid
                    : colors.slate200
                }
              />
            ))}
          </View>
        </View>

        {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}

        {item.answers && typeof item.answers === "object" && (
          <View style={styles.answersContainer}>
            {Object.entries(item.answers).map(([key, a], idx) => {
              if (a === null || a === undefined || String(a).trim() === "")
                return null;
              const questionLabel = getReviewQuestionLabel(
                key,
                idx,
                reviewQuestions,
              );
              return (
                <View key={key || idx}>
                  <Text style={styles.answerQuestion}>{questionLabel}</Text>
                  <Text style={styles.answerText}>{String(a)}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    ...BENTO.shadow,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  anonAvatar: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  anonName: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.navyInk,
  },
  date: {
    fontFamily,
    fontSize: 11,
    color: colors.slate400,
    fontWeight: "500",
    marginTop: 1,
  },
  starsRow: {
    flexDirection: "row",
    gap: 2,
  },
  comment: {
    fontFamily,
    fontSize: 13,
    color: colors.slate700,
    lineHeight: 19,
    marginBottom: 8,
  },
  answersContainer: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    padding: 10,
    gap: 6,
    marginTop: 4,
  },
  answerQuestion: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    marginBottom: 1,
  },
  answerText: {
    fontFamily,
    fontSize: 12,
    color: colors.navyInk,
    fontWeight: "500",
  },
});
