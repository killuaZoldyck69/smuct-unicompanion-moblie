import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NOTIFICATION_THEME } from "../constants";
import { styles } from "../styles";

export function NotificationsSkeleton() {
  return (
    <View style={styles.skeletonList} accessibilityLabel="Loading notifications">
      {[0, 1, 2].map((skeletonIndex) => (
        <View key={skeletonIndex} style={styles.skeletonCard}>
          <View style={styles.skeletonIcon} />
          <View style={styles.skeletonCopy}>
            <View style={styles.skeletonTitle} />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
            <View style={styles.skeletonTimestamp} />
          </View>
        </View>
      ))}
    </View>
  );
}

interface NotificationsBannersProps {
  isOffline: boolean;
  hasCachedError: boolean;
  onRetry: () => void;
}

export function NotificationsBanners({
  isOffline,
  hasCachedError,
  onRetry,
}: NotificationsBannersProps) {
  if (!isOffline && !hasCachedError) {
    return null;
  }

  return (
    <View style={styles.bannersWrap}>
      {isOffline && (
        <View
          style={styles.offlineBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="wifi-off"
            size={15}
            color={NOTIFICATION_THEME.offlineText}
          />
          <Text style={styles.offlineBannerText}>
            You’re offline. Showing saved notifications.
          </Text>
        </View>
      )}
      {!isOffline && hasCachedError && (
        <View
          style={styles.refreshErrorBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Feather
            name="alert-circle"
            size={15}
            color={NOTIFICATION_THEME.amberText}
          />
          <Text style={styles.refreshErrorText}>
            Showing cached notifications. Could not refresh right now.
          </Text>
          <TouchableOpacity
            style={styles.refreshRetryBtn}
            onPress={onRetry}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing notifications"
          >
            <Text style={styles.refreshRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

interface NotificationsErrorStateProps {
  isOffline: boolean;
  onRetry: () => void;
}

export function NotificationsErrorState({
  isOffline,
  onRetry,
}: NotificationsErrorStateProps) {
  return (
    <View style={styles.state}>
      <Feather name="wifi-off" size={28} color={NOTIFICATION_THEME.iconMuted} />
      <Text style={styles.stateTitle}>
        {isOffline ? "You are offline" : "Couldn’t load notifications"}
      </Text>
      <Text style={styles.stateText}>
        {isOffline
          ? "Connect to the internet to fetch your latest notifications."
          : "Something went wrong while fetching your inbox."}
      </Text>
      <TouchableOpacity
        style={styles.retryButton}
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Retry loading notifications"
      >
        <Text style={styles.retryText}>Try again</Text>
      </TouchableOpacity>
    </View>
  );
}

export function NotificationsEmptyState() {
  return (
    <View style={styles.state}>
      <View style={styles.emptyIcon}>
        <Feather name="bell" size={25} color={NOTIFICATION_THEME.iconMuted} />
      </View>
      <Text style={styles.stateTitle}>No notifications yet</Text>
      <Text style={styles.stateText}>
        Campus notices, course updates, booking decisions, and complaint updates
        will show here.
      </Text>
    </View>
  );
}

interface NotificationsListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onRetryNextPage: () => void;
}

export function NotificationsListFooter({
  isFetchingNextPage,
  isFetchNextPageError,
  onRetryNextPage,
}: NotificationsListFooterProps) {
  if (isFetchingNextPage) {
    return (
      <ActivityIndicator
        style={styles.listFooter}
        color={NOTIFICATION_THEME.accent}
      />
    );
  }

  if (isFetchNextPageError) {
    return (
      <View style={styles.footerErrorCard} accessibilityRole="alert">
        <Text style={styles.footerErrorText}>
          Could not load older notifications.
        </Text>
        <TouchableOpacity
          style={styles.footerRetryBtn}
          onPress={onRetryNextPage}
          accessibilityRole="button"
          accessibilityLabel="Retry loading older notifications"
        >
          <Text style={styles.footerRetryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}
