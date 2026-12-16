import type { UserRole } from "./types.ts";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeUserRole(raw: unknown): UserRole {
  if (typeof raw !== "string") return "STUDENT";
  const upper = raw.trim().toUpperCase();
  if (upper === "TEACHER" || upper === "ADMIN" || upper === "STUDENT") {
    return upper;
  }
  return "STUDENT";
}

export function readRouteParam(
  param: string | string[] | undefined,
): string {
  const raw = Array.isArray(param) ? param[0] : param;
  return typeof raw === "string" ? raw.trim() : "";
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    const msg = (error as { message: string }).message.trim();
    if (msg.length > 0) return msg;
  }
  return fallback;
}
