import React, { memo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/theme/typography";
import { formatMonitorTime } from "@/features/system-monitor/system-monitor-logic";
import type { MaintenanceCleanupResult } from "@/features/system-monitor/types";
import { monoFont, SYSTEM_MONITOR_THEME } from "../constants";

interface MaintenanceCleanupCardProps {
  isCleaningUp: boolean;
  isOffline: boolean;
  lastCleanupResult: MaintenanceCleanupResult | null;
  onPressRunCleanup: () => void;
}

export const MaintenanceCleanupCard = memo(function MaintenanceCleanupCard({
  isCleaningUp,
  isOffline,
  lastCleanupResult,
  onPressRunCleanup,
}: MaintenanceCleanupCardProps) {
  const isDisabled = isCleaningUp || isOffline;

  return (
    <View>
      <Text style={styles.sectionLabel}>SECURITY & DATA MAINTENANCE</Text>
      <View style={styles.maintenanceCard}>
        <View style={styles.maintenanceHeaderRow}>
          <View style={styles.cleanIconWrap}>
            <Feather
              name="shield"
              size={20}
              color={SYSTEM_MONITOR_THEME.navy}
            />
          </View>
          <View style={styles.maintenanceTextWrap}>
            <Text style={styles.maintenanceTitle}>
              Stale Data & Session Purge
            </Text>
            <Text style={styles.maintenanceDesc}>
              Cleans up unverified abandoned accounts (&gt;24h), expired OTP
              verification tokens, and invalid sessions.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.runCleanupBtn, isDisabled && styles.btnDisabled]}
          onPress={onPressRunCleanup}
          disabled={isDisabled}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Run Security Cleanup Now"
          accessibilityState={{ disabled: isDisabled, busy: isCleaningUp }}
        >
          {isCleaningUp ? (
            <ActivityIndicator
              size="small"
              color={SYSTEM_MONITOR_THEME.white}
            />
          ) : (
            <>
              <Feather
                name="play"
                size={15}
                color={SYSTEM_MONITOR_THEME.white}
              />
              <Text style={styles.runCleanupBtnText}>
                {isOffline ? "Offline — Reconnect to Run" : "Run Security Cleanup Now"}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {lastCleanupResult && (
          <View style={styles.cleanupResultBox}>
            <View style={styles.resultHeaderRow}>
              <Text style={styles.resultTitle}>Last Cleanup Results</Text>
              <Text style={styles.resultCutoffText}>
                Cutoff: {formatMonitorTime(lastCleanupResult.cutoffTime)}
              </Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>
                • Abandoned Unverified Users Purged:
              </Text>
              <Text style={styles.resultVal}>
                {lastCleanupResult.unverifiedUsersDeleted}
              </Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>
                • Expired Verification OTPs Purged:
              </Text>
              <Text style={styles.resultVal}>
                {lastCleanupResult.expiredVerificationsDeleted}
              </Text>
            </View>
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>• Expired Sessions Purged:</Text>
              <Text style={styles.resultVal}>
                {lastCleanupResult.expiredSessionsDeleted}
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: SYSTEM_MONITOR_THEME.slate,
    marginBottom: 10,
  },
  maintenanceCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
  },
  maintenanceHeaderRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  cleanIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  maintenanceTextWrap: {
    flex: 1,
  },
  maintenanceTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.ink,
  },
  maintenanceDesc: {
    fontFamily,
    fontSize: 12.5,
    color: SYSTEM_MONITOR_THEME.slate,
    lineHeight: 18,
    marginTop: 2,
  },
  runCleanupBtn: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.navy,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 8,
  },
  runCleanupBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.white,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  cleanupResultBox: {
    marginTop: 14,
    padding: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.cardSubtle,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
  },
  resultHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 6,
  },
  resultTitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.ink,
  },
  resultCutoffText: {
    fontSize: 10,
    color: SYSTEM_MONITOR_THEME.slateMuted,
    fontFamily: monoFont,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 8,
  },
  resultLabel: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    color: SYSTEM_MONITOR_THEME.slate,
  },
  resultVal: {
    fontSize: 11.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.ink,
    fontFamily: monoFont,
  },
});
