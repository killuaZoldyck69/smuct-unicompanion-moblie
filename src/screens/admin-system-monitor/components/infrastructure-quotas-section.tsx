import React, { memo } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/theme/typography";
import {
  computeFreePercent,
  computeProgressBarWidth,
  SYSTEM_MONITOR_LIMITS,
} from "@/features/system-monitor/system-monitor-logic";
import type {
  BrevoDiagnostics,
  CloudinaryDiagnostics,
  PostgresDiagnostics,
} from "@/features/system-monitor/types";
import { SYSTEM_MONITOR_THEME } from "../constants";

interface InfrastructureQuotasSectionProps {
  database?: PostgresDiagnostics;
  cloudinary?: CloudinaryDiagnostics;
  brevo?: BrevoDiagnostics;
  isLoading: boolean;
}

function getProgressColor(percent: number, defaultColor: string): string {
  if (percent > 90) return SYSTEM_MONITOR_THEME.errorSolid;
  if (percent > 75) return SYSTEM_MONITOR_THEME.degradedSolid;
  return defaultColor;
}

export const InfrastructureQuotasSection = memo(
  function InfrastructureQuotasSection({
    database,
    cloudinary,
    brevo,
    isLoading,
  }: InfrastructureQuotasSectionProps) {
    const dbStatusLabel = !database
      ? "--"
      : database.status === "healthy"
        ? "Connected"
        : database.status === "degraded"
          ? "Near Limit"
          : "Error";
    const dbStatusBg =
      database?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.blueBg
        : database?.status === "degraded"
          ? SYSTEM_MONITOR_THEME.degradedBg
          : database?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorBg
            : SYSTEM_MONITOR_THEME.surfaceMuted;
    const dbStatusColor =
      database?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.blueAccent
        : database?.status === "degraded"
          ? SYSTEM_MONITOR_THEME.degradedText
          : database?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorSolid
            : SYSTEM_MONITOR_THEME.slate;

    const cldStatusLabel = !cloudinary
      ? "--"
      : cloudinary.status === "healthy"
        ? "Linked"
        : cloudinary.status === "degraded"
          ? "High Load"
          : cloudinary.status === "unconfigured"
            ? "Setup"
            : "Error";
    const cldStatusBg =
      cloudinary?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.orangeBg
        : cloudinary?.status === "degraded" ||
            cloudinary?.status === "unconfigured"
          ? SYSTEM_MONITOR_THEME.degradedBg
          : cloudinary?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorBg
            : SYSTEM_MONITOR_THEME.surfaceMuted;
    const cldStatusColor =
      cloudinary?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.orangeAccent
        : cloudinary?.status === "degraded" ||
            cloudinary?.status === "unconfigured"
          ? SYSTEM_MONITOR_THEME.degradedText
          : cloudinary?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorSolid
            : SYSTEM_MONITOR_THEME.slate;

    const brevoStatusLabel = !brevo
      ? "--"
      : brevo.status === "healthy"
        ? "Active"
        : brevo.status === "degraded"
          ? "Low Quota"
          : brevo.status === "unconfigured"
            ? "Setup"
            : "Error";
    const brevoStatusBg =
      brevo?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.healthyBg
        : brevo?.status === "degraded" || brevo?.status === "unconfigured"
          ? SYSTEM_MONITOR_THEME.degradedBg
          : brevo?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorBg
            : SYSTEM_MONITOR_THEME.surfaceMuted;
    const brevoStatusColor =
      brevo?.status === "healthy"
        ? SYSTEM_MONITOR_THEME.healthyAccent
        : brevo?.status === "degraded" || brevo?.status === "unconfigured"
          ? SYSTEM_MONITOR_THEME.degradedText
          : brevo?.status === "error"
            ? SYSTEM_MONITOR_THEME.errorSolid
            : SYSTEM_MONITOR_THEME.slate;

    return (
      <View>
        <Text style={[styles.sectionLabel, { marginTop: 24 }]}>
          INFRASTRUCTURE STORAGE & QUOTAS
        </Text>

        <View style={styles.metricGrid}>
          {/* PostgreSQL Database Card */}
          <View style={styles.bentoMetricCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardHeaderLeft}>
                <View
                  style={[
                    styles.metricIconWrap,
                    { backgroundColor: SYSTEM_MONITOR_THEME.blueBg },
                  ]}
                >
                  <Feather
                    name="database"
                    size={18}
                    color={SYSTEM_MONITOR_THEME.blueAccent}
                  />
                </View>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.metricCardTitle}>
                    PostgreSQL Database
                  </Text>
                  <Text style={styles.metricCardSubtitle}>
                    Prisma Connection Pool
                  </Text>
                </View>
              </View>

              <View
                style={[styles.statusPill, { backgroundColor: dbStatusBg }]}
              >
                <Text style={[styles.statusPillText, { color: dbStatusColor }]}>
                  {dbStatusLabel}
                </Text>
              </View>
            </View>

            {isLoading ? (
              <ActivityIndicator
                size="small"
                color={SYSTEM_MONITOR_THEME.blueAccent}
                style={styles.loader}
              />
            ) : !database || database.status === "error" ? (
              <Text style={styles.cardErrorText}>
                {database?.error || "Database telemetry unavailable."}
              </Text>
            ) : (
              <>
                <View style={styles.statMetricRow}>
                  <Text style={styles.statMainValue}>
                    {database.usedFormatted}
                  </Text>
                  <Text style={styles.statLimitLabel}>
                    Limit:{" "}
                    {database.limitFormatted ||
                      SYSTEM_MONITOR_LIMITS.defaultPostgresLimitLabel}
                  </Text>
                </View>

                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${computeProgressBarWidth(database.percentUsed)}%`,
                        backgroundColor: getProgressColor(
                          database.percentUsed,
                          SYSTEM_MONITOR_THEME.blueAccent,
                        ),
                      },
                    ]}
                  />
                </View>

                <View style={styles.cardMetaRow}>
                  <Text style={styles.cardMetaLeft}>
                    {database.remainingFormatted} available (
                    {computeFreePercent(database.percentUsed)}% free)
                  </Text>
                  <Text style={styles.cardMetaRight}>
                    {database.activeConnections} active conns •{" "}
                    {database.totalTables} tables
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Cloudinary Media CDN Card */}
          <View style={styles.bentoMetricCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardHeaderLeft}>
                <View
                  style={[
                    styles.metricIconWrap,
                    { backgroundColor: SYSTEM_MONITOR_THEME.orangeBg },
                  ]}
                >
                  <Feather
                    name="image"
                    size={18}
                    color={SYSTEM_MONITOR_THEME.orangeAccent}
                  />
                </View>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.metricCardTitle}>
                    Cloudinary Media CDN
                  </Text>
                  <Text style={styles.metricCardSubtitle}>
                    Assets & Image Pipeline
                  </Text>
                </View>
              </View>

              <View
                style={[styles.statusPill, { backgroundColor: cldStatusBg }]}
              >
                <Text
                  style={[styles.statusPillText, { color: cldStatusColor }]}
                >
                  {cldStatusLabel}
                </Text>
              </View>
            </View>

            {isLoading ? (
              <ActivityIndicator
                size="small"
                color={SYSTEM_MONITOR_THEME.orangeAccent}
                style={styles.loader}
              />
            ) : !cloudinary ||
              cloudinary.status === "error" ||
              cloudinary.status === "unconfigured" ? (
              <Text style={styles.cardErrorText}>
                {cloudinary?.error || "Cloudinary usage metrics unavailable."}
              </Text>
            ) : (
              <>
                <View style={styles.statMetricRow}>
                  <Text style={styles.statMainValue}>
                    {cloudinary.storageUsedFormatted}
                  </Text>
                  <Text style={styles.statLimitLabel}>
                    {cloudinary.objectsCount} Assets Stored
                  </Text>
                </View>

                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${computeProgressBarWidth(cloudinary.creditsPercentUsed)}%`,
                        backgroundColor: getProgressColor(
                          cloudinary.creditsPercentUsed,
                          SYSTEM_MONITOR_THEME.orangeAccent,
                        ),
                      },
                    ]}
                  />
                </View>

                <View style={styles.cardMetaRow}>
                  <Text style={styles.cardMetaLeft}>
                    {cloudinary.creditsRemaining} credits left of{" "}
                    {cloudinary.creditsLimit}
                  </Text>
                  <Text style={styles.cardMetaRight}>
                    Plan: {cloudinary.plan || "Free"} • Auto CDN
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Brevo Mail Engine Card */}
          <View style={styles.bentoMetricCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardHeaderLeft}>
                <View
                  style={[
                    styles.metricIconWrap,
                    { backgroundColor: SYSTEM_MONITOR_THEME.healthyBg },
                  ]}
                >
                  <Feather
                    name="mail"
                    size={18}
                    color={SYSTEM_MONITOR_THEME.healthyAccent}
                  />
                </View>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.metricCardTitle}>Brevo Mail Engine</Text>
                  <Text style={styles.metricCardSubtitle} numberOfLines={1}>
                    REST API v3 • {brevo?.accountEmail || "Email Dispatcher"}
                  </Text>
                </View>
              </View>

              <View
                style={[styles.statusPill, { backgroundColor: brevoStatusBg }]}
              >
                <Text
                  style={[styles.statusPillText, { color: brevoStatusColor }]}
                >
                  {brevoStatusLabel}
                </Text>
              </View>
            </View>

            {isLoading ? (
              <ActivityIndicator
                size="small"
                color={SYSTEM_MONITOR_THEME.healthyAccent}
                style={styles.loader}
              />
            ) : !brevo ||
              brevo.status === "error" ||
              brevo.status === "unconfigured" ? (
              <Text style={styles.cardErrorText}>
                {brevo?.error || "Brevo quota telemetry unavailable."}
              </Text>
            ) : (
              <>
                <View style={styles.statMetricRow}>
                  <Text style={styles.statMainValue}>
                    {brevo.creditsRemaining}{" "}
                    <Text style={styles.statUnit}>credits remaining</Text>
                  </Text>
                  <Text style={styles.statLimitLabel}>
                    {brevo.dailyCreditLimit}/day ({brevo.planType || "Free"})
                  </Text>
                </View>

                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${computeProgressBarWidth(brevo.creditsPercentUsed)}%`,
                        backgroundColor: getProgressColor(
                          brevo.creditsPercentUsed,
                          SYSTEM_MONITOR_THEME.healthyAccent,
                        ),
                      },
                    ]}
                  />
                </View>

                <View style={styles.cardMetaRow}>
                  <Text style={styles.cardMetaLeft}>
                    Relay Status: {brevo.relayStatus || "Standard"}
                  </Text>
                  <Text style={styles.cardMetaRight}>
                    {brevo.error ? brevo.error : "Quota resets daily"}
                  </Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  sectionLabel: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: SYSTEM_MONITOR_THEME.slate,
    marginBottom: 10,
  },
  metricGrid: {
    gap: 12,
    marginBottom: 24,
  },
  bentoMetricCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 8,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  cardTitleWrap: {
    flex: 1,
  },
  metricIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  metricCardTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.ink,
  },
  metricCardSubtitle: {
    fontFamily,
    fontSize: 11,
    color: SYSTEM_MONITOR_THEME.slate,
    marginTop: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  loader: {
    marginVertical: 14,
    alignSelf: "flex-start",
  },
  cardErrorText: {
    fontFamily,
    fontSize: 12,
    color: SYSTEM_MONITOR_THEME.slate600,
    paddingVertical: 6,
    lineHeight: 17,
  },
  statMetricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 6,
    flexWrap: "wrap",
    gap: 6,
  },
  statMainValue: {
    fontSize: 18,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.ink,
    letterSpacing: -0.3,
  },
  statUnit: {
    fontSize: 12,
    fontWeight: "600",
    color: SYSTEM_MONITOR_THEME.slate,
  },
  statLimitLabel: {
    fontFamily,
    fontSize: 11.5,
    color: SYSTEM_MONITOR_THEME.slate,
    fontWeight: "500",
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
  cardMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: SYSTEM_MONITOR_THEME.cardSubtle,
    flexWrap: "wrap",
    gap: 4,
  },
  cardMetaLeft: {
    fontFamily,
    fontSize: 11,
    color: SYSTEM_MONITOR_THEME.slate,
    fontWeight: "500",
  },
  cardMetaRight: {
    fontFamily,
    fontSize: 10.5,
    color: SYSTEM_MONITOR_THEME.slateMuted,
    fontWeight: "600",
  },
});
