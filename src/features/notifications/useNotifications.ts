import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationListResponse,
} from "@/services/notification-service";
import {
  MAX_NOTIFICATION_PAGE,
  shouldRetryNotificationQuery,
} from "./notification-logic";

export const notificationKeys = {
  list: (userId?: string) => ["notifications", "list", userId] as const,
  unread: (userId?: string) => ["notifications", "unread", userId] as const,
};

export const useNotifications = () => {
  const { user } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  return useInfiniteQuery({
    queryKey: notificationKeys.list(user?.id),
    queryFn: ({ pageParam = 1, signal }) =>
      getNotifications(pageParam as number, 30, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore &&
      lastPage.pagination.page < MAX_NOTIFICATION_PAGE
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: !!user?.id,
    staleTime: 30_000,
    refetchInterval: isOffline ? false : 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryNotificationQuery,
  });
};

export const useUnreadNotificationCount = () => {
  const { user } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  return useQuery({
    queryKey: notificationKeys.unread(user?.id),
    queryFn: ({ signal }) => getUnreadNotificationCount(signal),
    enabled: !!user?.id,
    staleTime: 30_000,
    refetchInterval: isOffline ? false : 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryNotificationQuery,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const listKey = notificationKeys.list(user?.id);
  const unreadKey = notificationKeys.unread(user?.id);

  return useMutation({
    mutationKey: ["notifications", "markRead"],
    mutationFn: markNotificationRead,
    onMutate: async (notificationId: string) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: unreadKey }),
      ]);

      const previousList =
        queryClient.getQueryData<InfiniteData<NotificationListResponse>>(listKey);
      const previousUnread = queryClient.getQueryData<number>(unreadKey);

      let wasUnread = false;
      const readAtIso = new Date().toISOString();

      if (previousList) {
        const nextPages = previousList.pages.map((page) => ({
          ...page,
          items: page.items.map((item) => {
            if (item.id === notificationId && !item.readAt) {
              wasUnread = true;
              return { ...item, readAt: readAtIso };
            }
            return item;
          }),
        }));

        queryClient.setQueryData<InfiniteData<NotificationListResponse>>(listKey, {
          ...previousList,
          pages: nextPages.map((page, index) =>
            index === 0
              ? {
                  ...page,
                  unreadCount: wasUnread
                    ? Math.max(0, page.unreadCount - 1)
                    : page.unreadCount,
                }
              : page,
          ),
        });
      }

      if (typeof previousUnread === "number" && wasUnread) {
        queryClient.setQueryData<number>(
          unreadKey,
          Math.max(0, previousUnread - 1),
        );
      }

      return { previousList, previousUnread };
    },
    onError: (_err, _id, context) => {
      if (context?.previousList !== undefined) {
        queryClient.setQueryData(listKey, context.previousList);
      }
      if (context?.previousUnread !== undefined) {
        queryClient.setQueryData(unreadKey, context.previousUnread);
      }
    },
    onSettled: () => {
      if (
        queryClient.isMutating({ mutationKey: ["notifications", "markRead"] }) <= 1
      ) {
        void queryClient.invalidateQueries({ queryKey: listKey });
        void queryClient.invalidateQueries({ queryKey: unreadKey });
      }
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const listKey = notificationKeys.list(user?.id);
  const unreadKey = notificationKeys.unread(user?.id);

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: unreadKey }),
      ]);

      const previousList =
        queryClient.getQueryData<InfiniteData<NotificationListResponse>>(listKey);
      const previousUnread = queryClient.getQueryData<number>(unreadKey);
      const readAtIso = new Date().toISOString();

      if (previousList) {
        queryClient.setQueryData<InfiniteData<NotificationListResponse>>(listKey, {
          ...previousList,
          pages: previousList.pages.map((page, index) => ({
            ...page,
            unreadCount: index === 0 ? 0 : page.unreadCount,
            items: page.items.map((item) =>
              item.readAt ? item : { ...item, readAt: readAtIso },
            ),
          })),
        });
      }

      queryClient.setQueryData<number>(unreadKey, 0);

      return { previousList, previousUnread };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousList !== undefined) {
        queryClient.setQueryData(listKey, context.previousList);
      }
      if (context?.previousUnread !== undefined) {
        queryClient.setQueryData(unreadKey, context.previousUnread);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: listKey });
      void queryClient.invalidateQueries({ queryKey: unreadKey });
    },
  });
};
