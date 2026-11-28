import React, { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { openSafeUrl } from "../utils";
import {
  MAX_GRADE_FEEDBACK_LENGTH,
  parseValidGradeMarks,
} from "../../classwork/classwork-logic";
import { bulkGradingStyles as styles } from "./styles";
import type { BulkStudentRowItem } from "./types";

const FEEDBACK_PRESETS: readonly {
  label: string;
  text: string;
  icon: keyof typeof Feather.glyphMap;
}[] = [
  { label: "Good Effort", text: "Good effort!", icon: "thumbs-up" },
  { label: "Needs Review", text: "Needs improvement.", icon: "alert-circle" },
];

interface BulkStudentGradeCardProps {
  item: BulkStudentRowItem;
  totalMarks: number;
  isOffline: boolean;
  marksVal: string;
  feedbackVal: string;
  isExpanded: boolean;
  onChangeMarks: (studentId: string, value: string) => void;
  onChangeFeedback: (studentId: string, value: string) => void;
  onApplyPresetFeedback: (studentId: string, text: string) => void;
  onToggleExpand: (studentId: string) => void;
}

export const BulkStudentGradeCard = React.memo(function BulkStudentGradeCard({
  item,
  totalMarks,
  isOffline,
  marksVal,
  feedbackVal,
  isExpanded,
  onChangeMarks,
  onChangeFeedback,
  onApplyPresetFeedback,
  onToggleExpand,
}: BulkStudentGradeCardProps) {
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [item.avatar]);

  const origMarksStr =
    item.initialMarks !== null ? String(item.initialMarks) : "";
  const origFeedbackStr = item.initialFeedback.trim();
  const isModified =
    marksVal.trim() !== origMarksStr ||
    feedbackVal.trim() !== origFeedbackStr;

  const trimmedMarks = marksVal.trim();
  const isMarksInvalid =
    trimmedMarks.length > 0 &&
    parseValidGradeMarks(trimmedMarks, totalMarks) === null;
  const isGraded = trimmedMarks.length > 0 && !isMarksInvalid;

  const hasAttachments = item.attachments && item.attachments.length > 0;
  const hasLinks = item.links && item.links.length > 0;
  const hasContentNotes = Boolean(item.content?.trim());
  const canPreviewSubmission = hasAttachments || hasLinks || hasContentNotes;
  const attachmentAndLinkCount =
    (item.attachments?.length || 0) + (item.links?.length || 0);
  const workCountLabel =
    attachmentAndLinkCount > 0
      ? `${attachmentAndLinkCount} ${attachmentAndLinkCount === 1 ? "item" : "items"}`
      : "Note";
  const showTintedCardBg = isModified || isMarksInvalid;
  const hasAvatar = Boolean(item.avatar) && !avatarError;

  return (
    <View
      style={[
        styles.studentRowCard,
        isModified && styles.studentRowCardModified,
        isMarksInvalid && styles.studentRowCardInvalid,
      ]}
    >
      <View style={styles.studentRowTop}>
        {hasAvatar ? (
          <Image
            source={{ uri: item.avatar }}
            style={styles.avatarImg}
            contentFit="cover"
            cachePolicy="memory-disk"
            onError={() => setAvatarError(true)}
          />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarText}>
              {item.name.charAt(0).toUpperCase() || "S"}
            </Text>
          </View>
        )}

        <View style={styles.nameIdContainer}>
          <View style={styles.nameHeaderRow}>
            <Text style={styles.studentNameText} numberOfLines={1}>
              {item.name}
            </Text>
            {isModified && !isMarksInvalid && (
              <View style={styles.modifiedBadge}>
                <Text style={styles.modifiedBadgeText}>Edited</Text>
              </View>
            )}
          </View>

          <View style={styles.studentMetaRow}>
            {item.studentIdDisplay ? (
              <View style={styles.studentIdBadge}>
                <Feather
                  name="hash"
                  size={10}
                  color={colors.slate600}
                  importantForAccessibility="no"
                />
                <Text style={styles.studentIdBadgeText}>
                  {item.studentIdDisplay}
                </Text>
              </View>
            ) : null}

            {isOffline ? (
              <View style={styles.offlineStatusBadge}>
                <Text style={styles.offlineStatusBadgeText}>In-Person</Text>
              </View>
            ) : item.hasSubmitted ? (
              <View
                style={[
                  styles.statusBadgeSubmitted,
                  item.isLate && styles.statusBadgeLate,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeSubmittedText,
                    item.isLate && styles.statusBadgeLateText,
                  ]}
                >
                  {item.isLate ? "Late" : "Submitted"}
                </Text>
              </View>
            ) : (
              <View style={styles.statusBadgeMissing}>
                <Text style={styles.statusBadgeMissingText}>Missing</Text>
              </View>
            )}
          </View>
        </View>

        <View
          style={[
            styles.marksInputWrapper,
            isGraded && styles.marksInputWrapperGraded,
            isModified && !isMarksInvalid && styles.marksInputWrapperModified,
            isMarksInvalid && styles.marksInputWrapperError,
          ]}
        >
          <TextInput
            style={[
              styles.marksInput,
              isGraded && styles.marksInputGraded,
              isModified && !isMarksInvalid && styles.marksInputModified,
              isMarksInvalid && styles.marksInputError,
            ]}
            placeholder="—"
            placeholderTextColor={colors.slate400}
            value={marksVal}
            onChangeText={(txt) => onChangeMarks(item.studentId, txt)}
            keyboardType="decimal-pad"
            selectTextOnFocus
            maxLength={7}
          />
          <Text style={styles.marksTotalLabel}>/{totalMarks}</Text>
        </View>
      </View>

      {isMarksInvalid && (
        <View style={styles.errorRow}>
          <Feather
            name="alert-circle"
            size={12}
            color={colors.semantic.red.accent}
            importantForAccessibility="no"
          />
          <Text style={styles.errorRowText}>
            Marks must be between 0 and {totalMarks}
          </Text>
        </View>
      )}

      {canPreviewSubmission && (
        <TouchableOpacity
          style={[styles.viewWorkBar, isExpanded && styles.viewWorkBarActive]}
          onPress={() => onToggleExpand(item.studentId)}
          activeOpacity={0.75}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ expanded: isExpanded }}
          accessibilityLabel={
            isExpanded ? "Hide submitted work" : "View submitted work"
          }
        >
          <View style={styles.viewWorkLeft}>
            <View style={styles.viewWorkIconWrap}>
              <Feather
                name="paperclip"
                size={13}
                color={colors.semantic.blue.accent}
                importantForAccessibility="no"
              />
            </View>
            <Text style={styles.viewWorkTitle}>View Submitted Work</Text>
            <View style={styles.viewWorkCountPill}>
              <Text style={styles.viewWorkCountText}>{workCountLabel}</Text>
            </View>
          </View>
          <View style={styles.viewWorkRight}>
            <Text style={styles.viewWorkActionText}>
              {isExpanded ? "Hide" : "Inspect"}
            </Text>
            <Feather
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.semantic.blue.accent}
              importantForAccessibility="no"
            />
          </View>
        </TouchableOpacity>
      )}

      {isExpanded && canPreviewSubmission && (
        <View style={styles.expandedSubmissionPreview}>
          <Text style={styles.previewSectionTitle}>Student Submission:</Text>
          {item.content ? (
            <View style={styles.previewContentBox}>
              <Text style={styles.previewContentText}>"{item.content}"</Text>
            </View>
          ) : null}

          {item.attachments?.map((att, attIdx) => (
            <TouchableOpacity
              key={attIdx}
              style={styles.attachmentPreviewItem}
              onPress={() => openSafeUrl(att.url)}
            >
              <Feather
                name="file-text"
                size={14}
                color={colors.semantic.blue.accent}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.attachmentPreviewText} numberOfLines={1}>
                {att.name || "Attachment"}
              </Text>
              <Feather
                name="external-link"
                size={12}
                color={colors.slate400}
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>
          ))}

          {item.links?.map((lnk, lnkIdx) => (
            <TouchableOpacity
              key={lnkIdx}
              style={styles.attachmentPreviewItem}
              onPress={() => openSafeUrl(lnk.url)}
            >
              <Feather
                name="link"
                size={14}
                color={colors.semantic.sky.accent}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.attachmentPreviewText} numberOfLines={1}>
                {lnk.title || lnk.url}
              </Text>
              <Feather
                name="external-link"
                size={12}
                color={colors.slate400}
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.actionPillsRow}>
        {FEEDBACK_PRESETS.map((preset) => {
          const isPresetActive = feedbackVal.trim() === preset.text;
          return (
            <TouchableOpacity
              key={preset.label}
              style={[
                styles.presetChip,
                isPresetActive && styles.presetChipActive,
              ]}
              onPress={() =>
                onApplyPresetFeedback(
                  item.studentId,
                  isPresetActive ? "" : preset.text,
                )
              }
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ selected: isPresetActive }}
              accessibilityLabel={`Quick feedback: ${preset.label}`}
            >
              <Feather
                name={preset.icon}
                size={12}
                color={
                  isPresetActive
                    ? colors.semantic.blue.accent
                    : colors.slate500
                }
                importantForAccessibility="no"
              />
              <Text
                style={[
                  styles.presetChipText,
                  isPresetActive && styles.presetChipTextActive,
                ]}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View
        style={[
          styles.feedbackRow,
          showTintedCardBg && styles.feedbackRowOnTintedCard,
        ]}
      >
        <Feather
          name="message-square"
          size={13}
          color={colors.slate400}
          importantForAccessibility="no"
        />
        <TextInput
          style={styles.feedbackInput}
          placeholder="Add optional student feedback..."
          placeholderTextColor={colors.slate400}
          value={feedbackVal}
          onChangeText={(txt) => onChangeFeedback(item.studentId, txt)}
          maxLength={MAX_GRADE_FEEDBACK_LENGTH}
        />
        {feedbackVal.length > 0 && (
          <TouchableOpacity
            onPress={() => onChangeFeedback(item.studentId, "")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Clear student feedback"
          >
            <Feather name="x-circle" size={14} color={colors.slate400} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
});
