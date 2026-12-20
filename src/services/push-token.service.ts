import * as Device from "expo-device";
import Constants from "expo-constants";
import type { DevicePushToken } from "expo-notifications";
import { Platform } from "react-native";
import { colors } from "@/theme/colors";
import api from "./api";
import { getNotifications, isAndroidExpoGo } from "./notifications-runtime";
import { registerSessionCleanupListener } from "./session-storage";

const PUSH_REGISTER_TIMEOUT_MS = 45_000;
const PUSH_UNREGISTER_TIMEOUT_MS = 10_000;

let lastRegisteredSync: { userId: string; token: string } | null = null;
let lastObservedDeviceToken: string | null = null;
let inFlightRegistration: {
  userId: string;
  deviceToken: string | null;
  promise: Promise<string | null>;
} | null = null;
let isUnregistering = false;

function extractDevicePushTokenValue(
  token?: DevicePushToken | null,
): string | null {
  if (!token || typeof token.data !== "string") return null;
  const trimmed = token.data.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function resetPushTokenSyncState(): void {
  lastRegisteredSync = null;
  lastObservedDeviceToken = null;
  inFlightRegistration = null;
}

export function hasSyncedPushTokenForUser(userId?: string | null): boolean {
  const trimmed = userId?.trim();
  if (!trimmed || !lastRegisteredSync) return false;
  return lastRegisteredSync.userId === trimmed && Boolean(lastRegisteredSync.token);
}

registerSessionCleanupListener(() => {
  resetPushTokenSyncState();
});

function formatSafeErrorTag(error: unknown): string {
  if (!error || typeof error !== "object") return "UnknownError";
  const record = error as { name?: unknown; response?: { status?: unknown } };
  const name = typeof record.name === "string" ? record.name : "UnknownError";
  const status =
    typeof record.response?.status === "number" ? record.response.status : null;
  return status !== null ? `${name}(${status})` : name;
}

function resolveEasProjectId(): string | undefined {
  const raw =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Initializes Android notification channels, requests OS permissions,
 * and synchronizes the unique Expo push token with the backend server.
 * Completely guarded against web, emulators, Expo Go limits, and offline errors.
 */
export async function registerForPushNotificationsAsync(
  userId?: string,
  options?: { forceRefresh?: boolean; devicePushToken?: DevicePushToken },
): Promise<string | null> {
  if (Platform.OS === "web" || isUnregistering) {
    return null;
  }

  const trimmedUserId = userId?.trim();
  if (!trimmedUserId) {
    return null;
  }

  const incomingDeviceToken = extractDevicePushTokenValue(
    options?.devicePushToken,
  );

  // Guard against duplicate Android onDevicePushToken emissions
  if (
    incomingDeviceToken !== null &&
    incomingDeviceToken === lastObservedDeviceToken &&
    (inFlightRegistration?.userId === trimmedUserId ||
      hasSyncedPushTokenForUser(trimmedUserId))
  ) {
    return inFlightRegistration?.userId === trimmedUserId
      ? inFlightRegistration.promise
      : (lastRegisteredSync?.token ?? null);
  }

  // Coalesce concurrent/rapid registration calls for the same user
  if (
    inFlightRegistration &&
    inFlightRegistration.userId === trimmedUserId &&
    (!options?.forceRefresh ||
      incomingDeviceToken === inFlightRegistration.deviceToken)
  ) {
    return inFlightRegistration.promise;
  }

  const registrationPromise = (async (): Promise<string | null> => {
    try {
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
        console.warn("[Push] EAS Project ID missing from expo config.");
        return null;
      }

      if (incomingDeviceToken) {
        lastObservedDeviceToken = incomingDeviceToken;
      }

      // 6. Obtain Expo Push Token (pass devicePushToken when provided to skip re-emitting onDevicePushToken)
      const pushTokenResult = await Notifications.getExpoPushTokenAsync({
        projectId,
        ...(options?.devicePushToken
          ? { devicePushToken: options.devicePushToken }
          : {}),
      });
      const token = pushTokenResult.data;

      if (!token) return null;

      if (
        !options?.forceRefresh &&
        lastRegisteredSync &&
        lastRegisteredSync.token === token &&
        lastRegisteredSync.userId === trimmedUserId
      ) {
        return token;
      }

      if (isUnregistering) {
        return null;
      }

      // 7. Synchronize token with backend API (45s timeout for Render Free cold starts)
      await api.post(
        "/notifications/push-token",
        {
          token,
          platform: Platform.OS,
        },
        { timeout: PUSH_REGISTER_TIMEOUT_MS },
      );

      lastRegisteredSync = { userId: trimmedUserId, token };
      return token;
    } catch (error: unknown) {
      // Defensive design: never allow notification registration errors to crash the app
      console.warn("[Push] Push token registration skipped or failed:", formatSafeErrorTag(error));
      return null;
    }
  })();

  inFlightRegistration = {
    userId: trimmedUserId,
    deviceToken: incomingDeviceToken,
    promise: registrationPromise,
  };

  try {
    return await registrationPromise;
  } finally {
    if (inFlightRegistration?.promise === registrationPromise) {
      inFlightRegistration = null;
    }
  }
}

/**
 * Revokes this device's push token from the backend database on sign out.
 */
export async function unregisterPushNotificationsAsync(token?: string): Promise<void> {
  isUnregistering = true;
  try {
    if (Platform.OS === "web" || isAndroidExpoGo) {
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
        timeout: PUSH_UNREGISTER_TIMEOUT_MS,
      });
    }
  } catch (error: unknown) {
    // Suppress network errors during logout unregister to prevent blocking logout
    console.warn("[Push] Unregistering push token failed:", formatSafeErrorTag(error));
  } finally {
    isUnregistering = false;
    resetPushTokenSyncState();
  }
}
