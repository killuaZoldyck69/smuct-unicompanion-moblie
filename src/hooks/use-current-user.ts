import { useQuery } from "@tanstack/react-query";
import { authClient, type AuthSessionRecord } from "../services/auth-client";
import {
  clearStoredAuthSession,
  getStoredSessionData,
  setStoredSessionData,
} from "../services/session-storage";
import { normalizeUserRole } from "@/features/auth/auth-helpers";
import type { UserRole, User } from "@/features/auth/types";

interface StoredSessionUserShape {
  role?: unknown;
  isRestricted?: boolean | null;
  emailVerified?: boolean;
  [key: string]: unknown;
}

interface StoredSessionPayload {
  user?: StoredSessionUserShape | null;
  session?: AuthSessionRecord | null;
}

export interface CurrentUserResult {
  user: User | null;
  role: UserRole;
  session: AuthSessionRecord | null;
  isPending: boolean;
  isAuthenticated: boolean;
  refetch: () => void;
}

export const useCurrentUser = (): CurrentUserResult => {
  const { data, isPending, refetch } = useQuery<StoredSessionPayload | null>({
    queryKey: ["currentUser"],
    queryFn: async () => {
      try {
        const sessionRes = await authClient.getSession();
        const errStatus = (sessionRes as { error?: { status?: number } | null })
          ?.error?.status;

        if (errStatus === 401 || errStatus === 403) {
          await clearStoredAuthSession();
          return null;
        }

        const remoteUser = sessionRes?.data?.user as
          | StoredSessionUserShape
          | undefined;
        if (remoteUser) {
          if (remoteUser.isRestricted || remoteUser.emailVerified === false) {
            await clearStoredAuthSession();
            return null;
          }
          await setStoredSessionData(sessionRes.data);
          return sessionRes.data as StoredSessionPayload;
        }

        // Only treat missing user as logged-out when there was no transport/server error.
        if (!sessionRes?.error) {
          await clearStoredAuthSession();
          return null;
        }
      } catch {
        // Offline or network failure: fall back to cached session below.
      }

      const cached = await getStoredSessionData<StoredSessionPayload>();
      if (
        cached?.user?.isRestricted === true ||
        cached?.user?.emailVerified === false
      ) {
        return null;
      }
      return cached ?? null;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnMount: true,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const session = data?.session ?? null;
  const role = normalizeUserRole(data?.user?.role);
  const user = data?.user ? ({ ...data.user, role } as unknown as User) : null;

  return {
    user,
    role,
    session,
    isPending,
    isAuthenticated: Boolean(user),
    refetch,
  };
};
