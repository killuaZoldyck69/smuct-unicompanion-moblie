import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { BENTO, fontFamily } from "../constants";

interface AlumniStatusBannersProps {
  isOffline: boolean;
  showCachedRefreshError: boolean;
  onRetryRefresh: () => void;
}

export const AlumniStatusBanners = React.memo(function AlumniStatusBanners({
  isOffline,
  showCachedRefreshError,
  onRetryRefresh,
}: AlumniStatusBannersProps) {
  if (!isOffline && !showCachedRefreshError) return null;

  return (
    <View style={styles.container}>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Feather
            name="wifi-off"
            size={14}
            color={BENTO.amber}
            style={styles.bannerIcon}
          />
          <Text style={styles.offlineText}>
            You&apos;re offline. Showing cached alumni profiles.
          </Text>
        </View>
      )}

      {showCachedRefreshError && !isOffline && (
        <View style={styles.refreshErrorBanner}>
          <Feather
            name="alert-triangle"
            size={14}
            color={BENTO.rose}
            style={styles.bannerIcon}
          />
          <Text style={styles.refreshErrorText}>
            Could not refresh alumni directory.
          </Text>
          <TouchableOpacity
            onPress={onRetryRefresh}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing alumni directory"
          >
            <Text style={styles.refreshRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

interface AlumniListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onRetryNextPage: () => void;
}

export const AlumniListFooter = React.memo(function AlumniListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  onRetryNextPage,
}: AlumniListFooterProps) {
  if (isFetchingNextPage) {
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={BENTO.navy} />
      </View>
    );
  }

  if (isFetchNextPageError) {
    return (
      <View style={styles.footerErrorBox}>
        <Text style={styles.footerErrorText}>Could not load more alumni.</Text>
        <TouchableOpacity
          style={styles.footerRetryBtn}
          onPress={onRetryNextPage}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Retry loading more alumni"
        >
          <Feather
            name="refresh-cw"
            size={13}
            color={BENTO.white}
            style={styles.retryIcon}
          />
          <Text style={styles.footerRetryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    gap: 6,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.amberBg,
    borderWidth: 1,
    borderColor: BENTO.amberBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bannerIcon: {
    marginRight: 8,
  },
  offlineText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO.amber,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.roseBg,
    borderWidth: 1,
    borderColor: BENTO.roseBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO.rose,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "800",
    color: BENTO.navy,
  },
  footerLoader: {
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  footerErrorBox: {
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerErrorText: {
    fontFamily,
    fontSize: 12.5,
    color: BENTO.slate,
  },
  footerRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.navy,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  retryIcon: {
    marginRight: 6,
  },
  footerRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO.white,
  },
});
