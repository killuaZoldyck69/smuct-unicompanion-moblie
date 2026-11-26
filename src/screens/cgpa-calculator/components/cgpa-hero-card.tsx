import React from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  CGPA_THEME,
  CGPA_TONE_STYLES,
  fontFamily,
  titleFontFamily,
} from "../constants";
import { CGPAResult, formatCreditValue } from "../utils";

interface CGPAHeroCardProps {
  result: CGPAResult;
}

function resolveDisplayCredits({
  isCumulative,
  cumulativeCredits,
  gradedCredits,
  totalCredits,
}: CGPAResult): string {
  if (isCumulative) return formatCreditValue(cumulativeCredits);
  if (gradedCredits > 0) return formatCreditValue(gradedCredits);
  if (totalCredits > 0) return formatCreditValue(totalCredits);
  return "0";
}

export const CGPAHeroCard = React.memo(function CGPAHeroCard({
  result,
}: CGPAHeroCardProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 390;

  const {
    calculatedCGPA,
    semesterGPA,
    totalCredits,
    gradedCredits,
    isCumulative,
    failedCoursesCount,
    standingInfo,
  } = result;

  const toneStyle = CGPA_TONE_STYLES[standingInfo.tone];
  const displayCredits = resolveDisplayCredits(result);

  const creditLabelText = isCumulative
    ? "Cumulative Credits"
    : "Semester Credits";

  const failedWarningText =
    failedCoursesCount === 1
      ? "1 failed course (F) included in calculation"
      : `${failedCoursesCount} failed courses (F) included in calculation`;

  return (
    <View
      style={[styles.card, isCompact && styles.cardCompact]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.contentRow, isCompact && styles.contentRowCompact]}>
        <View style={styles.gaugeContainer}>
          <View
            style={[
              styles.gaugeOuterRing,
              isCompact && styles.gaugeOuterRingCompact,
              { borderColor: toneStyle.ring },
            ]}
          >
            <View style={styles.gaugeInnerContent}>
              <Text maxFontSizeMultiplier={1.2} style={styles.gaugeLabel}>
                {isCumulative ? "CGPA" : "SGPA"}
              </Text>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[
                  styles.gaugeValueBig,
                  isCompact && styles.gaugeValueCompact,
                ]}
              >
                {calculatedCGPA}
              </Text>
              <Text maxFontSizeMultiplier={1.2} style={styles.gaugeScaleText}>
                / 4.00
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[styles.rightSection, isCompact && styles.rightSectionCompact]}
        >
          <View
            style={[styles.creditCard, isCompact && styles.creditCardCompact]}
          >
            <View
              style={[
                styles.creditIconCircle,
                isCompact && styles.creditIconCircleCompact,
              ]}
            >
              <Feather
                name="award"
                size={isCompact ? 16 : 19}
                color={CGPA_THEME.primaryBlueDark}
              />
            </View>
            <View style={styles.creditTextContainer}>
              <Text
                maxFontSizeMultiplier={1.2}
                numberOfLines={2}
                style={styles.creditLabel}
              >
                {creditLabelText}
              </Text>
              <Text maxFontSizeMultiplier={1.25} style={styles.creditNumber}>
                {displayCredits}
              </Text>
              {isCumulative ? (
                <Text
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={2}
                  style={styles.creditSubText}
                >
                  SGPA: {semesterGPA} (
                  {gradedCredits > 0 ? formatCreditValue(gradedCredits) : "0"}{" "}
                  Cr)
                </Text>
              ) : (
                gradedCredits > 0 &&
                totalCredits > gradedCredits && (
                  <Text
                    maxFontSizeMultiplier={1.2}
                    numberOfLines={2}
                    style={styles.creditSubText}
                  >
                    {formatCreditValue(gradedCredits)} of{" "}
                    {formatCreditValue(totalCredits)} graded
                  </Text>
                )
              )}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.standingRow}>
        <View
          style={[
            styles.standingPill,
            {
              backgroundColor: toneStyle.surface,
              borderColor: toneStyle.border,
            },
          ]}
        >
          <View
            style={[styles.standingDot, { backgroundColor: toneStyle.dot }]}
          />
          <Text
            maxFontSizeMultiplier={1.25}
            style={[styles.standingText, { color: toneStyle.text }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {standingInfo.text}
          </Text>
        </View>
      </View>

      {failedCoursesCount > 0 && (
        <View style={styles.failedWarningBanner} accessibilityRole="alert">
          <Feather
            name="alert-triangle"
            size={15}
            color={CGPA_THEME.redDeep}
          />
          <Text maxFontSizeMultiplier={1.25} style={styles.failedWarningText}>
            {failedWarningText}
          </Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: CGPA_THEME.white,
    borderRadius: CGPA_THEME.cardRadius,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    ...CGPA_THEME.heroShadow,
  },
  cardCompact: {
    padding: 16,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  contentRowCompact: {
    gap: 12,
  },
  gaugeContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeOuterRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 6,
    backgroundColor: CGPA_THEME.indigoSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeOuterRingCompact: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 5,
  },
  gaugeInnerContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: CGPA_THEME.subtleText,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    includeFontPadding: false,
  },
  gaugeValueBig: {
    fontFamily: titleFontFamily,
    fontSize: 28,
    fontWeight: "800",
    color: CGPA_THEME.neutralText,
    letterSpacing: -0.5,
    marginTop: 2,
    marginBottom: 2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  gaugeValueCompact: {
    fontSize: 24,
  },
  gaugeScaleText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: CGPA_THEME.subtleText,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  rightSection: {
    flex: 1,
    minWidth: 0,
    marginLeft: 16,
    justifyContent: "center",
  },
  rightSectionCompact: {
    marginLeft: 0,
  },
  creditCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CGPA_THEME.softSurface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
  },
  creditCardCompact: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  creditIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CGPA_THEME.primaryBlueTint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    flexShrink: 0,
  },
  creditIconCircleCompact: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  creditTextContainer: {
    flex: 1,
    minWidth: 0,
  },
  creditLabel: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: CGPA_THEME.subtleText,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    lineHeight: 14,
    includeFontPadding: false,
  },
  creditNumber: {
    fontFamily: titleFontFamily,
    fontSize: 22,
    fontWeight: "800",
    color: CGPA_THEME.neutralText,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  creditSubText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: CGPA_THEME.subtleText,
    marginTop: 2,
    lineHeight: 15,
    fontVariant: ["tabular-nums"],
  },
  standingRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  standingPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: CGPA_THEME.pillRadius,
    borderWidth: 1,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  standingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
    flexShrink: 0,
  },
  standingText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    flexShrink: 1,
    includeFontPadding: false,
  },
  failedWarningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: CGPA_THEME.redTint,
    borderWidth: 1,
    borderColor: CGPA_THEME.redBorder,
  },
  failedWarningText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: CGPA_THEME.redDeep,
    lineHeight: 17,
  },
});
