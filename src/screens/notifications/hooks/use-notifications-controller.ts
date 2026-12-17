import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import Toast from "react-native-toast-message";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { AppNotification } from "@/services/notification-service";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/features/notifications/useNotifications";
import {
  deduplicateNotificationsById,
  getHubQueryKeysToInvalidateForRoute,
  sanitizeNotificationRoute,
} from "@/features/notifications/notification-logic";

export function useNotificationsController() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOffline } = useNetworkStatus();
  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const [isFocused, setIsFocused] = useState(true);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const navLockRef = useRef(false);
  const navUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshingRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    return () => {
      if (navUnlockTimerRef.current) {
        clearTimeout(navUnlockTimerRef.current);
      }
    };
  }, []);

  const pages = notificationsQuery.data?.pages;
  const items = useMemo(
    () => deduplicateNotificationsById(pages ?? []),
    [pages],
  );
  const unreadCount = pages?.[0]?.unreadCount ?? 0;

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

      for (const queryKey of getHubQueryKeysToInvalidateForRoute(safeRoute)) {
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

  const handleRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to refresh notifications.",
      });
      return;
    }
    refreshingRef.current = true;
    setIsManualRefreshing(true);
    try {
      await notificationsQuery.refetch();
    } finally {
      refreshingRef.current = false;
      setIsManualRefreshing(false);
    }
  }, [isOffline, notificationsQuery]);

  const handleRetryInitial = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to load notifications.",
      });
      return;
    }
    void notificationsQuery.refetch();
  }, [isOffline, notificationsQuery]);

  const handleLoadMore = useCallback(() => {
    if (
      notificationsQuery.hasNextPage &&
      !notificationsQuery.isFetchingNextPage &&
      !notificationsQuery.isFetchNextPageError &&
      !isOffline
    ) {
      void notificationsQuery.fetchNextPage();
    }
  }, [
    isOffline,
    notificationsQuery,
  ]);

  const handleRetryNextPage = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to load older notifications.",
      });
      return;
    }
    void notificationsQuery.fetchNextPage();
  }, [isOffline, notificationsQuery]);

  return {
    isFocused,
    isOffline,
    items,
    unreadCount,
    isPending: notificationsQuery.isPending,
    isError: notificationsQuery.isError,
    isManualRefreshing,
    isFetchingNextPage: notificationsQuery.isFetchingNextPage,
    isFetchNextPageError: notificationsQuery.isFetchNextPageError,
    isMarkingAllRead: markAllRead.isPending,
    openNotification,
    handleMarkAllRead,
    handleRefresh,
    handleRetryInitial,
    handleLoadMore,
    handleRetryNextPage,
  };
}
