import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { formatMonitorTime } from "@/features/system-monitor/system-monitor-logic";
import type {
  ClusterHealthState,
  SystemDiagnosticsResponse,
  SystemReadinessResult,
} from "@/features/system-monitor/types";
import { monoFont, SYSTEM_MONITOR_THEME } from "../constants";

interface ClusterHeroCardProps {
  clusterHealth: {
    state: ClusterHealthState;
    label: string;
    subtitle: string;
  };
  readiness?: SystemReadinessResult;
  diagnostics?: SystemDiagnosticsResponse;
}

function getBadgeTokens(state: ClusterHealthState) {
  switch (state) {
    case "operational":
      return {
        bg: SYSTEM_MONITOR_THEME.healthyBg,
        dot: SYSTEM_MONITOR_THEME.healthySolid,
        text: SYSTEM_MONITOR_THEME.healthyText,
      };
    case "degraded":
      return {
        bg: SYSTEM_MONITOR_THEME.degradedBg,
        dot: SYSTEM_MONITOR_THEME.degradedSolid,
        text: SYSTEM_MONITOR_THEME.degradedText,
      };
    case "unreachable":
      return {
        bg: SYSTEM_MONITOR_THEME.errorBg,
        dot: SYSTEM_MONITOR_THEME.errorSolid,
        text: SYSTEM_MONITOR_THEME.errorText,
      };
    default:
      return {
        bg: SYSTEM_MONITOR_THEME.surfaceMuted,
        dot: SYSTEM_MONITOR_THEME.slateMuted,
        text: SYSTEM_MONITOR_THEME.slate600,
      };
  }
}

function getSubsystemDotColor(
  status?: "healthy" | "degraded" | "unconfigured" | "error",
) {
  if (status === "healthy") return SYSTEM_MONITOR_THEME.healthySolid;
  if (status === "degraded" || status === "unconfigured") {
    return SYSTEM_MONITOR_THEME.degradedSolid;
  }
  if (status === "error") return SYSTEM_MONITOR_THEME.errorSolid;
  return SYSTEM_MONITOR_THEME.slateMuted;
}

export const ClusterHeroCard = memo(function ClusterHeroCard({
  clusterHealth,
  readiness,
  diagnostics,
}: ClusterHeroCardProps) {
  const badge = getBadgeTokens(clusterHealth.state);
  const latency =
    diagnostics?.overallLatencyMs ?? readiness?.latencyMs ?? 0;

  const db = diagnostics?.database;
  const cloudinary = diagnostics?.cloudinary;
  const brevo = diagnostics?.brevo;
  const runtime = diagnostics?.runtime;

  const isHighRam = runtime?.status === "degraded";

  const gatewayDotColor = readiness
    ? readiness.isOnline
      ? readiness.isDegraded || isHighRam
        ? SYSTEM_MONITOR_THEME.degradedSolid
        : SYSTEM_MONITOR_THEME.healthySolid
      : SYSTEM_MONITOR_THEME.errorSolid
    : SYSTEM_MONITOR_THEME.slateMuted;

  const gatewayValue = readiness
    ? readiness.isOnline
      ? readiness.isDegraded
        ? "503 DB Down"
        : isHighRam
          ? "High RAM"
          : "200 Ready"
      : "Unreachable"
    : "--";

  const dbValue = !db
    ? "--"
    : db.status === "error"
      ? "Error"
      : db.latencyMs > 0
        ? `${db.latencyMs}ms`
        : "Pool Active";

  const cloudinaryValue = !cloudinary
    ? "--"
    : cloudinary.status === "unconfigured"
      ? "Not Configured"
      : cloudinary.status === "error"
        ? "Error"
        : `${cloudinary.objectsCount} Assets`;

  const brevoValue = !brevo
    ? "--"
    : brevo.status === "unconfigured"
      ? "Not Configured"
      : brevo.status === "error"
        ? "Error"
        : `${brevo.creditsRemaining} left`;

  return (
    <View style={styles.statusHeroCard}>
      <View style={styles.heroTopRow}>
        <View style={[styles.pulsingBadge, { backgroundColor: badge.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: badge.dot }]} />
          <Text
            style={[styles.statusText, { color: badge.text }]}
            numberOfLines={1}
          >
            {clusterHealth.label}
          </Text>
        </View>

        <View style={styles.latencyWrap}>
          <Feather
            name="zap"
            size={12}
            color={
              latency > 500
                ? SYSTEM_MONITOR_THEME.degradedSolid
                : latency > 0
                  ? SYSTEM_MONITOR_THEME.healthySolid
                  : SYSTEM_MONITOR_THEME.slateMuted
            }
          />
          <Text style={styles.latencyText}>
            {latency > 0 ? `${latency} ms` : "--"}
          </Text>
        </View>
      </View>

      <View style={styles.titleRow}>
        <Text style={styles.heroTitle} numberOfLines={1}>
          UniCompanion Engine
        </Text>
        <View style={styles.envPill}>
          <Text style={styles.envPillText}>
            {(diagnostics?.environment || "production").toUpperCase()}
          </Text>
        </View>
      </View>

      <Text style={styles.heroDesc}>
        {clusterHealth.subtitle} • Uptime:{" "}
        {runtime?.uptimeFormatted || "--"}
      </Text>

      <View style={styles.serviceMatrixRows}>
        <View style={styles.serviceMatrixRow}>
          <View style={styles.serviceMatrixTile}>
            <View style={styles.matrixTileHeader}>
              <View
                style={[styles.matrixDot, { backgroundColor: gatewayDotColor }]}
              />
              <Text style={styles.matrixLabel} numberOfLines={1}>
                API Gateway
              </Text>
            </View>
            <Text style={styles.matrixStatus} numberOfLines={1}>
              {gatewayValue}
            </Text>
          </View>

          <View style={styles.serviceMatrixTile}>
            <View style={styles.matrixTileHeader}>
              <View
                style={[
                  styles.matrixDot,
                  { backgroundColor: getSubsystemDotColor(db?.status) },
                ]}
              />
              <Text style={styles.matrixLabel} numberOfLines={1}>
                PostgreSQL
              </Text>
            </View>
            <Text style={styles.matrixStatus} numberOfLines={1}>
              {dbValue}
            </Text>
          </View>
        </View>

        <View style={styles.serviceMatrixRow}>
          <View style={styles.serviceMatrixTile}>
            <View style={styles.matrixTileHeader}>
              <View
                style={[
                  styles.matrixDot,
                  { backgroundColor: getSubsystemDotColor(cloudinary?.status) },
                ]}
              />
              <Text style={styles.matrixLabel} numberOfLines={1}>
                Cloudinary
              </Text>
            </View>
            <Text style={styles.matrixStatus} numberOfLines={1}>
              {cloudinaryValue}
            </Text>
          </View>

          <View style={styles.serviceMatrixTile}>
            <View style={styles.matrixTileHeader}>
              <View
                style={[
                  styles.matrixDot,
                  { backgroundColor: getSubsystemDotColor(brevo?.status) },
                ]}
              />
              <Text style={styles.matrixLabel} numberOfLines={1}>
                Brevo REST v3
              </Text>
            </View>
            <Text style={styles.matrixStatus} numberOfLines={1}>
              {brevoValue}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.timestampRow}>
        <View style={styles.inlineInfo}>
          <Feather
            name="clock"
            size={12}
            color={SYSTEM_MONITOR_THEME.slateMuted}
          />
          <Text style={styles.timestampText} numberOfLines={1}>
            Last checked:{" "}
            {formatMonitorTime(diagnostics?.timestamp ?? readiness?.timestamp)}
          </Text>
        </View>

        {runtime && (
          <View style={styles.nodeBadge}>
            <Text style={styles.nodeBadgeText} numberOfLines={1}>
              Node {runtime.nodeVersion}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  statusHeroCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
    marginBottom: 22,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  pulsingBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
    flexShrink: 0,
  },
  statusText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  latencyWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: SYSTEM_MONITOR_THEME.cardSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    flexShrink: 0,
  },
  latencyText: {
    fontSize: 12,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.slate700,
    fontFamily: monoFont,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 3,
    flexWrap: "wrap",
  },
  heroTitle: {
    fontFamily: titleFontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.ink,
    letterSpacing: -0.3,
  },
  envPill: {
    backgroundColor: SYSTEM_MONITOR_THEME.violetBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.violetBorder,
  },
  envPillText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.violetAccent,
    letterSpacing: 0.5,
  },
  heroDesc: {
    fontFamily,
    fontSize: 12.5,
    color: SYSTEM_MONITOR_THEME.slate,
    lineHeight: 18,
    marginBottom: 14,
  },
  serviceMatrixRows: {
    gap: 8,
    marginBottom: 14,
  },
  serviceMatrixRow: {
    flexDirection: "row",
    gap: 8,
  },
  serviceMatrixTile: {
    flex: 1,
    backgroundColor: SYSTEM_MONITOR_THEME.cardSubtle,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.borderSubtle,
  },
  matrixTileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  matrixDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  matrixLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.slate,
    flex: 1,
  },
  matrixStatus: {
    fontSize: 11,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.ink,
    fontFamily: monoFont,
    paddingLeft: 11,
  },
  timestampRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: SYSTEM_MONITOR_THEME.borderSubtle,
    paddingTop: 12,
    gap: 8,
  },
  inlineInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  timestampText: {
    fontFamily,
    fontSize: 11.5,
    color: SYSTEM_MONITOR_THEME.slateMuted,
  },
  nodeBadge: {
    backgroundColor: SYSTEM_MONITOR_THEME.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  nodeBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.slate600,
    fontFamily: monoFont,
  },
});
