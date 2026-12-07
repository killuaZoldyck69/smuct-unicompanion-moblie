import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { BLOOD_THEME, type BloodFeedCounts, fontFamily } from "../constants";

export interface BloodHeroCardProps {
  counts: BloodFeedCounts;
  selectedFilter?: string;
  urgentHospital?: string;
  urgentBloodGroup?: string;
  onPressStat?: (type: "ALL" | "ACTIVE" | "FULFILLED" | "URGENT") => void;
}

export const BloodHeroCard = React.memo(function BloodHeroCard({
  counts,
  selectedFilter = "ACTIVE",
  urgentHospital,
  urgentBloodGroup,
  onPressStat,
}: BloodHeroCardProps) {
  const hasUrgent = counts.urgent > 0;
  const isUrgentSelected = selectedFilter === "URGENT";
  const isActiveSelected = selectedFilter === "ACTIVE";
  const isFulfilledSelected = selectedFilter === "FULFILLED";

  const criticalTitle = hasUrgent
    ? `${counts.urgent} Critical Request${counts.urgent > 1 ? "s" : ""}`
    : "No Urgent Requests";

  let criticalDesc = "All current requests are stable";
  if (hasUrgent) {
    if (urgentBloodGroup && urgentHospital) {
      criticalDesc = `${urgentBloodGroup} needed at ${urgentHospital}`;
    } else if (urgentHospital) {
      criticalDesc = `Required at ${urgentHospital}`;
    } else if (urgentBloodGroup) {
      criticalDesc = `${urgentBloodGroup} blood required immediately`;
    } else {
      criticalDesc = "Immediate blood required";
    }
  }

  const handleEmergencyPress = () => {
    onPressStat?.("URGENT");
  };

  return (
    <View style={styles.container}>
      {/* 1. LEFT FEATURED HERO CARD: EMERGENCY BROADCAST */}
      <TouchableOpacity
        style={[
          styles.emergencyCard,
          isUrgentSelected && styles.emergencyCardSelected,
        ]}
        onPress={handleEmergencyPress}
        activeOpacity={0.88}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ selected: isUrgentSelected }}
        accessibilityLabel={`${criticalTitle}, ${criticalDesc}. Tap to filter urgent requests.`}
      >
        {/* Top Accent Gradient Bar */}
        <View style={styles.emergencyTopBar} pointerEvents="none">
          <Svg height="4" width="100%">
            <Defs>
              <LinearGradient
                id="heroEmergencyTopGrad"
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
              fill="url(#heroEmergencyTopGrad)"
            />
          </Svg>
        </View>

        <View style={styles.emergencyTopRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.emergencyTag} numberOfLines={1}>
            EMERGENCY BROADCAST
          </Text>
        </View>

        <View style={styles.emergencyContent}>
          <Text style={styles.criticalTitle} numberOfLines={2}>
            {criticalTitle}
          </Text>

          <Text style={styles.criticalDesc} numberOfLines={2}>
            {criticalDesc}
          </Text>
        </View>
      </TouchableOpacity>

      {/* 2. RIGHT STACKED BENTO CELLS: ACTIVE & FULFILLED */}
      <View style={styles.rightStack}>
        {/* Active Cell */}
        <TouchableOpacity
          style={[
            styles.rightCard,
            styles.activeCard,
            isActiveSelected && styles.activeCardSelected,
          ]}
          onPress={() => onPressStat?.("ACTIVE")}
          activeOpacity={0.78}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isActiveSelected }}
          accessibilityLabel={`Active requests: ${counts.active} requests`}
        >
          <View style={styles.rightCardHeader}>
            <Text style={styles.rightCardTitle}>Active</Text>
            <View style={styles.dropletIconCircle}>
              <Feather
                name="droplet"
                size={13}
                color={BLOOD_THEME.crimsonSolid}
              />
            </View>
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLargeNumber}>{counts.active}</Text>
            <Text style={styles.statSubText}>requests</Text>
          </View>
        </TouchableOpacity>

        {/* Fulfilled Cell */}
        <TouchableOpacity
          style={[
            styles.rightCard,
            styles.fulfilledCard,
            isFulfilledSelected && styles.fulfilledCardSelected,
          ]}
          onPress={() => onPressStat?.("FULFILLED")}
          activeOpacity={0.78}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ selected: isFulfilledSelected }}
          accessibilityLabel={`Fulfilled requests: ${counts.fulfilled} completed`}
        >
          <View style={styles.rightCardHeader}>
            <Text style={styles.rightCardTitle}>Fulfilled</Text>
            <View style={styles.checkIconCircle}>
              <Feather
                name="check-circle"
                size={13}
                color={BLOOD_THEME.blueAccent}
              />
            </View>
          </View>

          <View style={styles.statRow}>
            <Text style={styles.statLargeNumber}>{counts.fulfilled}</Text>
            <Text style={styles.statSubText}>completed</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
    alignItems: "stretch",
  },
  emergencyCard: {
    flex: 1.6,
    backgroundColor: BLOOD_THEME.roseBg,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: BLOOD_THEME.roseStrongBorder,
    justifyContent: "center",
    gap: 8,
    position: "relative",
    overflow: "hidden",
    ...BLOOD_THEME.urgentShadow,
  },
  emergencyCardSelected: {
    borderColor: BLOOD_THEME.crimson,
    backgroundColor: BLOOD_THEME.roseSoftSurface,
  },
  emergencyTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    zIndex: 10,
  },
  emergencyTopRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 0,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BLOOD_THEME.crimsonHighlight,
    marginRight: 6,
  },
  emergencyTag: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: BLOOD_THEME.crimsonDeep,
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  emergencyContent: {
    justifyContent: "center",
    paddingTop: 0,
  },
  criticalTitle: {
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: BLOOD_THEME.ink,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  criticalDesc: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: BLOOD_THEME.textSecondary,
    lineHeight: 17,
  },
  rightStack: {
    flex: 1,
    gap: 8,
  },
  rightCard: {
    flex: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: "space-between",
    borderWidth: 1.5,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
  },
  activeCard: {
    backgroundColor: BLOOD_THEME.roseBg,
    borderColor: BLOOD_THEME.roseBorder,
  },
  activeCardSelected: {
    borderColor: BLOOD_THEME.crimson,
    backgroundColor: BLOOD_THEME.roseSoftSurface,
  },
  fulfilledCard: {
    backgroundColor: BLOOD_THEME.blueTint,
    borderColor: BLOOD_THEME.blueSoft,
  },
  fulfilledCardSelected: {
    borderColor: BLOOD_THEME.blueAccent,
    backgroundColor: BLOOD_THEME.blueSoft,
  },
  rightCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  rightCardTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.textBody,
  },
  dropletIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BLOOD_THEME.roseSoftBorder,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha20,
  },
  checkIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BLOOD_THEME.blueSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.blueAlpha20,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
  },
  statLargeNumber: {
    fontFamily,
    fontSize: 22,
    fontWeight: "800",
    color: BLOOD_THEME.ink,
    letterSpacing: -0.3,
  },
  statSubText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
  },
});
