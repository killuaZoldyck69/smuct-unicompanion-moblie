import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { BLOOD_THEME, fontFamily } from "../constants";

interface BloodStatusBannersProps {
  isOffline: boolean;
  hasCachedError: boolean;
  errorMessage: string;
  onRetry: () => void;
}

export const BloodStatusBanners = React.memo(function BloodStatusBanners({
  isOffline,
  hasCachedError,
  errorMessage,
  onRetry,
}: BloodStatusBannersProps) {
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
            color={BLOOD_THEME.amberDeep}
          />
          <Text style={styles.offlineText}>
            You are offline. Showing cached blood requests where available.
          </Text>
        </View>
      )}

      {hasCachedError && !isOffline && (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <View style={styles.errorTextWrap}>
            <Feather
              name="alert-circle"
              size={14}
              color={BLOOD_THEME.crimsonDeep}
            />
            <Text style={styles.errorBannerText} numberOfLines={2}>
              {errorMessage || "Unable to refresh blood requests."}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onRetry}
            style={styles.retryChip}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing blood requests"
          >
            <Text style={styles.retryChipText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

interface BloodListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  itemCount: number;
  onRetryNextPage: () => void;
}

export const BloodListFooter = React.memo(function BloodListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  hasNextPage,
  itemCount,
  onRetryNextPage,
}: BloodListFooterProps) {
  if (isFetchingNextPage) {
    return (
      <View style={styles.footerContainer}>
        <ActivityIndicator size="small" color={BLOOD_THEME.crimson} />
        <Text style={styles.footerText}>Loading more blood requests...</Text>
      </View>
    );
  }

  if (isFetchNextPageError && itemCount > 0) {
    return (
      <View style={styles.footerContainer}>
        <Text style={styles.footerErrorText}>
          Could not load older requests.
        </Text>
        <TouchableOpacity
          onPress={onRetryNextPage}
          style={styles.footerRetryBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Retry loading older blood requests"
        >
          <Feather name="refresh-cw" size={12} color={BLOOD_THEME.white} />
          <Text style={styles.footerRetryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!hasNextPage && itemCount > 0) {
    return (
      <View style={styles.footerEnd}>
        <Text style={styles.footerEndText}>All blood requests loaded</Text>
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
    maxWidth: BLOOD_THEME.contentMaxWidth,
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
    backgroundColor: BLOOD_THEME.amberTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.amberBorder,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BLOOD_THEME.amberDarkText,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: BLOOD_THEME.errorTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.errorBorder,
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
    color: BLOOD_THEME.crimsonDeep,
  },
  retryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.white,
    borderWidth: 1,
    borderColor: BLOOD_THEME.errorBorder,
  },
  retryChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BLOOD_THEME.crimsonDeep,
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
    color: BLOOD_THEME.subtleText,
  },
  footerErrorText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BLOOD_THEME.crimsonDeep,
  },
  footerRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: BLOOD_THEME.pillRadius,
    backgroundColor: BLOOD_THEME.crimsonHighlight,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  footerEnd: {
    paddingVertical: 12,
    alignItems: "center",
  },
  footerEndText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
  },
});
