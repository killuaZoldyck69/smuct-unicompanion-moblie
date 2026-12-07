import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/screens/campus-hub/shared/design-tokens";
import { COMPLAINT_THEME } from "../constants";

interface ComplaintStatusBannersProps {
  isOffline: boolean;
  hasCachedError: boolean;
  errorMessage: string;
  onRetry: () => void;
}

export const ComplaintStatusBanners = React.memo(
  function ComplaintStatusBanners({
    isOffline,
    hasCachedError,
    errorMessage,
    onRetry,
  }: ComplaintStatusBannersProps) {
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
              color={COMPLAINT_THEME.offlineAccent}
            />
            <Text style={styles.offlineText}>
              You are offline. Showing cached complaints where available.
            </Text>
          </View>
        )}

        {hasCachedError && !isOffline && (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <View style={styles.errorTextWrap}>
              <Feather
                name="alert-circle"
                size={14}
                color={COMPLAINT_THEME.statusRejected.color}
              />
              <Text style={styles.errorBannerText} numberOfLines={2}>
                {errorMessage || "Unable to refresh complaints."}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onRetry}
              style={styles.retryChip}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing complaints"
            >
              <Text style={styles.retryChipText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  },
);

interface ComplaintListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  itemCount: number;
  onRetryNextPage: () => void;
}

export const ComplaintListFooter = React.memo(function ComplaintListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  itemCount,
  onRetryNextPage,
}: ComplaintListFooterProps) {
  if (isFetchingNextPage) {
    return (
      <View style={styles.footerContainer}>
        <ActivityIndicator size="small" color={COMPLAINT_THEME.accent} />
        <Text style={styles.footerText}>Loading more complaints...</Text>
      </View>
    );
  }

  if (isFetchNextPageError && itemCount > 0) {
    return (
      <View style={styles.footerContainer}>
        <Text style={styles.footerErrorText}>
          Could not load older complaints.
        </Text>
        <TouchableOpacity
          onPress={onRetryNextPage}
          style={styles.footerRetryBtn}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Retry loading more complaints"
        >
          <Feather name="refresh-cw" size={12} color={COMPLAINT_THEME.white} />
          <Text style={styles.footerRetryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!hasNextPage && itemCount > 0) {
    return (
      <View style={styles.footerEnd}>
        <Text style={styles.footerEndText}>All complaints loaded</Text>
      </View>
    );
  }

  return null;
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginBottom: 10,
    gap: 8,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.offlineBg,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.offlineBorder,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: COMPLAINT_THEME.offlineText,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COMPLAINT_THEME.statusRejected.surface,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.statusRejected.border,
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
    color: COMPLAINT_THEME.statusRejected.color,
  },
  retryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COMPLAINT_THEME.surface,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.statusRejected.border,
  },
  retryChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.statusRejected.color,
  },
  footerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
  },
  footerText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: COMPLAINT_THEME.textMuted,
  },
  footerErrorText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: COMPLAINT_THEME.statusRejected.color,
  },
  footerRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: COMPLAINT_THEME.pillRadius,
    backgroundColor: COMPLAINT_THEME.statusRejected.accent,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
  footerEnd: {
    paddingVertical: 12,
    alignItems: "center",
  },
  footerEndText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: COMPLAINT_THEME.textMuted,
  },
});
