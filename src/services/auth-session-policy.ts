const PUBLIC_AUTH_PATH_PREFIXES = [
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/email-otp",
  "/auth/forget-password",
  "/auth/reset-password",
];

const NON_SESSION_INVALIDATING_PATH_PREFIXES = [
  "/notifications/push-token",
];

/**
 * Determines whether an HTTP error represents an expired, invalidated, or
 * restricted authenticated session that requires clearing local auth state.
 */
export function shouldHandleSessionInvalidation(
  status: number | undefined,
  url: string | undefined,
  responseData: unknown,
): boolean {
  if (!status) return false;
  const normalizedUrl = (url || "").toLowerCase();
  if (
    PUBLIC_AUTH_PATH_PREFIXES.some((prefix) => normalizedUrl.includes(prefix)) ||
    NON_SESSION_INVALIDATING_PATH_PREFIXES.some((prefix) =>
      normalizedUrl.includes(prefix),
    )
  ) {
    return false;
  }

  if (status === 401) return true;

  if (status === 403 && responseData && typeof responseData === "object") {
    const dataRecord = responseData as Record<string, unknown>;
    if (dataRecord.code === "UGC_TERMS_REQUIRED") {
      return false;
    }
    if (dataRecord.code === "ACCOUNT_RESTRICTED") {
      return true;
    }
    const rawMsg = dataRecord.error || dataRecord.message || "";
    return (
      typeof rawMsg === "string" &&
      /account\s+(has\s+been\s+|is\s+)?restricted/i.test(rawMsg)
    );
  }

  return false;
}
