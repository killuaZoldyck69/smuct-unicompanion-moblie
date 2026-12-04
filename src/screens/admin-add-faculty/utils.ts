import { isSafeExternalHttpUrl } from "@/features/directory/directory-logic";
import { MAX_PASSWORD_LENGTH } from "./constants";

/**
 * Utility functions for input sanitization and validation
 * in the Admin Add Faculty module.
 */

/**
 * Sanitizes Teacher ID to ensure it only contains numeric digits (long integer).
 */
export function sanitizeTeacherId(val: string): string {
  return val.replace(/\D/g, "");
}

/**
 * Auto-formats full name by capitalizing the first letter of each word (Title Case).
 * Example: "dr. john doe" -> "Dr. John Doe", "md. rafiqul islam" -> "Md. Rafiqul Islam"
 */
export function capitalizeWords(text: string): string {
  return text.replace(/(?:^|\s)\S/g, (char) => char.toUpperCase());
}

/**
 * Sanitizes institutional email address (lowercase and trimmed).
 */
export function sanitizeEmail(val: string): string {
  return val.trim().toLowerCase();
}

/**
 * Validates email address format.
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
}

/**
 * Validates that an optional custom temporary password satisfies all complexity and length rules.
 */
export function validatePasswordComplexity(password: string): {
  isValid: boolean;
  message?: string;
} {
  if (password.length < 8) {
    return {
      isValid: false,
      message: "Password must be at least 8 characters long.",
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      isValid: false,
      message: `Password must not exceed ${MAX_PASSWORD_LENGTH} characters.`,
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least one uppercase letter (A-Z).",
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least one lowercase letter (a-z).",
    };
  }
  if (!/[0-9]/.test(password)) {
    return {
      isValid: false,
      message: "Password must contain at least one number (0-9).",
    };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return {
      isValid: false,
      message:
        "Password must contain at least one special character (e.g. !@#$%^&*).",
    };
  }
  return { isValid: true };
}

/**
 * Validates and normalizes an optional external HTTP(S) URL.
 */
export function normalizeOptionalHttpUrl(rawUrl: string): {
  value?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { value: undefined };
  }
  const safeUrl = isSafeExternalHttpUrl(trimmed);
  if (!safeUrl) {
    return {
      error:
        "Please enter a valid http(s) URL (e.g. https://linkedin.com/in/username).",
    };
  }
  return { value: safeUrl };
}

/**
 * Checks whether consultation slot end time is strictly after start time (same-day clock).
 */
export function isEndTimeAfterStartTime(start: Date, end: Date): boolean {
  const startMinutes = start.getHours() * 60 + start.getMinutes();
  const endMinutes = end.getHours() * 60 + end.getMinutes();
  return endMinutes > startMinutes;
}

/**
 * Sanitizes input to allow digits/numbers only.
 */
export function sanitizeDigitsOnly(val: string): string {
  return val.replace(/\D/g, "");
}

/**
 * Formats a Date object into "hh:mm AM/PM" format.
 */
export function formatTimeAmPm(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const hoursStr = hours < 10 ? `0${hours}` : `${hours}`;
  return `${hoursStr}:${minutesStr} ${ampm}`;
}
