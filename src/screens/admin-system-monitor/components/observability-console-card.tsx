import React, { memo } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { fontFamily } from "@/theme/typography";
import {
  formatMonitorTime,
  LOG_FILTERS,
} from "@/features/system-monitor/system-monitor-logic";
import type {
  LogFilter,
  SystemLogItem,
} from "@/features/system-monitor/types";
import { monoFont, SYSTEM_MONITOR_THEME } from "../constants";

interface ObservabilityConsoleCardProps {
  logs: readonly SystemLogItem[];
  filteredLogs: readonly SystemLogItem[];
  selectedLogFilter: LogFilter;
  onSelectFilter: (filter: LogFilter) => void;
  isLoading: boolean;
  isError: boolean;
  isOffline: boolean;
}

function getLevelBadgeColor(level: SystemLogItem["level"]): string {
  if (level === "SUCCESS") return SYSTEM_MONITOR_THEME.healthySolid;
  if (level === "WARN") return SYSTEM_MONITOR_THEME.degradedSolid;
  if (level === "SYSTEM") return SYSTEM_MONITOR_THEME.purpleSolid;
  return SYSTEM_MONITOR_THEME.skySolid;
}

export const ObservabilityConsoleCard = memo(function ObservabilityConsoleCard({
  logs,
  filteredLogs,
  selectedLogFilter,
  onSelectFilter,
  isLoading,
  isError,
  isOffline,
}: ObservabilityConsoleCardProps) {
  return (
    <View>
      <View style={styles.logsSectionHeader}>
        <Text style={styles.logsSectionLabel} numberOfLines={1}>
          SYSTEM OBSERVABILITY
        </Text>
        <View
          style={[
            styles.liveStreamBadge,
            isOffline && styles.liveStreamBadgePaused,
          ]}
        >
          <View
            style={[
              styles.liveStreamDot,
              isOffline && styles.liveStreamDotPaused,
            ]}
          />
          <Text
            style={[
              styles.liveStreamText,
              isOffline && styles.liveStreamTextPaused,
            ]}
          >
            {isOffline ? "PAUSED" : "LIVE"}
          </Text>
        </View>
      </View>

      <View style={styles.terminalCard}>
        <View style={styles.terminalHeader}>
          <View style={styles.terminalDots}>
            <View
              style={[
                styles.termDot,
                { backgroundColor: SYSTEM_MONITOR_THEME.errorSolid },
              ]}
            />
            <View
              style={[
                styles.termDot,
                { backgroundColor: SYSTEM_MONITOR_THEME.degradedSolid },
              ]}
            />
            <View
              style={[
                styles.termDot,
                { backgroundColor: SYSTEM_MONITOR_THEME.healthySolid },
              ]}
            />
            <Text style={styles.terminalTitle}>engine.diagnostics.log</Text>
          </View>

          <View style={styles.terminalCountBadge}>
            <Text style={styles.terminalCountText}>{logs.length} events</Text>
          </View>
        </View>

        <View
          style={styles.logFiltersStrip}
          accessibilityRole="tablist"
          accessibilityLabel="Filter system telemetry logs by service"
        >
          {LOG_FILTERS.map((filterKey) => {
            const isActive = selectedLogFilter === filterKey;
            return (
              <TouchableOpacity
                key={filterKey}
                style={[
                  styles.logFilterChip,
                  isActive && styles.logFilterChipActive,
                ]}
                onPress={() => onSelectFilter(filterKey)}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Filter logs by ${filterKey}`}
              >
                <Text
                  style={[
                    styles.logFilterText,
                    isActive && styles.logFilterTextActive,
                  ]}
                >
                  {filterKey}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView
          style={styles.terminalScroll}
          contentContainerStyle={styles.terminalScrollContent}
          nestedScrollEnabled={true}
          showsVerticalScrollIndicator={true}
          persistentScrollbar={true}
          indicatorStyle="white"
        >
          {isLoading ? (
            <View style={styles.terminalLoading}>
              <ActivityIndicator
                size="small"
                color={SYSTEM_MONITOR_THEME.healthySolid}
              />
              <Text style={styles.terminalLoadingText}>
                Streaming cluster telemetry...
              </Text>
            </View>
          ) : isError && logs.length === 0 ? (
            <Text style={styles.terminalEmptyText}>
              Telemetry stream unavailable. Pull down or tap retry above.
            </Text>
          ) : filteredLogs.length === 0 ? (
            <Text style={styles.terminalEmptyText}>
              No log events matching filter &quot;{selectedLogFilter}&quot;.
            </Text>
          ) : (
            filteredLogs.map((log) => (
              <View key={log.id} style={styles.logRow}>
                <View style={styles.logMetaRow}>
                  <Text
                    style={[
                      styles.logLevelBadge,
                      { color: getLevelBadgeColor(log.level) },
                    ]}
                  >
                    [{log.level}]
                  </Text>
                  <Text style={styles.logServiceTag}>[{log.service}]</Text>
                  <Text style={styles.logTimestamp}>
                    {formatMonitorTime(log.timestamp)}
                  </Text>
                </View>
                <Text style={styles.logMessage}>{log.message}</Text>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.terminalFooterBar}>
          <Text style={styles.terminalFooterText}>
            Showing {filteredLogs.length} of {logs.length} events • Scroll
            inside console to inspect full logs
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  logsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 8,
  },
  logsSectionLabel: {
    flex: 1,
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: SYSTEM_MONITOR_THEME.slate,
  },
  liveStreamBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.healthyBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    gap: 5,
    flexShrink: 0,
  },
  liveStreamBadgePaused: {
    backgroundColor: SYSTEM_MONITOR_THEME.degradedBg,
  },
  liveStreamDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: SYSTEM_MONITOR_THEME.healthySolid,
  },
  liveStreamDotPaused: {
    backgroundColor: SYSTEM_MONITOR_THEME.degradedSolid,
  },
  liveStreamText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.healthyAccent,
    letterSpacing: 0.5,
  },
  liveStreamTextPaused: {
    color: SYSTEM_MONITOR_THEME.degradedText,
  },
  terminalCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.terminalBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.terminalBorder,
    overflow: "hidden",
    marginBottom: 4,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
  },
  terminalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: SYSTEM_MONITOR_THEME.terminalHeaderBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: SYSTEM_MONITOR_THEME.terminalBorder,
  },
  terminalDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  termDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  terminalTitle: {
    fontSize: 11.5,
    fontWeight: "600",
    color: SYSTEM_MONITOR_THEME.terminalMuted,
    fontFamily: monoFont,
    marginLeft: 4,
  },
  terminalCountBadge: {
    backgroundColor: SYSTEM_MONITOR_THEME.terminalChipBg,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  terminalCountText: {
    fontSize: 10,
    color: SYSTEM_MONITOR_THEME.terminalMuted,
    fontFamily: monoFont,
  },
  logFiltersStrip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: SYSTEM_MONITOR_THEME.terminalSubBarBg,
    borderBottomWidth: 1,
    borderBottomColor: SYSTEM_MONITOR_THEME.terminalBorder,
    gap: 6,
    flexWrap: "wrap",
  },
  logFilterChip: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: SYSTEM_MONITOR_THEME.terminalChipBg,
  },
  logFilterChipActive: {
    backgroundColor: SYSTEM_MONITOR_THEME.terminalChipActiveBg,
  },
  logFilterText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.terminalMuted,
    letterSpacing: 0.3,
  },
  logFilterTextActive: {
    color: SYSTEM_MONITOR_THEME.white,
  },
  terminalScroll: {
    height: 270,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  terminalScrollContent: {
    paddingBottom: 8,
  },
  terminalLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 24,
  },
  terminalLoadingText: {
    fontSize: 12,
    color: SYSTEM_MONITOR_THEME.terminalMuted,
    fontFamily: monoFont,
  },
  terminalEmptyText: {
    fontSize: 12,
    color: SYSTEM_MONITOR_THEME.terminalSubtle,
    textAlign: "center",
    paddingVertical: 24,
    fontFamily: monoFont,
  },
  logRow: {
    marginBottom: 8,
    paddingBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: SYSTEM_MONITOR_THEME.terminalHeaderBg,
  },
  logMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 3,
  },
  logLevelBadge: {
    fontSize: 10.5,
    fontWeight: "800",
    fontFamily: monoFont,
  },
  logServiceTag: {
    fontSize: 10,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.terminalMuted,
    fontFamily: monoFont,
  },
  logTimestamp: {
    fontSize: 9.5,
    color: SYSTEM_MONITOR_THEME.terminalSubtle,
    marginLeft: "auto",
    fontFamily: monoFont,
  },
  logMessage: {
    fontSize: 11,
    color: SYSTEM_MONITOR_THEME.terminalText,
    lineHeight: 16,
    fontFamily: monoFont,
  },
  terminalFooterBar: {
    backgroundColor: SYSTEM_MONITOR_THEME.terminalSubBarBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: SYSTEM_MONITOR_THEME.terminalBorder,
  },
  terminalFooterText: {
    fontSize: 9.5,
    color: SYSTEM_MONITOR_THEME.terminalSubtle,
    fontFamily: monoFont,
  },
});
