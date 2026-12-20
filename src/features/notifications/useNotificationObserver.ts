import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { useRouter, useSegments, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { markNotificationRead } from "@/services/notification-service";
import {
  hasSyncedPushTokenForUser,
  registerForPushNotificationsAsync,
} from "@/services/push-token.service";
import { getNotifications, isAndroidExpoGo } from "@/services/notifications-runtime";
import { registerSessionCleanupListener } from "@/services/session-storage";
import {
  getHubQueryKeysToInvalidateForRoute,
  isSafeToFlushNotificationNavigation,
  sanitizeNotificationRoute,
  shouldSyncRotatedDevicePushToken,
} from "./notification-logic";

const MAX_HANDLED_NOTIFICATION_IDS = 50;
const NOTIFICATION_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const handledNotificationIds = new Set<string>();

function extractNotificationId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return NOTIFICATION_UUID_REGEX.test(trimmed) ? trimmed : null;
}

function markTappedNotificationReadIfPresent(
  queryClient: ReturnType<typeof useQueryClient>,
  notificationId: string | null,
) {
  if (!notificationId) return;
  void markNotificationRead(notificationId)
    .then(() => queryClient.invalidateQueries({ queryKey: ["notifications"] }))
    .catch(() => {});
}

registerSessionCleanupListener(() => {
  handledNotificationIds.clear();
});

function markNotificationResponseHandled(identifier?: string | null): boolean {
  if (!identifier) return true;
  if (handledNotificationIds.has(identifier)) {
    return false;
  }
  if (handledNotificationIds.size >= MAX_HANDLED_NOTIFICATION_IDS) {
    const oldest = handledNotificationIds.values().next().value;
    if (oldest) {
      handledNotificationIds.delete(oldest);
    }
  }
  handledNotificationIds.add(identifier);
  return true;
}

function invalidateQueriesForNotificationRoute(
  queryClient: ReturnType<typeof useQueryClient>,
  route: string | null,
  includeInbox: boolean,
) {
  if (includeInbox) {
    void queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }
  if (!route) return;

  for (const queryKey of getHubQueryKeysToInvalidateForRoute(route)) {
    void queryClient.invalidateQueries({ queryKey: [...queryKey] });
  }
}

/**
 * Global Notification Observer:
 * 1. Synchronizes Expo push token on login, FCM/APNs token rotation, and foreground retry.
 * 2. Invalidates inbox and destination React Query caches on notification receipt and tap.
 * 3. Handles cold-start & background notification click deep linking once out of (auth)/splash/oauth.
 * 4. Clears pending navigation and dedupe history on logout or account switch.
 * 5. Inert on Web and Android Expo Go to prevent SDK 53+ runtime errors.
 */
export function useNotificationObserver() {
  const router = useRouter();
  const segments = useSegments();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isPending } = useCurrentUser();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const pendingNotificationIdRef = useRef<string | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isNavigationReadyRef = useRef(isNavigationReady);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const currentUserIdRef = useRef<string | undefined>(user?.id);
  const prevUserIdRef = useRef<string | undefined>(user?.id);
  const lastDevicePushTokenRef = useRef<string | null>(null);

  isNavigationReadyRef.current = isNavigationReady;
  isAuthenticatedRef.current = isAuthenticated;
  currentUserIdRef.current = user?.id;

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const ready = isSafeToFlushNotificationNavigation(segments, isAuthenticated);
    setIsNavigationReady(ready);
  }, [segments, isAuthenticated]);

  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    const nextUserId = isAuthenticated ? user?.id : undefined;
    const resolvedLoggedOut = !isPending && !isAuthenticated;
    const inAuthStack = segments[0] === "(auth)";
    const switchedAccount = Boolean(
      prevUserId && nextUserId && prevUserId !== nextUserId,
    );

    if (resolvedLoggedOut || inAuthStack || switchedAccount) {
      setPendingRoute(null);
      pendingNotificationIdRef.current = null;
      lastDevicePushTokenRef.current = null;
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    }
    prevUserIdRef.current = nextUserId;
  }, [isAuthenticated, isPending, segments, user?.id]);

  useEffect(() => {
    if (Platform.OS === "web" || isAndroidExpoGo) return;
    if (isAuthenticated && user?.id) {
      void registerForPushNotificationsAsync(user.id);
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (Platform.OS === "web" || isAndroidExpoGo) return;
    const Notifications = getNotifications();
    if (!Notifications) return;

    const pushTokenSubscription = Notifications.addPushTokenListener?.((devicePushToken) => {
      if (!isAuthenticatedRef.current || !currentUserIdRef.current) {
        return;
      }
      const decision = shouldSyncRotatedDevicePushToken(
        lastDevicePushTokenRef.current,
        devicePushToken?.data,
      );
      lastDevicePushTokenRef.current = decision.nextDeviceToken;
      if (decision.shouldSync) {
        void registerForPushNotificationsAsync(currentUserIdRef.current, {
          forceRefresh: true,
          devicePushToken,
        });
      }
    });

    const appStateSubscription = AppState.addEventListener("change", (nextState) => {
      if (
        nextState === "active" &&
        isAuthenticatedRef.current &&
        currentUserIdRef.current &&
        !hasSyncedPushTokenForUser(currentUserIdRef.current)
      ) {
        void registerForPushNotificationsAsync(currentUserIdRef.current);
      }
    });

    return () => {
      pushTokenSubscription?.remove();
      appStateSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" || isAndroidExpoGo) return;
    const Notifications = getNotifications();
    if (!Notifications) return;

    let isSubscribed = true;

    const handleInitialResponse = (
      response: ReturnType<
        NonNullable<typeof Notifications.getLastNotificationResponse>
      >,
    ) => {
      if (!isSubscribed || !response) return;
      const responseId = response.notification.request.identifier;
      if (!markNotificationResponseHandled(responseId)) return;

      const targetRoute = sanitizeNotificationRoute(
        response.notification.request.content.data?.route,
      );
      if (targetRoute) {
        pendingNotificationIdRef.current = extractNotificationId(
          response.notification.request.content.data?.notificationId,
        );
        setPendingRoute(targetRoute);
      }
    };

    if (typeof Notifications.getLastNotificationResponse === "function") {
      try {
        handleInitialResponse(Notifications.getLastNotificationResponse());
      } catch {
        // Ignore cold-start read failures on unsupported builds
      }
    } else if (typeof Notifications.getLastNotificationResponseAsync === "function") {
      Notifications.getLastNotificationResponseAsync()
        .then(handleInitialResponse)
        .catch(() => {});
    }

    return () => {
      isSubscribed = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" || isAndroidExpoGo) return;
    const Notifications = getNotifications();
    if (!Notifications) return;

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const responseId = response.notification.request.identifier;
        if (!markNotificationResponseHandled(responseId)) return;

        const rawRoute = response.notification.request.content.data?.route;
        const targetRoute = sanitizeNotificationRoute(rawRoute);
        if (!targetRoute) return;

        const tappedNotificationId = extractNotificationId(
          response.notification.request.content.data?.notificationId,
        );
        invalidateQueriesForNotificationRoute(queryClient, targetRoute, true);

        if (isNavigationReadyRef.current && isAuthenticatedRef.current) {
          markTappedNotificationReadIfPresent(
            queryClient,
            tappedNotificationId,
          );
          router.push(targetRoute as Href);
        } else {
          pendingNotificationIdRef.current = tappedNotificationId;
          setPendingRoute(targetRoute);
        }
      });

    const receivedSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        const targetRoute = sanitizeNotificationRoute(
          notification.request.content.data?.route,
        );
        invalidateQueriesForNotificationRoute(queryClient, targetRoute, true);
      });

    return () => {
      responseSubscription.remove();
      receivedSubscription.remove();
    };
  }, [queryClient, router]);

  useEffect(() => {
    if (isNavigationReady && isAuthenticated && pendingRoute) {
      const destination = pendingRoute;
      const tappedNotificationId = pendingNotificationIdRef.current;
      pendingNotificationIdRef.current = null;
      setPendingRoute(null);
      markTappedNotificationReadIfPresent(queryClient, tappedNotificationId);
      invalidateQueriesForNotificationRoute(queryClient, destination, true);
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
      }
      // Slight delay ensures the root layout stack transition finishes completely
      flushTimerRef.current = setTimeout(() => {
        flushTimerRef.current = null;
        router.push(destination as Href);
      }, 150);
    }
  }, [isNavigationReady, isAuthenticated, pendingRoute, queryClient, router]);
}
