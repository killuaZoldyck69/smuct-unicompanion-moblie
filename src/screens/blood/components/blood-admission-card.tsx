import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { BloodPostItem } from "@/features/blood/types";
import { BLOOD_THEME, fontFamily } from "../constants";
import type { ParsedHospitalLocation } from "../utils";
import { formatBloodGroupSymbol } from "../utils";

interface BloodAdmissionCardProps {
  post: BloodPostItem;
  parsedHospital: ParsedHospitalLocation;
}

export const BloodAdmissionCard = React.memo(function BloodAdmissionCard({
  post,
  parsedHospital,
}: BloodAdmissionCardProps) {
  const bloodSymbol = formatBloodGroupSymbol(post.bloodGroup);
  const bagsNeeded = post.bagsNeeded || 1;
  const isFulfilled = Boolean(post.isFulfilled);
  const isUrgent = post.urgency === "High" && !isFulfilled;
  const isMedium = post.urgency === "Medium" && !isFulfilled;
  const isHidden = Boolean(post.isHiddenByModeration);
  const urgencyLevelTitle = post.urgency?.trim() || "Standard";

  return (
    <View
      style={[
        styles.cardContainer,
        isUrgent && styles.cardUrgent,
        isMedium && styles.cardMedium,
      ]}
    >
      {/* Top Accent Gradient Bar for Urgent Requests */}
      {isUrgent && (
        <View style={styles.urgentTopBar} pointerEvents="none">
          <Svg height="4" width="100%">
            <Defs>
              <LinearGradient
                id={`admissionTopGrad_${post.id}`}
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <Stop offset="0%" stopColor={BLOOD_THEME.crimsonSolid} />
                <Stop offset="40%" stopColor={BLOOD_THEME.crimsonHighlight} />
                <Stop offset="75%" stopColor={BLOOD_THEME.orangeSolid} />
                <Stop offset="100%" stopColor={BLOOD_THEME.amberSolid} />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="100%"
              height="4"
              fill={`url(#admissionTopGrad_${post.id})`}
            />
          </Svg>
        </View>
      )}

      {/* Decorative Soft Watermark Heart */}
      <View style={styles.watermarkContainer} pointerEvents="none">
        <Feather name="heart" size={130} color={BLOOD_THEME.crimson} />
      </View>

      {/* 1. TOP BADGES: BLOOD GROUP, BAGS & MODERATION */}
      <View style={styles.topRow}>
        <View style={styles.bloodPill}>
          <Feather
            name="droplet"
            size={14}
            color={BLOOD_THEME.white}
            style={styles.dropletIcon}
          />
          <Text style={styles.bloodSymbolText}>{bloodSymbol}</Text>
        </View>

        <View style={styles.bagPill}>
          <Feather
            name="package"
            size={13.5}
            color={BLOOD_THEME.crimsonSolid}
            style={styles.bagIcon}
          />
          <Text style={styles.bagPillText}>
            {bagsNeeded} {bagsNeeded === 1 ? "Bag Required" : "Bags Required"}
          </Text>
        </View>

        {isHidden && (
          <View style={styles.hiddenBadge}>
            <Text style={styles.hiddenBadgeText}>Hidden by Moderation</Text>
          </View>
        )}
      </View>

      {/* 2. PATIENT ADMISSION SECTION */}
      <View style={styles.admissionSection}>
        <View style={styles.admissionLabelRow}>
          <Text style={styles.admissionLabel}>PATIENT NAME</Text>
        </View>

        <Text style={styles.patientName} numberOfLines={2}>
          {post.patientName || "Anonymous Patient"}
        </Text>
      </View>

      {/* 3. DIAGNOSIS CALLOUT CARD */}
      <View style={styles.diagnosisCard}>
        <Feather
          name="alert-triangle"
          size={16}
          color={BLOOD_THEME.crimson}
          style={styles.diagnosisIcon}
        />
        <Text style={styles.diagnosisText}>
          <Text style={styles.diagnosisPrefix}>Reason: </Text>
          <Text style={styles.diagnosisValue}>
            {post.patientCondition || "Critical blood transfusion needed"}
          </Text>
        </Text>
      </View>

      {/* 4. MEDICAL & PATIENT DETAILS NOTE */}
      {Boolean(post.details?.trim()) && (
        <View style={styles.detailsCard}>
          <View style={styles.detailsHeaderRow}>
            <Feather
              name="file-text"
              size={13}
              color={BLOOD_THEME.crimson}
              style={styles.detailsIcon}
            />
            <Text style={styles.detailsHeaderTitle}>
              PATIENT & MEDICAL DETAILS
            </Text>
          </View>
          <Text style={styles.detailsBodyText}>{post.details?.trim()}</Text>
        </View>
      )}

      {/* 5. TWO BENTO CARDS: URGENCY LEVEL & TARGET HOSPITAL */}
      <View style={styles.bentoRow}>
        <View
          style={[styles.bentoCard, isMedium && styles.bentoCardMedium]}
        >
          <View style={styles.bentoHeaderRow}>
            <Text
              style={[
                styles.urgencyBang,
                isMedium && styles.urgencyBangMedium,
              ]}
            >
              !{" "}
            </Text>
            <Text
              style={[
                styles.urgencyHeaderText,
                isMedium && styles.urgencyHeaderMedium,
              ]}
            >
              URGENCY LEVEL
            </Text>
          </View>
          <Text
            style={[
              styles.bentoPrimaryText,
              isMedium && styles.urgencyValueMedium,
            ]}
          >
            {urgencyLevelTitle}
          </Text>
          {isFulfilled && (
            <Text style={styles.bentoSubText} numberOfLines={1}>
              Donation completed
            </Text>
          )}
        </View>

        <View style={styles.bentoCard}>
          <View style={styles.bentoHeaderRow}>
            <Feather
              name="plus-square"
              size={12}
              color={BLOOD_THEME.crimson}
              style={styles.hospitalIcon}
            />
            <Text style={styles.hospitalHeaderText}>TARGET HOSPITAL</Text>
          </View>
          <Text style={styles.bentoPrimaryText} numberOfLines={1}>
            {parsedHospital.shortName}
          </Text>
          <Text style={styles.hospitalSubText} numberOfLines={1}>
            {parsedHospital.area}
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: BLOOD_THEME.roseWarmSurface,
    borderRadius: 28,
    borderWidth: 1.2,
    borderColor: BLOOD_THEME.roseBorder,
    padding: 18,
    position: "relative",
    overflow: "hidden",
    shadowColor: BLOOD_THEME.crimsonSolid,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 2,
  },
  cardUrgent: {
    borderWidth: 2,
    borderColor: BLOOD_THEME.roseStrongBorder,
    shadowColor: BLOOD_THEME.crimsonSolid,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 3,
  },
  cardMedium: {
    borderColor: BLOOD_THEME.amberBorder,
  },
  urgentTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    zIndex: 10,
  },
  watermarkContainer: {
    position: "absolute",
    right: -24,
    bottom: -24,
    opacity: 0.07,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  bloodPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.crimson,
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 22,
    shadowColor: BLOOD_THEME.crimson,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 2,
  },
  dropletIcon: {
    marginRight: 5,
  },
  bloodSymbolText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BLOOD_THEME.white,
    letterSpacing: 0.3,
  },
  bagPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.white,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
    paddingHorizontal: 13,
    paddingVertical: 7.5,
    borderRadius: 22,
  },
  bagIcon: {
    marginRight: 6,
  },
  bagPillText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: BLOOD_THEME.slate800,
    letterSpacing: -0.2,
  },
  hiddenBadge: {
    backgroundColor: BLOOD_THEME.amberTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.amberBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  hiddenBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: BLOOD_THEME.amberDarkText,
  },
  admissionSection: {
    marginTop: 18,
  },
  admissionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  admissionLabel: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BLOOD_THEME.crimson,
    letterSpacing: 0.8,
  },
  patientName: {
    fontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BLOOD_THEME.ink,
    letterSpacing: -0.4,
    marginTop: 4,
  },
  diagnosisCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha08,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
  },
  diagnosisIcon: {
    marginTop: 1.5,
  },
  diagnosisText: {
    fontFamily,
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  diagnosisPrefix: {
    fontWeight: "700",
    color: BLOOD_THEME.ink,
  },
  diagnosisValue: {
    fontWeight: "600",
    color: BLOOD_THEME.roseDarkText,
  },
  detailsCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha08,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 10,
  },
  detailsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  detailsIcon: {
    marginRight: 6,
  },
  detailsHeaderTitle: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BLOOD_THEME.crimson,
    letterSpacing: 0.5,
  },
  detailsBodyText: {
    fontFamily,
    fontSize: 12.5,
    lineHeight: 18,
    color: BLOOD_THEME.textBody,
    fontWeight: "500",
  },
  bentoRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha08,
    padding: 12,
    justifyContent: "center",
  },
  bentoCardMedium: {
    backgroundColor: BLOOD_THEME.amberTint,
    borderColor: BLOOD_THEME.amberBorder,
  },
  bentoHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  urgencyBang: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "900",
    color: BLOOD_THEME.crimson,
  },
  urgencyBangMedium: {
    color: BLOOD_THEME.amberDarkText,
  },
  urgencyHeaderText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BLOOD_THEME.crimson,
    letterSpacing: 0.5,
  },
  urgencyHeaderMedium: {
    color: BLOOD_THEME.amberDarkText,
  },
  urgencyValueMedium: {
    color: BLOOD_THEME.amberDarkText,
  },
  hospitalIcon: {
    marginRight: 4,
  },
  hospitalHeaderText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BLOOD_THEME.subtleText,
    letterSpacing: 0.5,
  },
  bentoPrimaryText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: BLOOD_THEME.ink,
    marginTop: 5,
    letterSpacing: -0.2,
  },
  bentoSubText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: BLOOD_THEME.emerald,
    marginTop: 2,
  },
  hospitalSubText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
    marginTop: 2,
  },
});
