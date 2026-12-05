import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { NOTICE_COLORS } from "../../constants";
import { NoticeCategoryTheme } from "../../types";
import { OfficialIdentityBlock } from "../official-identity-block";
import { CampusWatermarkSvg } from "../illustrations/campus-watermark-svg";
import { RichNoticeText } from "../rich-notice-text";
import { authoringStyles as styles } from "./authoring-styles";

export interface NoticePreviewStepProps {
  title: string;
  referenceNo: string;
  body: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo: string[];
  previewTheme: NoticeCategoryTheme;
  previewDateLabel: string;
  isEditing: boolean;
  isPending: boolean;
  bottomInset: number;
  onBackToCompose: () => void;
  onPublish: () => void;
}

export const NoticePreviewStep = React.memo(function NoticePreviewStep({
  title,
  referenceNo,
  body,
  issuerName,
  issuerDesignation,
  copyTo,
  previewTheme,
  previewDateLabel,
  isEditing,
  isPending,
  bottomInset,
  onBackToCompose,
  onPublish,
}: NoticePreviewStepProps) {
  const trimmedTitle = title.trim();
  const trimmedRef = referenceNo.trim();
  const trimmedIssuer = issuerName.trim();
  const trimmedDesignation = issuerDesignation.trim();

  return (
    <View style={styles.flexOne}>
      <View style={styles.previewModeBanner}>
        <Feather
          name="eye"
          size={16}
          color={colors.semantic.sky.deep}
          style={{ marginRight: 8 }}
        />
        <Text style={styles.previewModeBannerText} maxFontSizeMultiplier={1.3}>
          Previewing actual view for students and teachers
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.previewScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.previewMetaStrip}>
          <View
            style={[
              styles.previewCategoryBadge,
              {
                backgroundColor: previewTheme.badgeBg,
                borderColor: previewTheme.badgeBorder,
              },
            ]}
          >
            <Feather
              name={previewTheme.icon}
              size={11}
              color={previewTheme.badgeText}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.previewCategoryText,
                { color: previewTheme.badgeText },
              ]}
              maxFontSizeMultiplier={1.3}
            >
              {previewTheme.label.toUpperCase()}
            </Text>
          </View>

          <View style={styles.previewDateGroup}>
            <Feather
              name="calendar"
              size={12}
              color={NOTICE_COLORS.subtleText}
              style={{ marginRight: 5 }}
            />
            <Text style={styles.previewDateText} maxFontSizeMultiplier={1.3}>
              Date: {previewDateLabel}
            </Text>
          </View>
        </View>

        <OfficialIdentityBlock />

        <Text style={styles.previewTitle}>{trimmedTitle}</Text>

        {trimmedRef ? (
          <View style={styles.previewRefBox}>
            <Text style={styles.previewRefText}>Memo / Ref: {trimmedRef}</Text>
          </View>
        ) : null}

        <View style={styles.previewBodyWrapper}>
          <RichNoticeText content={body} defaultJustified={false} />
        </View>

        <View style={styles.signatoryCard}>
          <View style={styles.signatoryAvatar}>
            <Feather name="user" size={16} color={NOTICE_COLORS.deepNavy} />
          </View>
          <View style={styles.signatoryTextCol}>
            <Text style={styles.signatoryName}>{trimmedIssuer}</Text>
            <Text style={styles.signatoryDesignation}>
              {trimmedDesignation}
            </Text>
          </View>
        </View>

        {copyTo.length > 0 && (
          <View style={styles.ccBox}>
            <Text style={styles.ccHeader}>
              Copy forwarded for information to:
            </Text>
            {copyTo.map((recipient, i) => (
              <View key={`${recipient}-${i}`} style={styles.ccRow}>
                <Text style={styles.ccBullet}>{i + 1}.</Text>
                <Text style={styles.ccText}>{recipient}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.watermarkWrap} pointerEvents="none">
          <CampusWatermarkSvg width="100%" height={80} />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footerContainer,
          { paddingBottom: Math.max(bottomInset, 14) },
        ]}
      >
        <View style={styles.footerButtonsRow}>
          <TouchableOpacity
            style={styles.saveDraftBtn}
            onPress={onBackToCompose}
            disabled={isPending}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Back to edit draft"
          >
            <Feather
              name="edit-3"
              size={16}
              color={NOTICE_COLORS.deepNavy}
              style={{ marginRight: 7 }}
            />
            <Text style={styles.saveDraftBtnText} maxFontSizeMultiplier={1.3}>
              Back to Edit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.proceedBtn,
              isPending && styles.submitButtonDisabled,
            ]}
            onPress={onPublish}
            disabled={isPending}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              isEditing ? "Save Notice Changes" : "Publish Official Notice"
            }
          >
            {isPending ? (
              <ActivityIndicator color={NOTICE_COLORS.white} size="small" />
            ) : (
              <>
                <Feather
                  name={isEditing ? "check-circle" : "send"}
                  size={16}
                  color={NOTICE_COLORS.white}
                  style={{ marginRight: 7 }}
                />
                <Text style={styles.proceedBtnText} maxFontSizeMultiplier={1.3}>
                  {isEditing ? "Save Changes" : "Publish Official Notice"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});
