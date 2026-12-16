import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { colors } from "@/theme/colors";
import api from "./api";
import { getNotifications, isAndroidExpoGo } from "./notifications-runtime";
import { registerSessionCleanupListener } from "./session-storage";

const FALLBACK_EAS_PROJECT_ID = "e5163abb-47dc-4ffe-9cf6-40b794db19a3";

let lastRegisteredSync: { userId?: string; token: string } | null = null;

export function resetPushTokenSyncState(): void {
  lastRegisteredSync = null;
}

registerSessionCleanupListener(() => {
  resetPushTokenSyncState();
});

function resolveEasProjectId(): string | undefined {
  return (
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    FALLBACK_EAS_PROJECT_ID
  );
}

/**
 * Initializes Android notification channels, requests OS permissions,
 * and synchronizes the unique Expo push token with the backend server.
 * Completely guarded against web, emulators, Expo Go limits, and offline errors.
 */
export async function registerForPushNotificationsAsync(
  userId?: string,
): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return null;
    }

    // 1. Guard against Android Expo Go (remote push removed in SDK 53+)
    if (isAndroidExpoGo) {
      console.info(
        "[Push] Running in Expo Go on Android: remote push notifications are disabled in Expo Go. " +
          "Use a Development Build (npx expo run:android) or Preview APK to test push notifications.",
      );
      return null;
    }

    const Notifications = getNotifications();
    if (!Notifications) return null;

    // 2. Guard against virtual devices / emulators
    if (!Device.isDevice) {
      console.info("[Push] Virtual device detected. Push notifications require a physical device.");
      return null;
    }

    // 3. Android 8.0+ Mandatory Notification Channel Setup
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "General Notifications",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: colors.semantic.indigo.solid,
        enableLights: true,
        enableVibrate: true,
        showBadge: true,
      });
    }

    // 4. Permission handling (Mandatory on Android 13+ / iOS)
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.info("[Push] Notification permission not granted by user.");
      return null;
    }

    // 5. Retrieve project ID from Expo / EAS config
    const projectId = resolveEasProjectId();
    if (!projectId) {
      console.warn("[Push] EAS Project ID could not be resolved.");
      return null;
    }

    // 6. Obtain Expo Push Token
    const pushTokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = pushTokenResult.data;

    if (!token) return null;

    if (
      lastRegisteredSync &&
      lastRegisteredSync.token === token &&
      (!userId || lastRegisteredSync.userId === userId)
    ) {
      return token;
    }

    // 7. Synchronize token with backend API
    await api.post("/notifications/push-token", {
      token,
      platform: Platform.OS,
    });

    lastRegisteredSync = { userId, token };
    return token;
  } catch (error) {
    // Defensive design: never allow notification registration errors to crash the app
    console.warn("[Push] Push token registration skipped or failed:", error);
    return null;
  }
}

/**
 * Revokes the device's push token from the backend database on sign out.
 */
export async function unregisterPushNotificationsAsync(token?: string): Promise<void> {
  try {
    if (Platform.OS === "web" || isAndroidExpoGo) {
      lastRegisteredSync = null;
      return;
    }

    const Notifications = getNotifications();
    let tokenToRevoke = token ?? lastRegisteredSync?.token;

    if (!tokenToRevoke && Notifications) {
      const projectId = resolveEasProjectId();
      if (projectId && Device.isDevice) {
        const result = await Notifications.getExpoPushTokenAsync({ projectId }).catch(() => null);
        tokenToRevoke = result?.data;
      }
    }

    if (tokenToRevoke) {
      await api.delete("/notifications/push-token", {
        data: { token: tokenToRevoke },
      });
    }
  } catch (error) {
    // Suppress network errors during logout unregister to prevent blocking logout
    console.warn("[Push] Unregistering push token failed:", error);
  } finally {
    lastRegisteredSync = null;
  }
}
