import { useEffect, useRef, useCallback, useState } from "react";
import { useRouter } from "expo-router";
import { authClient } from "@/services/auth-client";
import { getStudentProfile } from "@/services/student-service";
import {
  clearStoredAuthSession,
  getStoredOnboardingState,
  getStoredSessionData,
  getStoredSessionToken,
  setStoredOnboardingState,
  setStoredSessionData,
} from "@/services/session-storage";
import {
  RemoteSessionCheckResult,
  SPLASH_AUTH_CHECK_TIMEOUT_MS,
  SplashRouteDecision,
  StudentProfileCheckStatus,
  canSplashNavigate,
  resolveSplashRoute,
} from "@/features/auth/auth-routing-logic";
import { SplashFlowResult } from "../types";

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Request timed out"));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function isSessionNetworkError(err: any): boolean {
  if (!err) return false;
  const status = err?.status ?? err?.response?.status;
  if (typeof status === "number" && status > 0) {
    return status >= 500;
  }
  const msg = String(err?.message || err?.statusText || "").toLowerCase();
  return (
    msg.includes("network") ||
    msg.includes("fetch") ||
    msg.includes("offline") ||
    msg.includes("timeout") ||
    msg.includes("failed to connect") ||
    status === 0 ||
    status === undefined
  );
}

/**
 * Decoupled hook managing splash screen session verification,
 * onboarding status enforcement, and secure routing (Mobile-19, Mobile-20).
 */
export function useSplashFlow(): SplashFlowResult {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  const isMountedRef = useRef(true);
  const hasNavigatedRef = useRef(false);
  const authResolvedRef = useRef(false);
  const uiReadyRef = useRef(false);
  const destinationRef = useRef<SplashRouteDecision["destination"] | null>(null);

  const tryNavigate = useCallback(() => {
    if (
      !isMountedRef.current ||
      !destinationRef.current ||
      !canSplashNavigate({
        authResolved: authResolvedRef.current,
        uiReady: uiReadyRef.current,
        hasNavigated: hasNavigatedRef.current,
      })
    ) {
      return;
    }

    hasNavigatedRef.current = true;
    setIsLoading(false);
    router.replace(destinationRef.current);
  }, [router]);

  useEffect(() => {
    isMountedRef.current = true;
    hasNavigatedRef.current = false;
    authResolvedRef.current = false;
    uiReadyRef.current = false;
    destinationRef.current = null;

    async function checkAuthStatus() {
      const [storedToken, storedSession, storedOnboarded] = await Promise.all([
        getStoredSessionToken(),
        getStoredSessionData<{ user?: any; session?: any }>(),
        getStoredOnboardingState(),
      ]);

      if (!isMountedRef.current) return;

      const cachedSession = {
        hasToken: Boolean(storedToken || storedSession?.user),
        user: storedSession?.user ?? null,
        onboarded: storedOnboarded,
      };

      let sessionCheck: RemoteSessionCheckResult = { status: "unauthenticated" };
      let studentProfileCheck: StudentProfileCheckStatus = "not_applicable";

      try {
        const sessionRes = await withTimeout(
          authClient.getSession(),
          SPLASH_AUTH_CHECK_TIMEOUT_MS,
        );
        if (!isMountedRef.current) return;

        const remoteUser = sessionRes?.data?.user as any;

        if (remoteUser) {
          sessionCheck = {
            status: "authenticated",
            user: {
              id: remoteUser.id,
              role: remoteUser.role,
              emailVerified: remoteUser.emailVerified,
              isRestricted: remoteUser.isRestricted,
            },
          };

          await setStoredSessionData({
            user: remoteUser,
            session: sessionRes?.data?.session,
          });
          if (!isMountedRef.current) return;

          const role = String(remoteUser.role || "STUDENT").toUpperCase();
          if (
            role === "STUDENT" &&
            remoteUser.emailVerified !== false &&
            !remoteUser.isRestricted
          ) {
            try {
              const profileRes = await withTimeout(
                getStudentProfile(),
                SPLASH_AUTH_CHECK_TIMEOUT_MS,
              );
              studentProfileCheck = profileRes ? "exists" : "not_found";
            } catch (profileErr: any) {
              const status = profileErr?.response?.status;
              if (status === 404) {
                studentProfileCheck = "not_found";
              } else if (status === 401 || status === 403) {
                studentProfileCheck = "unauthorized";
              } else {
                studentProfileCheck = "transient_error";
              }
            }
          }
        } else if (sessionRes?.error && isSessionNetworkError(sessionRes.error)) {
          sessionCheck = { status: "network_error" };
        } else {
          sessionCheck = { status: "unauthenticated" };
        }
      } catch {
        sessionCheck = { status: "network_error" };
      }

      if (!isMountedRef.current) return;

      const decision = resolveSplashRoute({
        sessionCheck,
        studentProfileCheck,
        cachedSession,
      });

      if (decision.shouldClearSession) {
        await clearStoredAuthSession();
      } else if (typeof decision.onboardedStateToPersist === "boolean") {
        await setStoredOnboardingState(decision.onboardedStateToPersist);
      }

      if (!isMountedRef.current) return;

      destinationRef.current = decision.destination;
      authResolvedRef.current = true;
      tryNavigate();
    }

    void checkAuthStatus();

    return () => {
      isMountedRef.current = false;
    };
  }, [tryNavigate]);

  const handleLoadingComplete = useCallback(() => {
    uiReadyRef.current = true;
    tryNavigate();
  }, [tryNavigate]);

  const handleSkip = useCallback(() => {
    uiReadyRef.current = true;
    setTimeout(tryNavigate, 100);
  }, [tryNavigate]);

  return {
    isLoading,
    handleLoadingComplete,
    handleSkip,
  };
}
