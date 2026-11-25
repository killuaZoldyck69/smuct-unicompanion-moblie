import { useEffect, useRef, useState } from "react";
import { useRouter, useSegments, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { registerForPushNotificationsAsync } from "@/services/push-token.service";
import { getNotifications, isAndroidExpoGo } from "@/services/notifications-runtime";

function invalidateScheduleIfRelevant(
  queryClient: ReturnType<typeof useQueryClient>,
  route: unknown,
) {
  if (
    typeof route === "string" &&
    (route.includes("my-schedule") ||
      route.includes("exams") ||
      route.startsWith("/hub/"))
  ) {
    void queryClient.invalidateQueries({ queryKey: ["myHubs"] });
  }
}

/**
 * Global Notification Observer:
 * 1. Synchronizes Expo push token on user authentication.
 * 2. Invalidate queries when in-app foreground notification arrives.
 * 3. Handles cold-start & background notification click deep linking without router crashes.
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

  // 1. Mark navigation as ready when router segments are mounted
  useEffect(() => {
    if (segments && segments.length > 0) {
      setIsNavigationReady(true);
    }
  }, [segments]);

  // 2. Automatically register / sync push token on login or session resume
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      void registerForPushNotificationsAsync();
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
        const targetRoute = response.notification.request.content.data?.route;
        if (typeof targetRoute === "string" && targetRoute.startsWith("/")) {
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
        const targetRoute = response.notification.request.content.data?.route;
        invalidateScheduleIfRelevant(queryClient, targetRoute);
        if (typeof targetRoute === "string" && targetRoute.startsWith("/")) {
          if (isNavigationReady && isAuthenticated) {
            router.push(targetRoute as Href);
          } else {
            setPendingRoute(targetRoute);
          }
        }
      });

    // Invalidate notification queries when notification arrives in foreground
    const receivedSubscription =
      Notifications.addNotificationReceivedListener((notification) => {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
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
