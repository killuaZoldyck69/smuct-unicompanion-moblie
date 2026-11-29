import React, { useCallback, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, type Href } from "expo-router";
import Toast from "react-native-toast-message";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { AppNotification } from "@/services/notification-service";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/features/notifications/useNotifications";
import {
  formatNotificationDateSafe,
  getHubQueryKeysToInvalidateForRoute,
  sanitizeNotificationRoute,
} from "@/features/notifications/notification-logic";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

const TYPE_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  NOTICE: "file-text",
  NOTICE_UPDATED: "file-text",
  NOTICE_REMOVED: "file-text",
  HUB_ANNOUNCEMENT: "users",
  CLASS_NOTICE: "clock",
  CLASS_REMINDER: "clock",
  EXAM_REMINDER: "award",
  EXAM_SCHEDULE_UPDATE: "calendar",
  ASSESSMENT: "book-open",
  GRADE: "award",
  MATERIAL: "book-open",
  REVIEW_OPEN: "star",
  BOOKING_STATUS: "calendar",
  COMPLAINT_STATUS: "message-square",
  CAMPUS_EVENT: "calendar",
  CAMPUS_EVENT_UPDATED: "calendar",
  CAMPUS_EVENT_CANCELLED: "calendar",
  CAMPUS_EVENT_REMINDER: "calendar",
  FORUM_REPLY: "message-circle",
  BLOOD_REQUEST: "droplet",
  BLOOD_RESPONSE: "droplet",
  LOST_FOUND_CLAIM: "package",
  LOST_FOUND_HANDOVER: "package",
  MARKETPLACE_COMMENT: "shopping-bag",
  MEME_REACTION_MILESTONE: "smile",
};

export function NotificationsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const navLockRef = useRef(false);
  const navUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (navUnlockTimerRef.current) {
        clearTimeout(navUnlockTimerRef.current);
      }
    };
  }, []);

  const pages = notificationsQuery.data?.pages ?? [];
  const items = pages.flatMap((page) => page.items);
  const unreadCount = pages[0]?.unreadCount ?? 0;

  const listBottomPadding = insets.bottom > 0 ? insets.bottom + 120 : 130;

  const openNotification = useCallback(
    (item: AppNotification) => {
      if (navLockRef.current) return;

      const safeRoute = sanitizeNotificationRoute(item.route);
      if (!safeRoute) {
        Toast.show({
          type: "error",
          text1: "Link Unavailable",
          text2: "This notification destination is no longer valid.",
        });
        return;
      }

      navLockRef.current = true;
      if (navUnlockTimerRef.current) {
        clearTimeout(navUnlockTimerRef.current);
      }
      navUnlockTimerRef.current = setTimeout(() => {
        navLockRef.current = false;
      }, 400);

      if (!item.readAt) {
        markRead.mutate(item.id);
      }

      if (
        item.type === "CLASS_NOTICE" ||
        item.type === "CLASS_REMINDER" ||
        item.type === "EXAM_REMINDER" ||
        item.type === "EXAM_SCHEDULE_UPDATE" ||
        item.route.includes("my-schedule") ||
        item.route.includes("exams") ||
        item.route.startsWith("/hub/")
      ) {
        void queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      }

      for (const queryKey of getHubQueryKeysToInvalidateForRoute(safeRoute)) {
        if (queryKey.length === 1 && queryKey[0] === "myHubs") continue;
        void queryClient.invalidateQueries({ queryKey: [...queryKey] });
      }

      router.push(safeRoute as Href);
    },
    [markRead, queryClient, router],
  );

  const handleMarkAllRead = useCallback(() => {
    if (markAllRead.isPending) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to mark all notifications as read.",
      });
      return;
    }
    markAllRead.mutate(undefined, {
      onError: () => {
        Toast.show({
          type: "error",
          text1: "Action Failed",
          text2: "Could not mark all notifications as read.",
        });
      },
    });
  }, [isOffline, markAllRead]);

  const renderItem = useCallback(
    ({ item }: { item: AppNotification }) => {
      const isUnread = !item.readAt;
      const formattedTime = formatNotificationDateSafe(item.createdAt);
      return (
        <TouchableOpacity
          style={[styles.notificationCard, isUnread && styles.unreadCard]}
          onPress={() => openNotification(item)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`${isUnread ? "Unread: " : ""}${item.title}. ${item.body}`}
        >
          <View style={[styles.iconWrap, isUnread && styles.unreadIconWrap]}>
            <Feather
              name={TYPE_ICONS[item.type] ?? "bell"}
              size={18}
              color={isUnread ? colors.semantic.indigo.solid : colors.slate500}
            />
          </View>
          <View style={styles.copy}>
            <View style={styles.titleRow}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {isUnread && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.body} numberOfLines={3}>
              {item.body}
            </Text>
            {formattedTime ? (
              <Text style={styles.timestamp}>{formattedTime}</Text>
            ) : null}
          </View>
          <Feather name="chevron-right" size={18} color={colors.slate400} />
        </TouchableOpacity>
      );
    },
    [openNotification],
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <ExpoStatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Notifications</Text>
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
            disabled={markAllRead.isPending}
            accessibilityRole="button"
            accessibilityLabel="Mark all notifications as read"
          >
            {markAllRead.isPending ? (
              <ActivityIndicator size="small" color={colors.semantic.indigo.deep} />
            ) : (
              <Feather name="check-circle" size={20} color={colors.semantic.indigo.deep} />
            )}
          </TouchableOpacity>
        )}
      </View>

      {notificationsQuery.isPending ? (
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
      ) : notificationsQuery.isError && items.length === 0 ? (
        <View style={styles.state}>
          <Feather name="wifi-off" size={28} color={colors.slate400} />
          <Text style={styles.stateTitle}>Couldn’t load notifications</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => void notificationsQuery.refetch()}
            accessibilityRole="button"
            accessibilityLabel="Retry loading notifications"
          >
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {notificationsQuery.isError && items.length > 0 && (
            <View style={styles.refreshErrorBanner}>
              <Feather
                name="alert-circle"
                size={15}
                color={colors.semantic.amber.darkText}
              />
              <Text style={styles.refreshErrorText}>
                Showing cached notifications. Could not refresh right now.
              </Text>
              <TouchableOpacity
                onPress={() => void notificationsQuery.refetch()}
                accessibilityRole="button"
                accessibilityLabel="Retry refreshing notifications"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.refreshRetryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            removeClippedSubviews={Platform.OS === "android"}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: listBottomPadding },
              !items.length && styles.emptyListContent,
            ]}
            refreshControl={
              <RefreshControl
                refreshing={notificationsQuery.isRefetching}
                onRefresh={() => void notificationsQuery.refetch()}
                tintColor={colors.semantic.indigo.solid}
                colors={[colors.semantic.indigo.solid]}
              />
            }
            onEndReached={() => {
              if (notificationsQuery.hasNextPage && !notificationsQuery.isFetchingNextPage) {
                void notificationsQuery.fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              notificationsQuery.isFetchingNextPage ? (
                <ActivityIndicator
                  style={styles.listFooter}
                  color={colors.semantic.indigo.solid}
                />
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.state}>
                <View style={styles.emptyIcon}>
                  <Feather name="bell" size={25} color={colors.slate500} />
                </View>
                <Text style={styles.stateTitle}>No notifications yet</Text>
                <Text style={styles.stateText}>
                  Campus notices, course updates, booking decisions, and complaint updates will show here.
                </Text>
              </View>
            }
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.homeBackground },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerCopy: { flex: 1 },
  title: {
    fontFamily: titleFontFamily,
    color: colors.navyDeep,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily,
    color: colors.slate500,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
    marginTop: 4,
  },
  readAllButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.semantic.indigo.tint,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    color: colors.semantic.amber.darkText,
    fontSize: 12,
    fontWeight: "600",
  },
  refreshRetryText: {
    fontFamily,
    color: colors.semantic.indigo.deep,
    fontSize: 12,
    fontWeight: "800",
  },
  listContent: { paddingHorizontal: 18, paddingBottom: 130, gap: 10 },
  skeletonList: { paddingHorizontal: 18, gap: 10 },
  skeletonCard: {
    minHeight: 132,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.slate100,
  },
  skeletonCopy: { flex: 1, gap: 10, paddingTop: 4 },
  skeletonTitle: {
    width: "76%",
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.slate200,
  },
  skeletonLine: {
    width: "92%",
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.slate100,
  },
  skeletonLineShort: { width: "62%" },
  skeletonTimestamp: {
    width: 74,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.slate100,
    marginTop: 2,
  },
  listFooter: { paddingVertical: 16 },
  emptyListContent: { flexGrow: 1, justifyContent: "center" },
  notificationCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  unreadCard: {
    borderColor: colors.semantic.indigo.border,
    backgroundColor: colors.semantic.indigo.softSurface,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.slate100,
  },
  unreadIconWrap: { backgroundColor: colors.semantic.indigo.tint },
  copy: { flex: 1, minWidth: 0 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: {
    flex: 1,
    fontFamily,
    color: colors.navyDeep,
    fontSize: 14,
    fontWeight: "800",
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.semantic.indigo.solid,
  },
  body: {
    fontFamily,
    color: colors.slate600,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  timestamp: {
    fontFamily,
    color: colors.slate400,
    fontSize: 11,
    marginTop: 8,
  },
  state: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
    paddingVertical: 30,
  },
  stateTitle: {
    fontFamily: titleFontFamily,
    color: colors.navyDeep,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 14,
  },
  stateText: {
    fontFamily,
    color: colors.slate500,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 8,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.slate200,
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: 18,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  retryText: {
    fontFamily,
    color: colors.semantic.indigo.solid,
    fontSize: 14,
    fontWeight: "700",
  },
});
