import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily } from "@/theme/typography";
import { FIELD_THEME } from "../constants";

interface FieldStatusBannersProps {
  isOffline: boolean;
  hasCachedError: boolean;
  errorMessage: string;
  onRetry: () => void;
}

export const FieldStatusBanners = React.memo(function FieldStatusBanners({
  isOffline,
  hasCachedError,
  errorMessage,
  onRetry,
}: FieldStatusBannersProps) {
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
            color={FIELD_THEME.offlineAccent}
          />
          <Text style={styles.offlineText}>
            You are offline. Showing cached ground schedule and bookings where
            available.
          </Text>
        </View>
      )}

      {hasCachedError && !isOffline && (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <View style={styles.errorTextWrap}>
            <Feather
              name="alert-circle"
              size={14}
              color={FIELD_THEME.errorText}
            />
            <Text style={styles.errorBannerText} numberOfLines={2}>
              {errorMessage || "Unable to refresh field bookings."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onRetry}
            style={styles.retryChip}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing field bookings"
          >
            <Text style={styles.retryChipText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

interface FieldListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  itemCount: number;
  onRetryNextPage: () => void;
  loadingLabel?: string;
}

export const FieldListFooter = React.memo(function FieldListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  itemCount,
  onRetryNextPage,
  loadingLabel = "Loading more bookings...",
}: FieldListFooterProps) {
  if (isFetchingNextPage) {
    return (
      <View style={styles.footerContainer}>
        <ActivityIndicator size="small" color={FIELD_THEME.navy} />
        <Text style={styles.footerText}>{loadingLabel}</Text>
      </View>
    );
  }

  if (isFetchNextPageError && itemCount > 0) {
    return (
      <View style={styles.footerContainer}>
        <Text style={styles.footerErrorText}>
          Could not load older bookings.
        </Text>
        <TouchableOpacity
          onPress={onRetryNextPage}
          style={styles.footerRetryBtn}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Retry loading more bookings"
        >
          <Feather name="refresh-cw" size={12} color={FIELD_THEME.white} />
          <Text style={styles.footerRetryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!hasNextPage && itemCount > 0) {
    return (
      <View style={styles.footerEnd}>
        <Text style={styles.footerEndText}>All bookings loaded</Text>
      </View>
    );
  }

  return null;
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginBottom: 8,
    gap: 8,
    maxWidth: FIELD_THEME.contentMaxWidth,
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
    backgroundColor: FIELD_THEME.offlineBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.offlineBorder,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: FIELD_THEME.offlineText,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: FIELD_THEME.errorBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.errorBorder,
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
    color: FIELD_THEME.errorText,
  },
  retryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: FIELD_THEME.card,
    borderWidth: 1,
    borderColor: FIELD_THEME.errorBorder,
  },
  retryChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.errorText,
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
    color: FIELD_THEME.slate,
  },
  footerErrorText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: FIELD_THEME.errorText,
  },
  footerRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: FIELD_THEME.pillRadius,
    backgroundColor: FIELD_THEME.errorAccent,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
  footerEnd: {
    paddingVertical: 12,
    alignItems: "center",
  },
  footerEndText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
});
