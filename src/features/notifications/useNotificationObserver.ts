import { useEffect, useRef, useState } from "react";
import { useRouter, useSegments, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { registerForPushNotificationsAsync } from "@/services/push-token.service";
import { getNotifications, isAndroidExpoGo } from "@/services/notifications-runtime";
import {
  getHubQueryKeysToInvalidateForRoute,
  isSafeToFlushNotificationNavigation,
  sanitizeNotificationRoute,
} from "./notification-logic";

const MAX_HANDLED_NOTIFICATION_IDS = 50;
const handledNotificationIds = new Set<string>();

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

function invalidateScheduleIfRelevant(
  queryClient: ReturnType<typeof useQueryClient>,
  route: unknown,
) {
  if (typeof route !== "string") return;

  if (
    route.includes("my-schedule") ||
    route.includes("exams") ||
    route.startsWith("/hub/")
  ) {
    void queryClient.invalidateQueries({ queryKey: ["myHubs"] });
  }

  for (const queryKey of getHubQueryKeysToInvalidateForRoute(route)) {
    if (queryKey.length === 1 && queryKey[0] === "myHubs") continue;
    void queryClient.invalidateQueries({ queryKey: [...queryKey] });
  }
}

/**
 * Global Notification Observer:
 * 1. Synchronizes Expo push token on user authentication.
 * 2. Invalidates relevant hub/schedule queries when notifications arrive or are tapped.
 * 3. Handles cold-start & background notification click deep linking once out of (auth)/splash.
 * 4. Completely inert inside Android Expo Go to prevent SDK 53+ fatal warnings.
 */
export function useNotificationObserver() {
  const router = useRouter();
  const segments = useSegments();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useCurrentUser();
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    };
  }, []);

  // 1. Mark navigation ready only once mounted past Splash & (auth) onboarding flows
  useEffect(() => {
    setIsNavigationReady(
      isSafeToFlushNotificationNavigation(segments, true),
    );
  }, [segments]);

  // 2. Automatically register / sync push token on login or session resume
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      void registerForPushNotificationsAsync(user.id);
    }
  }, [isAuthenticated, user?.id]);

  // 3. Cold Start: Check if app was opened directly from a notification click
  useEffect(() => {
    if (isAndroidExpoGo) return;
    const Notifications = getNotifications();
    if (!Notifications) return;

    let isSubscribed = true;

    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!isSubscribed || !response) return;
        const responseId = response.notification.request.identifier;
        if (!markNotificationResponseHandled(responseId)) return;

        const targetRoute = sanitizeNotificationRoute(
          response.notification.request.content.data?.route,
        );
        if (targetRoute) {
          setPendingRoute(targetRoute);
        }
      })
      .catch(() => {});

    return () => {
      isSubscribed = false;
    };
  }, []);

  // 4. Background / Foreground: Handle notification tap events
  useEffect(() => {
    if (isAndroidExpoGo) return;
    const Notifications = getNotifications();
    if (!Notifications) return;

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const responseId = response.notification.request.identifier;
        if (!markNotificationResponseHandled(responseId)) return;

        const rawRoute = response.notification.request.content.data?.route;
        const targetRoute = sanitizeNotificationRoute(rawRoute);
        invalidateScheduleIfRelevant(queryClient, rawRoute);

        if (targetRoute) {
          if (isNavigationReady && isAuthenticated) {
            router.push(targetRoute as Href);
          } else {
            setPendingRoute(targetRoute);
          }
        }
      });

    // Invalidate notification & target hub queries when notification arrives in foreground
    const receivedSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        void queryClient.invalidateQueries({ queryKey: ["notifications"] });
        invalidateScheduleIfRelevant(
          queryClient,
          notification.request.content.data?.route,
        );
      });

    return () => {
      responseSubscription.remove();
      receivedSubscription.remove();
    };
  }, [isNavigationReady, isAuthenticated, queryClient, router]);

  // 5. Safely flush pending cold-start navigation once navigation tree and session are ready
  useEffect(() => {
    if (isNavigationReady && isAuthenticated && pendingRoute) {
      const destination = pendingRoute;
      setPendingRoute(null);
      invalidateScheduleIfRelevant(queryClient, destination);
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
