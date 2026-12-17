import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import type { AppNotification } from "@/services/notification-service";
import { NotificationCard } from "./components/notification-card";
import {
  NotificationsBanners,
  NotificationsEmptyState,
  NotificationsErrorState,
  NotificationsListFooter,
  NotificationsSkeleton,
} from "./components/notifications-states";
import {
  NOTIFICATION_FLATLIST_WINDOWING,
  NOTIFICATION_THEME,
} from "./constants";
import { useNotificationsController } from "./hooks/use-notifications-controller";
import { styles } from "./styles";

export function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const {
    isFocused,
    isOffline,
    items,
    unreadCount,
    isPending,
    isError,
    isManualRefreshing,
    isFetchingNextPage,
    isFetchNextPageError,
    isMarkingAllRead,
    openNotification,
    handleMarkAllRead,
    handleRefresh,
    handleRetryInitial,
    handleLoadMore,
    handleRetryNextPage,
  } = useNotificationsController();

  const listBottomPadding = insets.bottom > 0 ? insets.bottom + 120 : 130;

  const keyExtractor = useCallback((item: AppNotification) => item.id, []);

  const renderItem = useCallback(
    ({ item }: { item: AppNotification }) => (
      <NotificationCard item={item} onPress={openNotification} />
    ),
    [openNotification],
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      {isFocused && <ExpoStatusBar style="dark" />}

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title} accessibilityRole="header">
            Notifications
          </Text>
          <Text style={styles.subtitle}>
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
              : "You’re all caught up"}
          </Text>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.readAllButton}
            onPress={handleMarkAllRead}
            disabled={isMarkingAllRead}
            accessibilityRole="button"
            accessibilityLabel="Mark all notifications as read"
            accessibilityHint="Marks every unread notification as read"
            accessibilityState={{
              disabled: isMarkingAllRead,
              busy: isMarkingAllRead,
            }}
          >
            {isMarkingAllRead ? (
              <ActivityIndicator
                size="small"
                color={NOTIFICATION_THEME.accentDeep}
              />
            ) : (
              <Feather
                name="check-circle"
                size={20}
                color={NOTIFICATION_THEME.accentDeep}
              />
            )}
          </TouchableOpacity>
        )}
      </View>

      {isPending ? (
        <NotificationsSkeleton />
      ) : isError && items.length === 0 ? (
        <NotificationsErrorState
          isOffline={isOffline}
          onRetry={handleRetryInitial}
        />
      ) : (
        <>
          <NotificationsBanners
            isOffline={isOffline}
            hasCachedError={isError && items.length > 0}
            onRetry={handleRetryInitial}
          />
          <FlatList
            data={items}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            {...NOTIFICATION_FLATLIST_WINDOWING}
            removeClippedSubviews={Platform.OS === "android"}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: listBottomPadding },
              !items.length && styles.emptyListContent,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isManualRefreshing}
                onRefresh={() => void handleRefresh()}
                tintColor={NOTIFICATION_THEME.accent}
                colors={[NOTIFICATION_THEME.accent]}
              />
            }
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              <NotificationsListFooter
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                onRetryNextPage={handleRetryNextPage}
              />
            }
            ListEmptyComponent={<NotificationsEmptyState />}
          />
        </>
      )}
    </SafeAreaView>
  );
}
