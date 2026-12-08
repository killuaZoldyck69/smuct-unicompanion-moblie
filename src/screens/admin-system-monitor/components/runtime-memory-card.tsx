import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/theme/typography";
import {
  computeProgressBarWidth,
  SYSTEM_MONITOR_LIMITS,
} from "@/features/system-monitor/system-monitor-logic";
import type {
  PostgresDiagnostics,
  RuntimeDiagnostics,
} from "@/features/system-monitor/types";
import { monoFont, SYSTEM_MONITOR_THEME } from "../constants";

interface RuntimeMemoryCardProps {
  runtime?: RuntimeDiagnostics;
  database?: PostgresDiagnostics;
}

export const RuntimeMemoryCard = memo(function RuntimeMemoryCard({
  runtime,
  database,
}: RuntimeMemoryCardProps) {
  const ramPercent = runtime?.memory?.percentContainerRam ?? 0;
  const isCriticalRam = ramPercent > 85;
  const isHighRam = ramPercent > 70;

  const badgeBg = isCriticalRam
    ? SYSTEM_MONITOR_THEME.errorBg
    : isHighRam
      ? SYSTEM_MONITOR_THEME.degradedBg
      : SYSTEM_MONITOR_THEME.healthyBg;

  const badgeColor = isCriticalRam
    ? SYSTEM_MONITOR_THEME.errorSolid
    : isHighRam
      ? SYSTEM_MONITOR_THEME.degradedSolid
      : SYSTEM_MONITOR_THEME.healthySolid;

  const capacityTagBg = isHighRam
    ? SYSTEM_MONITOR_THEME.degradedBg
    : SYSTEM_MONITOR_THEME.healthyBg;

  const capacityTagColor = isHighRam
    ? SYSTEM_MONITOR_THEME.degradedAccent
    : SYSTEM_MONITOR_THEME.healthyAccent;

  return (
    <View>
      <Text style={styles.sectionLabel}>SERVER RUNTIME & MEMORY</Text>
      <View style={styles.runtimeCard}>
        <View style={styles.runtimeHeaderRow}>
          <View style={styles.runtimeLeftGroup}>
            <View
              style={[
                styles.smallIconWrap,
                { backgroundColor: SYSTEM_MONITOR_THEME.blueBg },
              ]}
            >
              <Feather
                name="cpu"
                size={17}
                color={SYSTEM_MONITOR_THEME.blueSolid}
              />
            </View>
            <View style={styles.runtimeTitleWrap}>
              <Text style={styles.runtimeTitle}>Server Container RAM</Text>
              <Text style={styles.runtimeSubtitle}>
                {runtime?.memory?.rssFormatted || "--"} used of{" "}
                {runtime?.memory?.containerLimitFormatted ||
                  SYSTEM_MONITOR_LIMITS.defaultServerRamLimitLabel}{" "}
                limit
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.runtimePercentageBadge,
              { backgroundColor: badgeBg },
            ]}
          >
            <Text style={[styles.runtimeBadgeText, { color: badgeColor }]}>
              {runtime ? `${ramPercent}%` : "--"}
            </Text>
          </View>
        </View>

        <View style={[styles.progressBarTrack, { marginVertical: 12 }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${computeProgressBarWidth(ramPercent)}%`,
                backgroundColor: badgeColor,
              },
            ]}
          />
        </View>

        <View style={styles.v8HeapRow}>
          <Text style={styles.v8HeapText} numberOfLines={1}>
            Active V8 Heap: {runtime?.memory?.heapUsedFormatted || "--"} of{" "}
            {runtime?.memory?.heapTotalFormatted || "--"} allocated
          </Text>

          <View
            style={[styles.capacityTag, { backgroundColor: capacityTagBg }]}
          >
            <Text style={[styles.capacityTagText, { color: capacityTagColor }]}>
              {!runtime
                ? "Awaiting Data"
                : isHighRam
                  ? "High Memory"
                  : "Healthy Capacity"}
            </Text>
          </View>
        </View>

        <View style={styles.runtimeDivider} />

        <View style={styles.runtimeDetailGrid}>
          <View style={styles.detailCol}>
            <Text style={styles.detailLabel}>PLATFORM</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {runtime ? `${runtime.platform} (${runtime.arch})` : "--"}
            </Text>
          </View>

          <View style={styles.detailCol}>
            <Text style={styles.detailLabel}>SERVER UPTIME</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {runtime?.uptimeFormatted || "--"}
            </Text>
          </View>

          <View style={styles.detailCol}>
            <Text style={styles.detailLabel}>DB TABLES</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {database && database.status !== "error"
                ? `${database.totalTables} public tables`
                : "--"}
            </Text>
          </View>
        </View>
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
  runtimeCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
    marginBottom: 24,
  },
  runtimeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  runtimeLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  runtimeTitleWrap: {
    flex: 1,
  },
  smallIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
  },
  runtimeTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.ink,
  },
  runtimeSubtitle: {
    fontFamily,
    fontSize: 11.5,
    color: SYSTEM_MONITOR_THEME.slate,
    marginTop: 2,
  },
  runtimePercentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  runtimeBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    fontFamily: monoFont,
  },
  progressBarTrack: {
    width: "100%",
    height: 5,
    borderRadius: 3,
    backgroundColor: SYSTEM_MONITOR_THEME.surfaceMuted,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  v8HeapRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  v8HeapText: {
    fontFamily,
    fontSize: 11,
    color: SYSTEM_MONITOR_THEME.slate,
    flexShrink: 1,
  },
  capacityTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  capacityTagText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
  },
  runtimeDivider: {
    height: 1,
    backgroundColor: SYSTEM_MONITOR_THEME.divider,
    marginVertical: 12,
  },
  runtimeDetailGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  detailCol: {
    flex: 1,
  },
  detailLabel: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.slateMuted,
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  detailValue: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.slate700,
  },
});
