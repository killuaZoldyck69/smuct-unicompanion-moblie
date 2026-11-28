import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { AssessmentData, AssessmentTypeConfig } from "./types";
import { formatDueDate, formatFileSize, openSafeUrl } from "./utils";
import { formatDateTime12h } from "@/utils/date-formatter";
import { RichNoticeText } from "@/screens/notices/components/rich-notice-text";

interface AssessmentHeroCardProps {
  assessment: AssessmentData;
  typeConfig: AssessmentTypeConfig;
}

export const AssessmentHeroCard: React.FC<AssessmentHeroCardProps> = React.memo(
  ({ assessment, typeConfig }) => {
    const isHand =
      assessment.submissionType === "HAND" ||
      assessment.submissionType === "OFFLINE";

    const hasAttachments =
      Array.isArray(assessment.attachments) && assessment.attachments.length > 0;
    const hasLinks = Array.isArray(assessment.links) && assessment.links.length > 0;
    const hasResources = hasAttachments || hasLinks;

    const isEdited = Boolean(
      assessment.updatedAt &&
        assessment.createdAt &&
        new Date(assessment.updatedAt).getTime() -
          new Date(assessment.createdAt).getTime() >
          2000,
    );
    const publishedDate = assessment.createdAt || assessment.startDate;

    return (
      <View style={styles.cardContainer}>
        {/* Top Icon, Type Pill, and Submission Method Pill */}
        <View style={styles.topRow}>
          <View
            style={[
              styles.typeIconContainer,
              {
                backgroundColor: typeConfig.iconBg,
                borderColor: typeConfig.iconBorder,
              },
            ]}
          >
            {typeConfig.assetIcon ? (
              <Image
                source={typeConfig.assetIcon}
                style={{ width: 24, height: 24 }}
                contentFit="contain"
              />
            ) : (
              <Feather
                name={typeConfig.icon}
                size={20}
                color={typeConfig.iconColor}
              />
            )}
          </View>

          {/* Right Column: Badges & Published Meta */}
          <View style={styles.topContentCol}>
            <View style={styles.badgesCluster}>
              <View style={[styles.typeBadgePill, { backgroundColor: typeConfig.badgeBg }]}>
                <Text style={[styles.typeBadgeText, { color: typeConfig.badgeText }]}>
                  {typeConfig.label}
                </Text>
              </View>

              {/* Submission Method Badge */}
              <View
                style={[
                  styles.methodBadgePill,
                  isHand ? styles.methodBadgePillHand : styles.methodBadgePillOnline,
                ]}
              >
                <Feather
                  name={isHand ? "clipboard" : "globe"}
                  size={12}
                  color={isHand ? colors.semantic.amber.deep : colors.semantic.sky.accent}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.methodBadgeText,
                    { color: isHand ? colors.semantic.amber.deep : colors.semantic.sky.accent },
                  ]}
                >
                  {isHand ? "In-Hand" : "Online"}
                </Text>
              </View>

              {/* Late Submission Policy Badge */}
              <View
                style={[
                  styles.policyBadgePill,
                  assessment.allowLateSubmission
                    ? styles.policyBadgePillLate
                    : styles.policyBadgePillStrict,
                ]}
              >
                <Feather
                  name={assessment.allowLateSubmission ? "clock" : "lock"}
                  size={10}
                  color={assessment.allowLateSubmission ? colors.semantic.teal.solid : colors.slate500}
                  style={{ marginRight: 3 }}
                />
                <Text
                  style={[
                    styles.policyBadgeText,
                    { color: assessment.allowLateSubmission ? colors.semantic.teal.solid : colors.slate500 },
                  ]}
                >
                  {assessment.allowLateSubmission ? "Late OK" : "Strict"}
                </Text>
              </View>
            </View>

            {/* Coursework Published Date & Edited Status (Exact under the tags, not under the icon) */}
            {publishedDate ? (
              <View style={styles.publishedDateRow}>
                <Feather
                  name="clock"
                  size={11}
                  color={colors.slate500}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.publishedDateText}>
                  Published {formatDateTime12h(publishedDate)}
                  {isEdited && (
                    <Text style={styles.editedLabelText}> (Edited)</Text>
                  )}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Title */}
        <Text style={styles.titleText}>{assessment.title}</Text>

        {/* Meta Row: Marks and Due Date */}
        <View style={styles.heroMetaRow}>
          <Text style={styles.metaLabelText}>Max Marks: </Text>
          <Text style={styles.metaValueText}>{assessment.totalMarks}</Text>
          <Text style={styles.metaDivider}>{"   |   "}</Text>
          <Text style={styles.metaLabelText}>Due: </Text>
          <Text style={styles.metaValueText}>
            {formatDueDate(assessment.deadline)}
          </Text>
        </View>

        {/* Instructions Section */}
        {assessment.description ? (
          <View style={styles.instructionsContainer}>
            <View style={styles.instructionsHeader}>
              <Feather
                name="file-text"
                size={12}
                color={colors.slate600}
                style={{ marginRight: 5 }}
              />
              <Text style={styles.instructionsHeading}>Instructions</Text>
            </View>
            <RichNoticeText
              content={assessment.description}
              style={styles.instructionsBody}
            />
          </View>
        ) : null}

        {/* Resources & References Section */}
        {hasResources && (
          <View style={styles.resourcesBox}>
            <View style={styles.resourcesHeadingRow}>
              <Feather
                name="paperclip"
                size={12}
                color={colors.slate600}
                style={{ marginRight: 5 }}
              />
              <Text style={styles.resourcesHeadingText}>
                Resources & References
              </Text>
            </View>

            {/* Attached Files */}
            {hasAttachments &&
              assessment.attachments!.map((att, idx) => (
                <TouchableOpacity
                  key={`att-${idx}`}
                  style={styles.resourceItemPill}
                  activeOpacity={0.7}
                  onPress={() => openSafeUrl(att.url)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Download ${att.name}`}
                >
                  <View style={styles.resourceItemIcon}>
                    <Feather name="file-text" size={15} color={colors.semantic.blue.accent} />
                  </View>
                  <View style={styles.resourceItemDetails}>
                    <Text style={styles.resourceItemName} numberOfLines={1}>
                      {att.name || `Attachment ${idx + 1}`}
                    </Text>
                    {att.size ? (
                      <Text style={styles.resourceItemMeta}>
                        {formatFileSize(att.size)}
                      </Text>
                    ) : null}
                  </View>
                  <Feather name="download" size={14} color={colors.slate500} />
                </TouchableOpacity>
              ))}

            {/* Links */}
            {hasLinks &&
              assessment.links!.map((lnk, idx) => (
                <TouchableOpacity
                  key={`lnk-${idx}`}
                  style={styles.resourceItemPill}
                  activeOpacity={0.7}
                  onPress={() => openSafeUrl(lnk.url)}
                  accessible={true}
                  accessibilityRole="link"
                  accessibilityLabel={`Open link ${lnk.title || lnk.url}`}
                >
                  <View style={styles.resourceItemIcon}>
                    <Feather name="link-2" size={15} color={colors.semantic.blue.accent} />
                  </View>
                  <View style={styles.resourceItemDetails}>
                    <Text style={styles.resourceItemName} numberOfLines={1}>
                      {lnk.title || lnk.url}
                    </Text>
                    <Text style={styles.resourceItemMeta} numberOfLines={1}>
                      {lnk.url}
                    </Text>
                  </View>
                  <Feather name="external-link" size={14} color={colors.slate500} />
                </TouchableOpacity>
              ))}
          </View>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 20,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
  },
  topContentCol: {
    flex: 1,
    justifyContent: "center",
  },
  badgesCluster: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  publishedDateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },
  publishedDateText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "500",
    color: colors.slate500,
  },
  editedLabelText: {
    fontFamily,
    fontSize: 10.5,
    color: colors.slate400,
    fontStyle: "italic",
    fontWeight: "500",
  },
  typeIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  typeBadgePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  typeBadgeText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
  },
  methodBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  methodBadgePillOnline: {
    backgroundColor: colors.semantic.sky.tint,
  },
  methodBadgePillHand: {
    backgroundColor: colors.semantic.amber.soft,
  },
  methodBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
  },
  policyBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 9999,
  },
  policyBadgePillStrict: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  policyBadgePillLate: {
    backgroundColor: colors.semantic.teal.tint,
    borderWidth: 1,
    borderColor: colors.semantic.teal.alpha18,
  },
  policyBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
  },
  titleText: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  heroMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  metaLabelText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.slate500,
  },
  metaValueText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.navyInk,
  },
  metaDivider: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.slate300,
  },
  instructionsContainer: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.navyAlpha05,
    marginBottom: 10,
  },
  instructionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  instructionsHeading: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
  },
  instructionsBody: {
    fontFamily,
    fontSize: 12.5,
    color: colors.slate600,
    lineHeight: 18,
  },
  resourcesBox: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.navyAlpha05,
  },
  resourcesHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  resourcesHeadingText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.slate700,
  },
  resourceItemPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    marginBottom: 6,
  },
  resourceItemIcon: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: colors.semantic.blue.tint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  resourceItemDetails: {
    flex: 1,
  },
  resourceItemName: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.navyInk,
  },
  resourceItemMeta: {
    fontFamily,
    fontSize: 10.5,
    color: colors.slate500,
  },
});
