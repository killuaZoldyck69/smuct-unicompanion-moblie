import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { SYSTEM_MONITOR_THEME } from "../constants";

interface MonitorStatusBannersProps {
  isOffline: boolean;
  hasCachedError: boolean;
  errorMessage: string;
  onRetry: () => void;
}

export const MonitorStatusBanners = memo(function MonitorStatusBanners({
  isOffline,
  hasCachedError,
  errorMessage,
  onRetry,
}: MonitorStatusBannersProps) {
  if (!isOffline && !hasCachedError) return null;

  return (
    <View style={styles.container}>
      {isOffline && (
        <View
          style={styles.offlineBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="wifi-off"
            size={14}
            color={SYSTEM_MONITOR_THEME.offlineAccent}
          />
          <Text style={styles.offlineText}>
            You are offline. Live polling is paused; showing last cached
            diagnostics if available.
          </Text>
        </View>
      )}

      {hasCachedError && !isOffline && (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <View style={styles.errorTextWrap}>
            <Feather
              name="alert-circle"
              size={14}
              color={SYSTEM_MONITOR_THEME.errorText}
            />
            <Text style={styles.errorBannerText} numberOfLines={2}>
              {errorMessage || "Unable to refresh system diagnostics."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onRetry}
            style={styles.retryChip}
            activeOpacity={0.75}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing system diagnostics"
          >
            <Text style={styles.retryChipText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

interface MonitorErrorStateProps {
  isOffline: boolean;
  errorMessage: string;
  onRetry: () => void;
}

export const MonitorErrorState = memo(function MonitorErrorState({
  isOffline,
  errorMessage,
  onRetry,
}: MonitorErrorStateProps) {
  return (
    <View style={styles.emptyErrorCard} accessibilityRole="alert">
      <View
        style={[
          styles.emptyErrorIconWrap,
          {
            backgroundColor: isOffline
              ? SYSTEM_MONITOR_THEME.offlineBg
              : SYSTEM_MONITOR_THEME.errorBg,
          },
        ]}
      >
        <Feather
          name={isOffline ? "wifi-off" : "alert-triangle"}
          size={22}
          color={
            isOffline
              ? SYSTEM_MONITOR_THEME.offlineAccent
              : SYSTEM_MONITOR_THEME.errorAccent
          }
        />
      </View>
      <Text style={styles.emptyErrorTitle}>
        {isOffline ? "No Internet Connection" : "Diagnostics Unavailable"}
      </Text>
      <Text style={styles.emptyErrorDesc}>
        {errorMessage ||
          "Could not retrieve cluster diagnostics from the server."}
      </Text>
      <TouchableOpacity
        style={styles.emptyRetryBtn}
        onPress={onRetry}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Retry loading system diagnostics"
      >
        <Feather
          name="refresh-cw"
          size={14}
          color={SYSTEM_MONITOR_THEME.white}
        />
        <Text style={styles.emptyRetryBtnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
    gap: 8,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.offlineBg,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.offlineBorder,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: SYSTEM_MONITOR_THEME.offlineText,
    lineHeight: 17,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.errorBg,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.errorBorder,
  },
  errorTextWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: SYSTEM_MONITOR_THEME.errorText,
  },
  retryChip: {
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    justifyContent: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.errorBorder,
  },
  retryChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.errorText,
  },
  emptyErrorCard: {
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
    marginBottom: 20,
  },
  emptyErrorIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: SYSTEM_MONITOR_THEME.errorBg,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  emptyErrorTitle: {
    fontFamily: titleFontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.ink,
    marginBottom: 4,
  },
  emptyErrorDesc: {
    fontFamily,
    fontSize: 12.5,
    color: SYSTEM_MONITOR_THEME.slate,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 14,
  },
  emptyRetryBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.navy,
  },
  emptyRetryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: SYSTEM_MONITOR_THEME.white,
  },
});
