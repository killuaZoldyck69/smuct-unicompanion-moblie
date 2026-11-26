import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { openSafeUrl } from "../utils";
import {
  MAX_GRADE_FEEDBACK_LENGTH,
  parseValidGradeMarks,
} from "../../classwork/classwork-logic";
import { bulkGradingStyles as styles } from "./styles";
import type { BulkStudentRowItem } from "./types";

interface BulkStudentGradeCardProps {
  item: BulkStudentRowItem;
  index: number;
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
  index,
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
  const origMarksStr =
    item.initialMarks !== null ? String(item.initialMarks) : "";
  const origFeedbackStr = item.initialFeedback.trim();
  const isModified =
    marksVal.trim() !== origMarksStr ||
    feedbackVal.trim() !== origFeedbackStr;

  const isMarksInvalid =
    marksVal.trim().length > 0 &&
    parseValidGradeMarks(marksVal.trim(), totalMarks) === null;

  const hasAttachments = item.attachments && item.attachments.length > 0;
  const hasLinks = item.links && item.links.length > 0;
  const hasContentNotes = Boolean(item.content?.trim());
  const canPreviewSubmission = hasAttachments || hasLinks || hasContentNotes;

  return (
    <View
      style={[
        styles.studentRowCard,
        isModified && styles.studentRowCardModified,
        isMarksInvalid && styles.studentRowCardInvalid,
      ]}
    >
      <View style={styles.studentRowTop}>
        <Text style={styles.indexNumText}>{index + 1}.</Text>

        {item.avatar ? (
          <Image
            source={{ uri: item.avatar }}
            style={styles.avatarImg}
            contentFit="cover"
            cachePolicy="memory-disk"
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
            {isModified && (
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
                  color="#475569"
                  style={{ marginRight: 2 }}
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

        <View style={styles.marksInputWrapper}>
          <TextInput
            style={[
              styles.marksInput,
              isMarksInvalid && styles.marksInputError,
              isModified && styles.marksInputModified,
            ]}
            placeholder="—"
            placeholderTextColor="#94a3b8"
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
            color="#ef4444"
            style={{ marginRight: 4 }}
          />
          <Text style={styles.errorRowText}>
            Marks must be between 0 and {totalMarks}
          </Text>
        </View>
      )}

      <View style={styles.actionPillsRow}>
        {canPreviewSubmission && (
          <TouchableOpacity
            style={[
              styles.smallActionBtn,
              isExpanded && styles.smallActionBtnActive,
            ]}
            onPress={() => onToggleExpand(item.studentId)}
            activeOpacity={0.7}
          >
            <Feather
              name={isExpanded ? "chevron-up" : "paperclip"}
              size={12}
              color={isExpanded ? "#2563eb" : "#475569"}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.smallActionBtnText,
                isExpanded && styles.smallActionBtnTextActive,
              ]}
            >
              {isExpanded
                ? "Hide Files"
                : `View Work (${(item.attachments?.length || 0) + (item.links?.length || 0)})`}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.presetChip}
          onPress={() =>
            onApplyPresetFeedback(item.studentId, "Excellent work! ⭐")
          }
        >
          <Text style={styles.presetChipText}>Excellent ⭐</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.presetChip}
          onPress={() => onApplyPresetFeedback(item.studentId, "Good effort 👍")}
        >
          <Text style={styles.presetChipText}>Good 👍</Text>
        </TouchableOpacity>
      </View>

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
                color="#2563eb"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.attachmentPreviewText} numberOfLines={1}>
                {att.name || "Attachment"}
              </Text>
              <Feather
                name="external-link"
                size={12}
                color="#94a3b8"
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
                color="#0891b2"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.attachmentPreviewText} numberOfLines={1}>
                {lnk.title || lnk.url}
              </Text>
              <Feather
                name="external-link"
                size={12}
                color="#94a3b8"
                style={{ marginLeft: "auto" }}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.feedbackRow}>
        <Feather
          name="message-square"
          size={13}
          color="#94a3b8"
          style={styles.feedbackIcon}
        />
        <TextInput
          style={styles.feedbackInput}
          placeholder="Add optional student feedback..."
          placeholderTextColor="#94a3b8"
          value={feedbackVal}
          onChangeText={(txt) => onChangeFeedback(item.studentId, txt)}
          maxLength={MAX_GRADE_FEEDBACK_LENGTH}
        />
      </View>
    </View>
  );
});
