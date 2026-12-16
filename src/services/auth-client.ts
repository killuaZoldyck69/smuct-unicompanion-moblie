import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import { emailOTPClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_BASE_URL } from "./api-config";
import { getStoredSessionToken, setStoredSessionToken } from "./session-storage";

const AUTH_URL = `${API_BASE_URL}/api/auth`;

export interface AuthClientError {
  message?: string;
  status?: number;
  statusText?: string;
  code?: string;
}

export interface AuthSessionRecord {
  id?: string;
  token?: string | null;
  expiresAt?: string | Date;
  [key: string]: unknown;
}

export interface AuthSessionPayload {
  token?: string | null;
  user?: Record<string, unknown> | null;
  session?: AuthSessionRecord | null;
}

export interface AuthClientResponse<T = AuthSessionPayload> {
  data: T | null;
  error: AuthClientError | null;
}

export interface EmailOtpClientMethods {
  sendVerificationOtp: (params: {
    email: string;
    type: "email-verification" | "forget-password" | "sign-in" | "change-email";
  }) => Promise<AuthClientResponse>;
  verifyEmail: (params: {
    email: string;
    otp: string;
  }) => Promise<AuthClientResponse>;
  requestPasswordReset: (params: {
    email: string;
  }) => Promise<AuthClientResponse>;
  resetPassword: (params: {
    email: string;
    otp: string;
    password: string;
  }) => Promise<AuthClientResponse>;
}

export interface ChangePasswordParams {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions?: boolean;
}

export interface ChangePasswordResult {
  data: { token?: string | null } | null;
  error: { message?: string } | null;
}

export const authClient = createAuthClient({
  baseURL: AUTH_URL,
  fetchOptions: {
    credentials: "include",
    headers:
      Platform.OS !== "web" ? { Origin: "smuct-unicompanion://" } : undefined,
    onRequest: async (context) => {
      if (Platform.OS !== "web") {
        const token = await getStoredSessionToken();

        if (token) {
          context.headers.set("Authorization", `Bearer ${token}`);
          if (!context.headers.get("cookie")) {
            context.headers.set("cookie", `better-auth.session_token=${token}`);
          }
        }

        context.headers.set("Origin", "smuct-unicompanion://");
      }
    },
    onSuccess: async (context) => {
      if (Platform.OS === "web") return;
      const payload = context.data as AuthSessionPayload | null | undefined;
      const rawToken = payload?.token || payload?.session?.token;
      if (rawToken) {
        await setStoredSessionToken(String(rawToken));
      }
    },
  },
  plugins: [
    emailOTPClient(),
    ...(Platform.OS !== "web"
      ? [
          // @better-auth/expo ships a slightly older BetterAuthClientPlugin signature than better-auth/react
          expoClient({
            scheme: "smuct-unicompanion",
            storage: SecureStore,
          }) as unknown as ReturnType<typeof emailOTPClient>,
        ]
      : []),
  ],
}) as ReturnType<typeof createAuthClient> & {
  emailOtp: EmailOtpClientMethods;
  changePassword: (params: ChangePasswordParams) => Promise<ChangePasswordResult>;
};
