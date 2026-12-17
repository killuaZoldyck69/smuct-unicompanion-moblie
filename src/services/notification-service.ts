import api from "./api";

export const NOTIFICATION_TIMEOUT_MS = 45_000;
const NOTIFICATION_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  route: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: AppNotification[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
}

function isNotificationRecord(value: unknown): value is AppNotification {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.type === "string" &&
    typeof item.title === "string" &&
    typeof item.body === "string" &&
    typeof item.route === "string" &&
    (item.readAt === null || typeof item.readAt === "string") &&
    typeof item.createdAt === "string"
  );
}

export const getNotifications = async (
  page = 1,
  limit = 30,
  signal?: AbortSignal,
): Promise<NotificationListResponse> => {
  const response = await api.get("/notifications", {
    params: { page, limit },
    timeout: NOTIFICATION_TIMEOUT_MS,
    ...(signal ? { signal } : {}),
  });

  const payload = response.data as Record<string, unknown> | undefined;
  const rawItems = payload?.data;
  const rawUnread = payload?.unreadCount;
  const rawPagination = payload?.pagination as
    | Record<string, unknown>
    | undefined;

  if (
    !Array.isArray(rawItems) ||
    !rawItems.every(isNotificationRecord) ||
    typeof rawUnread !== "number" ||
    !Number.isFinite(rawUnread) ||
    !rawPagination ||
    typeof rawPagination.page !== "number" ||
    typeof rawPagination.limit !== "number" ||
    typeof rawPagination.total !== "number" ||
    typeof rawPagination.totalPages !== "number" ||
    typeof rawPagination.hasMore !== "boolean"
  ) {
    throw new Error("Malformed notifications response");
  }

  return {
    items: rawItems,
    unreadCount: rawUnread,
    pagination: {
      page: rawPagination.page,
      limit: rawPagination.limit,
      total: rawPagination.total,
      totalPages: rawPagination.totalPages,
      hasMore: rawPagination.hasMore,
    },
  };
};

export const getUnreadNotificationCount = async (
  signal?: AbortSignal,
): Promise<number> => {
  const response = await api.get("/notifications/unread-count", {
    timeout: NOTIFICATION_TIMEOUT_MS,
    ...(signal ? { signal } : {}),
  });
  const count = response.data?.data?.unreadCount;
  if (typeof count !== "number" || !Number.isFinite(count) || count < 0) {
    throw new Error("Malformed unread count response");
  }
  return count;
};

export const markNotificationRead = async (
  id: string,
): Promise<AppNotification> => {
  const trimmedId = id.trim();
  if (!NOTIFICATION_UUID_PATTERN.test(trimmedId)) {
    throw new Error("Invalid notification ID");
  }
  const response = await api.patch(
    `/notifications/${trimmedId}/read`,
    undefined,
    { timeout: NOTIFICATION_TIMEOUT_MS },
  );
  const item = response.data?.data;
  if (!isNotificationRecord(item)) {
    throw new Error("Malformed notification read response");
  }
  return item;
};

export const markAllNotificationsRead = async (): Promise<number> => {
  const response = await api.patch(
    "/notifications/read-all",
    undefined,
    { timeout: NOTIFICATION_TIMEOUT_MS },
  );
  const updatedCount = response.data?.data?.updatedCount;
  if (typeof updatedCount !== "number" || !Number.isFinite(updatedCount)) {
    throw new Error("Malformed mark-all-read response");
  }
  return updatedCount;
};
