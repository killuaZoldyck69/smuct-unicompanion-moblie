// src/services/api.ts
import axios from "axios";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { API_BASE_URL } from "./api-config";
import { authClient } from "./auth-client";
import { shouldHandleSessionInvalidation } from "./auth-session-policy";
import { queryClient } from "./query-client";
import {
  clearStoredAuthSession,
  getStoredSessionData,
  getStoredSessionToken,
} from "./session-storage";

export { shouldHandleSessionInvalidation };

const API_URL = `${API_BASE_URL}/api`;

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Retrieves the session token or formatted cookie from Better Auth / SecureStore
 */
async function getAuthCredentials(): Promise<{
  token?: string;
  cookie?: string;
}> {
  try {
    // 1. Web platform: rely strictly on HttpOnly cookies via withCredentials
    if (Platform.OS === "web") {
      return {};
    }

    let cookie: string | undefined = await (authClient as any).getCookie?.();
    let token: string | undefined;

    // 2. If authClient returns formatted cookie string, parse session token
    if (typeof cookie === "string" && cookie.length > 0) {
      const match = cookie.match(
        /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=([^;]+)/,
      );
      if (match && match[1]) {
        token = decodeURIComponent(match[1]);
      }
    } else {
      cookie = undefined;
    }

    // 2. Fallback to SecureStore stored cookie map
    if (!token) {
      const storedCookieJson = await SecureStore.getItemAsync("better-auth_cookie");
      if (storedCookieJson) {
        try {
          const parsed = JSON.parse(storedCookieJson);
          const cookieObj =
            parsed["better-auth.session_token"] ||
            parsed["__Secure-better-auth.session_token"];
          if (cookieObj?.value) {
            token = cookieObj.value;
            if (!cookie) {
              cookie = `better-auth.session_token=${token}`;
            }
          }
        } catch {
          // ignore parse error
        }
      }
    }

    // 3. Fallback to SecureStore session cache
    if (!token) {
      const storedSessionJson = await SecureStore.getItemAsync(
        "better-auth_session_data",
      );
      if (storedSessionJson) {
        try {
          const parsed = JSON.parse(storedSessionJson);
          if (parsed?.session?.token) {
            token = parsed.session.token;
            if (!cookie) {
              cookie = `better-auth.session_token=${token}`;
            }
          }
        } catch {
          // ignore parse error
        }
      }
    }

    // 4. Legacy fallback
    if (!token) {
      const legacyToken = await SecureStore.getItemAsync(
        "better-auth.session_token",
      );
      if (legacyToken) {
        token = legacyToken;
        if (!cookie) {
          cookie = `better-auth.session_token=${token}`;
        }
      }
    }

    return { token, cookie };
  } catch (error) {
    console.error("Error retrieving auth credentials:", error);
    return {};
  }
}

api.interceptors.request.use(
  async (config) => {
    try {
      const { token, cookie } = await getAuthCredentials();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      if (cookie && !config.headers.cookie && Platform.OS !== "web") {
        config.headers.cookie = cookie;
      }

      // If data is FormData, remove Content-Type so Axios/React Native automatically generates the multipart header with boundary
      const isFormData =
        config.data instanceof FormData ||
        (config.data &&
          typeof config.data === "object" &&
          (typeof (config.data as any).append === "function" ||
            "_parts" in (config.data as any)));

      if (isFormData && config.headers) {
        delete config.headers["Content-Type"];
        delete config.headers["content-type"];
      }
    } catch (error) {
      console.error("Error attaching auth headers:", error);
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let sessionResetPromise: Promise<void> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status: number | undefined = error?.response?.status;
    const url: string | undefined = error?.config?.url;
    const data = error?.response?.data;

    if (shouldHandleSessionInvalidation(status, url, data)) {
      if (!sessionResetPromise) {
        sessionResetPromise = (async () => {
          try {
            const hasCachedQueryUser = Boolean(
              queryClient.getQueryData(["currentUser"]),
            );
            const cachedSession = await getStoredSessionData<{
              user?: { id?: string };
            }>().catch(() => null);
            const storedToken = await getStoredSessionToken().catch(() => null);

            if (!hasCachedQueryUser && !cachedSession?.user && !storedToken) {
              return;
            }

            const cachedUserId = cachedSession?.user?.id ?? null;

            await clearStoredAuthSession(cachedUserId);

            queryClient.setQueryData(["currentUser"], null);
            queryClient.removeQueries({
              predicate: (q) =>
                q.queryKey[0] !== "weather_compact" &&
                q.queryKey[0] !== "currentUser",
            });
            router.replace("/(auth)/login");
          } finally {
            setTimeout(() => {
              sessionResetPromise = null;
            }, 1500);
          }
        })();
      }
      await sessionResetPromise;
    }

    return Promise.reject(error);
  },
);

export default api;
