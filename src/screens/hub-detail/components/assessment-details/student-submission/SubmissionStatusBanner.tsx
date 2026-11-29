import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import { AssessmentData, AssessmentSubmission } from "../types";
import { formatDueDate } from "../utils";
import { styles } from "./styles";

interface SubmissionStatusBannerProps {
  assessment: AssessmentData;
  mySub?: AssessmentSubmission;
  isClosed: boolean;
  isLateActive: boolean;
  isUnsubmitting?: boolean;
  onDiscardDraft?: () => void;
}

export const SubmissionStatusBanner: React.FC<SubmissionStatusBannerProps> = React.memo(
  ({
    assessment,
    mySub,
    isClosed,
    isLateActive,
    isUnsubmitting = false,
    onDiscardDraft,
  }) => {
    const isGraded = mySub?.marks !== null && mySub?.marks !== undefined;
    const isOffline = assessment.submissionType === "HAND" || assessment.submissionType === "OFFLINE";

    return (
      <>
        {/* OFFLINE IN-PERSON COURSEWORK STATUS */}
        {isOffline && !isGraded && (
          <View style={styles.mySubmissionCard}>
            <View style={styles.subStatusBadge}>
              <Feather
                name="user-check"
                size={14}
                color={colors.semantic.sky.accent}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.subStatusBadgeText,
                  { color: colors.semantic.sky.deep },
                ]}
              >
                In-Person Coursework · Waiting for teacher to grade in class
              </Text>
            </View>
          </View>
        )}

        {/* SUBMISSION RECEIPT STATUS (IF PENDING GRADE) */}
        {mySub && mySub.status === "UNSUBMITTED" && (
          <View style={styles.mySubmissionCard}>
            <View style={styles.draftHeaderRow}>
              <View style={styles.subStatusBadge}>
                <Feather
                  name="edit-3"
                  size={14}
                  color={colors.semantic.amber.deep}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.subStatusBadgeText,
                    { color: colors.semantic.amber.deep },
                  ]}
                >
                  Draft • Submit again before the deadline
                </Text>
              </View>
              {onDiscardDraft ? (
                <TouchableOpacity
                  style={styles.discardDraftBtn}
                  onPress={onDiscardDraft}
                  disabled={isUnsubmitting}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Discard submission draft"
                >
                  <Feather
                    name="trash-2"
                    size={12}
                    color={colors.semantic.red.deep}
                  />
                  <Text style={styles.discardDraftBtnText}>Discard Draft</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}
        {mySub && mySub.status !== "UNSUBMITTED" && !isGraded && (
          <View style={styles.mySubmissionCard}>
            <View style={styles.subStatusBadge}>
              <Feather
                name={mySub.isLate ? "clock" : "check-circle"}
                size={14}
                color={
                  mySub.isLate
                    ? colors.semantic.amber.accent
                    : colors.semantic.emerald.darker
                }
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.subStatusBadgeText,
                  mySub.isLate && { color: colors.semantic.amber.deep },
                ]}
              >
                {mySub.isLate
                  ? "Submitted (Late) • Waiting for grade"
                  : "Work Submitted • Waiting for grade"}
              </Text>
            </View>
            {isClosed && (
              <View style={styles.closedSubmissionLockNotice}>
                <Feather
                  name="lock"
                  size={13}
                  color={colors.semantic.red.deep}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.closedSubmissionLockText}>
                  Submissions are closed. Your submitted work is locked.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* LOCKED NOTICE IF GRADED AND CLOSED */}
        {mySub && isGraded && isClosed && (
          <View style={[styles.mySubmissionCard, { marginBottom: 12 }]}>
            <View style={styles.closedSubmissionLockNotice}>
              <Feather
                name="lock"
                size={13}
                color={colors.semantic.red.deep}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.closedSubmissionLockText}>
                Submissions are closed. Your submitted work is locked.
              </Text>
            </View>
          </View>
        )}

        {/* LATE SUBMISSION OR CLOSED BANNER */}
        {isClosed ? (
          <View style={styles.closedNoticeBanner}>
            <View style={styles.closedIconBox}>
              <Feather name="lock" size={17} color={colors.semantic.red.accent} />
            </View>
            <View style={styles.bannerTextCol}>
              <Text style={styles.closedBannerTitle}>Submissions Closed</Text>
              <Text style={styles.closedBannerDesc}>
                The submission window for this coursework closed on{" "}
                {formatDueDate(assessment.deadline)}. Late submissions are not
                accepted.
              </Text>
            </View>
          </View>
        ) : isLateActive ? (
          <View style={styles.lateNoticeBanner}>
            <View style={styles.lateIconBox}>
              <Feather
                name="clock"
                size={17}
                color={colors.semantic.amber.accent}
              />
            </View>
            <View style={styles.bannerTextCol}>
              <Text style={styles.lateBannerTitle}>Late Submissions Allowed</Text>
              <Text style={styles.lateBannerDesc}>
                The deadline has passed ({formatDueDate(assessment.deadline)}).
                Late submissions are accepted, but your submission will be
                marked as "Late".
              </Text>
            </View>
          </View>
        ) : null}
      </>
    );
  }
);
