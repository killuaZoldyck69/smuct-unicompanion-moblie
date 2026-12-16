export interface LogoutDependencies {
  unregisterPushToken: () => Promise<void>;
  signOutRemote: () => Promise<void>;
  clearLocalSession: () => Promise<void>;
  clearDriveTokens?: () => Promise<void>;
  clearQueryCache: () => void;
  navigateToLogin: () => void;
}

export interface LogoutCleanupResult {
  pushUnregistered: boolean;
  remoteRevoked: boolean;
  localCleared: boolean;
}

const PUSH_UNREGISTER_TIMEOUT_MS = 3500;
const REMOTE_SIGNOUT_TIMEOUT_MS = 5000;

async function runWithTimeout(
  fn: () => Promise<void>,
  timeoutMs: number,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Logout step timed out")),
          timeoutMs,
        );
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Executes an ordered, local-first sign-out flow:
 * 1. Unregister push token BEFORE revoking session (since DELETE /push-token requires auth)
 * 2. Revoke remote Better Auth session
 * 3. Always purge local auth storage, Drive tokens, query cache, and navigate to login
 */
export async function executeLogoutCleanup(
  deps: LogoutDependencies
): Promise<LogoutCleanupResult> {
  let pushUnregistered = false;
  let remoteRevoked = false;
  let localCleared = false;

  try {
    pushUnregistered = await runWithTimeout(
      deps.unregisterPushToken,
      PUSH_UNREGISTER_TIMEOUT_MS,
    );
    remoteRevoked = await runWithTimeout(
      deps.signOutRemote,
      REMOTE_SIGNOUT_TIMEOUT_MS,
    );
  } finally {
    try {
      await deps.clearLocalSession();
      localCleared = true;
    } catch {
      localCleared = false;
    }

    if (deps.clearDriveTokens) {
      await deps.clearDriveTokens().catch(() => {});
    }

    deps.clearQueryCache();
    deps.navigateToLogin();
  }

  return { pushUnregistered, remoteRevoked, localCleared };
}
