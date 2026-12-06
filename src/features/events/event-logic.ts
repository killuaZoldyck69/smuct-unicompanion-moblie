import {
  UUID_PATTERN,
  decodeHtmlEntities,
} from "@/features/notices/notice-logic";

export const EVENT_CATEGORIES = [
  "WORKSHOP",
  "TECH",
  "ACADEMIC",
  "CULTURAL",
  "SEMINAR",
  "SPORTS",
  "CLUB",
  "GENERAL",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_FILTER_CATEGORIES = ["ALL", ...EVENT_CATEGORIES] as const;

export type EventFilterCategory = (typeof EVENT_FILTER_CATEGORIES)[number];

export const EVENT_TABS = ["upcoming", "today", "past", "all"] as const;

export type EventTabType = (typeof EVENT_TABS)[number];

export const EVENT_SEARCH_MAX_LENGTH = 100;
export const EVENT_PAGE_SIZE = 10;
export const EVENT_MAX_PAGE = 200;
export const EVENT_MAX_LIMIT = 50;
export const EVENT_REQUEST_TIMEOUT_MS = 45_000;
export const EVENT_CALENDAR_DESCRIPTION_MAX_LENGTH = 400;
export const EVENT_TITLE_MIN_LENGTH = 3;
export const EVENT_TITLE_MAX_LENGTH = 200;
export const EVENT_LOCATION_MIN_LENGTH = 2;
export const EVENT_LOCATION_MAX_LENGTH = 200;
export const EVENT_ORGANIZER_MAX_LENGTH = 150;
export const EVENT_DESCRIPTION_PLAIN_MAX_LENGTH = 10_000;
export const EVENT_DESCRIPTION_HTML_MAX_LENGTH = 20_000;
export const EVENT_YEAR_MIN = 2000;
export const EVENT_YEAR_MAX = 2100;
export const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

const EVENT_IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9:_-]{8,128}$/;
let eventIdempotencyCounter = 0;

const DHAKA_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DHAKA_MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DHAKA_WEEKDAYS_SHORT = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

const DHAKA_WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const CANONICAL_CATEGORY_SET = new Set<string>(EVENT_CATEGORIES);
const CANONICAL_TAB_SET = new Set<string>(EVENT_TABS);

function toDhakaUtcDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return null;
  return new Date(ts + DHAKA_OFFSET_MS);
}

export function isValidEventUuid(id: unknown): id is string {
  return typeof id === "string" && UUID_PATTERN.test(id.trim());
}

export function normalizeEventTabParam(raw: unknown): EventTabType {
  if (typeof raw !== "string") return "upcoming";
  const normalized = raw.trim().toLowerCase();
  return CANONICAL_TAB_SET.has(normalized)
    ? (normalized as EventTabType)
    : "upcoming";
}

export function normalizeEventCategoryParam(raw: unknown): EventFilterCategory {
  if (typeof raw !== "string") return "ALL";
  const normalized = raw.trim().toUpperCase();
  if (!normalized || normalized === "ALL") return "ALL";
  return CANONICAL_CATEGORY_SET.has(normalized)
    ? (normalized as EventCategory)
    : "ALL";
}

export function normalizeEventCategory(raw: unknown): EventCategory {
  if (typeof raw !== "string") return "GENERAL";
  const normalized = raw.trim().toUpperCase();
  return CANONICAL_CATEGORY_SET.has(normalized)
    ? (normalized as EventCategory)
    : "GENERAL";
}

export interface DhakaDayBounds {
  year: number;
  month: number;
  day: number;
  startUtc: Date;
  endUtc: Date;
}

/**
 * Computes Asia/Dhaka (UTC+6) start/end UTC boundaries for the calendar day of `now`.
 */
export function getDhakaDayBoundsUtc(now: Date = new Date()): DhakaDayBounds {
  const dhaka = new Date(now.getTime() + DHAKA_OFFSET_MS);
  const year = dhaka.getUTCFullYear();
  const month = dhaka.getUTCMonth() + 1;
  const day = dhaka.getUTCDate();
  const startUtc = new Date(Date.UTC(year, month - 1, day) - DHAKA_OFFSET_MS);
  const endUtc = new Date(
    Date.UTC(year, month - 1, day + 1) - DHAKA_OFFSET_MS - 1,
  );
  return { year, month, day, startUtc, endUtc };
}

/**
 * Classifies an event timestamp relative to today's boundaries in Asia/Dhaka (`§29.2`).
 */
export function classifyEventStatusInDhaka(
  dateStr: string | null | undefined,
  now: Date = new Date(),
): { isToday: boolean; isPast: boolean; isValid: boolean } {
  if (!dateStr) {
    return { isToday: false, isPast: false, isValid: false };
  }
  const parsed = new Date(dateStr);
  const ts = parsed.getTime();
  if (Number.isNaN(ts)) {
    return { isToday: false, isPast: false, isValid: false };
  }
  const { startUtc, endUtc } = getDhakaDayBoundsUtc(now);
  const isToday = ts >= startUtc.getTime() && ts <= endUtc.getTime();
  const isPast = ts < startUtc.getTime();
  return { isToday, isPast, isValid: true };
}

/**
 * Converts event HTML description into readable plain text for copy/share/calendar details
 * without destroying literal `<` comparisons such as `Fee < 500` or `CGPA < 3.0`.
 */
export function extractPlainTextForEventCopyShare(
  raw?: string | null,
): string {
  if (!raw) return "";
  const cleaned = raw
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div)>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n");
  return decodeHtmlEntities(cleaned).trim();
}

export interface EventsQueryInput {
  page?: number;
  limit?: number;
  tab?: EventTabType | string;
  category?: EventFilterCategory | string;
  search?: string;
  sortBy?: "eventDate" | "createdAt" | "title";
  sortOrder?: "asc" | "desc";
}

export interface NormalizedEventsQueryParams {
  page: number;
  limit: number;
  tab: EventTabType;
  category?: EventCategory;
  search?: string;
  sortBy?: "eventDate" | "createdAt" | "title";
  sortOrder?: "asc" | "desc";
}

export function buildEventsQueryParams(
  params?: EventsQueryInput,
): NormalizedEventsQueryParams {
  const rawPage = params?.page ?? 1;
  const page =
    typeof rawPage === "number" && Number.isFinite(rawPage) && rawPage >= 1
      ? Math.min(EVENT_MAX_PAGE, Math.trunc(rawPage))
      : 1;

  const rawLimit = params?.limit ?? EVENT_PAGE_SIZE;
  const limit =
    typeof rawLimit === "number" && Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(EVENT_MAX_LIMIT, Math.trunc(rawLimit))
      : EVENT_PAGE_SIZE;

  const tab = normalizeEventTabParam(params?.tab);
  const normalizedCategory = normalizeEventCategoryParam(params?.category);
  const trimmedSearch =
    typeof params?.search === "string"
      ? params.search.trim().slice(0, EVENT_SEARCH_MAX_LENGTH)
      : "";

  return {
    page,
    limit,
    tab,
    ...(normalizedCategory !== "ALL" ? { category: normalizedCategory } : {}),
    ...(trimmedSearch ? { search: trimmedSearch } : {}),
    ...(params?.sortBy ? { sortBy: params.sortBy } : {}),
    ...(params?.sortOrder ? { sortOrder: params.sortOrder } : {}),
  };
}

export function deduplicateEventsById<T extends { id: string }>(
  items: readonly T[],
): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

/**
 * Formats an event timestamp in Asia/Dhaka (UTC+6) without relying on Android/Hermes Intl tzdata.
 */
export function formatEventDateInDhaka(
  dateStr: string | null | undefined,
  style: "short" | "longWithWeekday" = "short",
): string {
  const dhaka = toDhakaUtcDate(dateStr);
  if (!dhaka) return "TBA";

  const year = dhaka.getUTCFullYear();
  const monthIndex = dhaka.getUTCMonth();
  const day = dhaka.getUTCDate();
  if (style === "longWithWeekday") {
    const weekday = DHAKA_WEEKDAYS_LONG[dhaka.getUTCDay()];
    return `${weekday}, ${DHAKA_MONTHS_LONG[monthIndex]} ${day}, ${year}`;
  }
  return `${DHAKA_MONTHS_SHORT[monthIndex]} ${day}, ${year}`;
}

/**
 * Returns full Asia/Dhaka (UTC+6) date & weekday strings for detail views.
 */
export function formatEventFullDateInDhaka(
  dateStr: string | null | undefined,
): { dayMonthYear: string; weekdayText: string } {
  const dhaka = toDhakaUtcDate(dateStr);
  if (!dhaka) {
    return { dayMonthYear: "Date TBA", weekdayText: "TBA" };
  }
  const day = dhaka.getUTCDate();
  const month = DHAKA_MONTHS_LONG[dhaka.getUTCMonth()];
  const year = dhaka.getUTCFullYear();
  const weekdayText = DHAKA_WEEKDAYS_LONG[dhaka.getUTCDay()];
  return { dayMonthYear: `${day} ${month}, ${year}`, weekdayText };
}

/**
 * Returns compact Asia/Dhaka (UTC+6) calendar-tile parts for feed cards.
 */
export function getEventDateComponentsInDhaka(
  dateStr: string | null | undefined,
): { month: string; dayNumber: string; weekday: string } {
  const dhaka = toDhakaUtcDate(dateStr);
  if (!dhaka) {
    return { month: "TBA", dayNumber: "--", weekday: "---" };
  }
  const month = DHAKA_MONTHS_SHORT[dhaka.getUTCMonth()].toUpperCase();
  const dayNumber = String(dhaka.getUTCDate()).padStart(2, "0");
  const weekday = DHAKA_WEEKDAYS_SHORT[dhaka.getUTCDay()];
  return { month, dayNumber, weekday };
}

/**
 * Formats an event time in Asia/Dhaka (UTC+6) 12-hour format without Intl tzdata dependency.
 */
export function formatEventTimeInDhaka(
  dateStr: string | null | undefined,
): string {
  const dhaka = toDhakaUtcDate(dateStr);
  if (!dhaka) return "TBA";
  const hours24 = dhaka.getUTCHours();
  const minutes = dhaka.getUTCMinutes();
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export interface GoogleCalendarUrlInput {
  title?: string | null;
  location?: string | null;
  description?: string | null;
  eventDate?: string | null;
  createdAt?: string | null;
}

/**
 * Builds a bounded Google Calendar template URL (truncating rich descriptions for Android Intent safety).
 */
export function buildGoogleCalendarEventUrl(
  event: GoogleCalendarUrlInput,
): string | null {
  const rawDate = event.eventDate || event.createdAt;
  if (!rawDate) return null;

  const startDate = new Date(rawDate);
  if (Number.isNaN(startDate.getTime())) return null;

  const startIso = startDate.toISOString().replace(/-|:|\.\d\d\d/g, "");
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
  const endIso = endDate.toISOString().replace(/-|:|\.\d\d\d/g, "");

  const cleanDesc = extractPlainTextForEventCopyShare(event.description);
  const truncatedDesc =
    cleanDesc.length > EVENT_CALENDAR_DESCRIPTION_MAX_LENGTH
      ? `${cleanDesc.slice(0, EVENT_CALENDAR_DESCRIPTION_MAX_LENGTH - 1).trimEnd()}…`
      : cleanDesc;

  const title = encodeURIComponent(event.title?.trim() || "Campus Event");
  const locationText = event.location?.trim() || "";
  const detailsText = `SMUCT Campus Event at ${
    locationText || "Designated Campus Venue"
  }.${truncatedDesc ? `\n\n${truncatedDesc}` : ""}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${encodeURIComponent(
    detailsText,
  )}&location=${encodeURIComponent(locationText)}`;
}

export function isValidEventIdempotencyKey(value?: string | null): boolean {
  return (
    typeof value === "string" &&
    EVENT_IDEMPOTENCY_KEY_PATTERN.test(value.trim())
  );
}

/**
 * Generates an idempotency key compliant with SHARED_CONTRACT §29.2 (`^[A-Za-z0-9:_-]{8,128}$`).
 */
export function generateEventIdempotencyKey(): string {
  eventIdempotencyCounter = (eventIdempotencyCounter + 1) % 1_000_000;
  const ts = Date.now().toString(36);
  const seq = eventIdempotencyCounter.toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `event_${ts}_${seq}_${rand}`.slice(0, 128);
}

/**
 * Parses an incoming date value safely within §29.2 calendar bounds (`2000..2100`).
 */
export function parseSafeEventDate(
  raw?: string | Date | null,
  fallback: Date = new Date(),
): Date {
  const safeFallback = Number.isNaN(fallback.getTime())
    ? new Date()
    : new Date(fallback.getTime());
  if (!raw) return safeFallback;
  const parsed = raw instanceof Date ? new Date(raw.getTime()) : new Date(raw);
  const ts = parsed.getTime();
  if (Number.isNaN(ts)) return safeFallback;
  const year = parsed.getUTCFullYear();
  if (year < EVENT_YEAR_MIN || year > EVENT_YEAR_MAX) {
    return safeFallback;
  }
  return parsed;
}

/**
 * Formats a Date into Asia/Dhaka (`UTC+6`) `YYYY-MM-DD` for web `<input type="date">`, returning `""` on invalid dates.
 */
export function toWebDateInputValue(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const dhaka = new Date(date.getTime() + DHAKA_OFFSET_MS);
  const year = dhaka.getUTCFullYear();
  const month = String(dhaka.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dhaka.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date into Asia/Dhaka (`UTC+6`) `HH:mm` for web `<input type="time">`, returning `""` on invalid dates.
 */
export function toWebTimeInputValue(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const dhaka = new Date(date.getTime() + DHAKA_OFFSET_MS);
  const hours = String(dhaka.getUTCHours()).padStart(2, "0");
  const minutes = String(dhaka.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Applies a native date picker selection in `Asia/Dhaka` (`UTC+6`) while preserving `current`'s Dhaka time.
 */
export function applyDhakaDateSelection(current: Date, picked: Date): Date {
  if (!(picked instanceof Date) || Number.isNaN(picked.getTime())) {
    return current;
  }
  const base = Number.isNaN(current.getTime()) ? new Date() : current;
  const baseDhaka = new Date(base.getTime() + DHAKA_OFFSET_MS);
  const pickedDhaka = new Date(picked.getTime() + DHAKA_OFFSET_MS);
  return new Date(
    Date.UTC(
      pickedDhaka.getUTCFullYear(),
      pickedDhaka.getUTCMonth(),
      pickedDhaka.getUTCDate(),
      baseDhaka.getUTCHours(),
      baseDhaka.getUTCMinutes(),
      0,
      0,
    ) - DHAKA_OFFSET_MS,
  );
}

/**
 * Applies a native time picker selection in `Asia/Dhaka` (`UTC+6`) while preserving `current`'s Dhaka date.
 */
export function applyDhakaTimeSelection(current: Date, picked: Date): Date {
  if (!(picked instanceof Date) || Number.isNaN(picked.getTime())) {
    return current;
  }
  const base = Number.isNaN(current.getTime()) ? new Date() : current;
  const baseDhaka = new Date(base.getTime() + DHAKA_OFFSET_MS);
  const pickedDhaka = new Date(picked.getTime() + DHAKA_OFFSET_MS);
  return new Date(
    Date.UTC(
      baseDhaka.getUTCFullYear(),
      baseDhaka.getUTCMonth(),
      baseDhaka.getUTCDate(),
      pickedDhaka.getUTCHours(),
      pickedDhaka.getUTCMinutes(),
      0,
      0,
    ) - DHAKA_OFFSET_MS,
  );
}

/**
 * Parses `YYYY-MM-DD` (rejecting calendar rollovers such as `2026-02-31`) in `Asia/Dhaka` (`UTC+6`).
 */
export function applyDhakaWebDate(current: Date, rawYmd: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawYmd.trim());
  if (!match) return current;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return current;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return current;
  }

  const base = Number.isNaN(current.getTime()) ? new Date() : current;
  const baseDhaka = new Date(base.getTime() + DHAKA_OFFSET_MS);
  return new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      baseDhaka.getUTCHours(),
      baseDhaka.getUTCMinutes(),
      0,
      0,
    ) - DHAKA_OFFSET_MS,
  );
}

/**
 * Parses `HH:mm` in `Asia/Dhaka` (`UTC+6`) while preserving `current`'s Dhaka calendar date.
 */
export function applyDhakaWebTime(current: Date, rawHm: string): Date {
  const match = /^(\d{2}):(\d{2})$/.exec(rawHm.trim());
  if (!match) return current;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return current;

  const base = Number.isNaN(current.getTime()) ? new Date() : current;
  const baseDhaka = new Date(base.getTime() + DHAKA_OFFSET_MS);
  return new Date(
    Date.UTC(
      baseDhaka.getUTCFullYear(),
      baseDhaka.getUTCMonth(),
      baseDhaka.getUTCDate(),
      hours,
      minutes,
      0,
      0,
    ) - DHAKA_OFFSET_MS,
  );
}

/**
 * Prepares event description content (legacy Markdown, `[justify]` tags, or HTML)
 * for the WYSIWYG editor while escaping raw `<` / `>` / `&` in plain-text descriptions.
 */
export function convertEventDescriptionToEditorHtml(
  raw?: string | null,
): string {
  if (!raw) return "";

  let formatted = raw.replace(/\\r\\n|\\n|\\r/g, "\n");
  const hasHtml = /<\/?(?:p|div|b|i|u|strong|em|ul|ol|li|br)[^>]*>/i.test(
    formatted,
  );

  if (!hasHtml) {
    formatted = formatted
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+?)\*([^*]|$)/g, "$1<em>$2</em>$3")
      .replace(
        /\[justify\]([\s\S]*?)\[\/justify\]/gi,
        '<div style="text-align: justify;">$1</div>',
      )
      .split(/\n\s*\n/)
      .map((p) => {
        const trimmed = p.trim();
        return /^<div\b[\s\S]*<\/div>$/i.test(trimmed)
          ? trimmed
          : `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
    return formatted.trim();
  }

  return formatted
    .replace(
      /\[justify\]([\s\S]*?)\[\/justify\]/gi,
      '<div style="text-align: justify;">$1</div>',
    )
    .trim();
}

export interface EventDraftInput {
  title?: string | null;
  category?: EventCategory | string | null;
  description?: string | null;
  location?: string | null;
  organizer?: string | null;
  eventDate?: Date | string | null;
}

export interface EventDraftFieldErrors {
  title?: string;
  category?: string;
  location?: string;
  organizer?: string;
  description?: string;
  eventDate?: string;
}

export interface SanitizedEventDraft {
  title: string;
  category: EventCategory;
  description: string | null;
  location: string;
  organizer: string | null;
  eventDate: string;
}

export type EventDraftValidationResult =
  | { valid: true; sanitized: SanitizedEventDraft }
  | {
      valid: false;
      field: keyof EventDraftFieldErrors;
      fieldError: string;
      errorTitle: string;
      errorMessage: string;
    };

/**
 * Validates and normalizes event create/edit payloads strictly against SHARED_CONTRACT §29.2.
 */
export function validateEventDraft(
  input: EventDraftInput,
): EventDraftValidationResult {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    return {
      valid: false,
      field: "title",
      fieldError: "Event title is required",
      errorTitle: "Event Title Required",
      errorMessage: "Please enter a title for the event.",
    };
  }
  if (title.length < EVENT_TITLE_MIN_LENGTH) {
    return {
      valid: false,
      field: "title",
      fieldError: `Title must be at least ${EVENT_TITLE_MIN_LENGTH} characters`,
      errorTitle: "Title Too Short",
      errorMessage: `Event title must be at least ${EVENT_TITLE_MIN_LENGTH} characters long.`,
    };
  }
  if (title.length > EVENT_TITLE_MAX_LENGTH) {
    return {
      valid: false,
      field: "title",
      fieldError: `Title must be ${EVENT_TITLE_MAX_LENGTH} characters or fewer`,
      errorTitle: "Title Too Long",
      errorMessage: `Event title must be ${EVENT_TITLE_MAX_LENGTH} characters or fewer.`,
    };
  }

  const rawCategory =
    typeof input.category === "string"
      ? input.category.trim().toUpperCase()
      : "";
  if (!CANONICAL_CATEGORY_SET.has(rawCategory)) {
    return {
      valid: false,
      field: "category",
      fieldError: "Please select a valid event category",
      errorTitle: "Category Required",
      errorMessage: "Please select a valid category for this event.",
    };
  }
  const category = rawCategory as EventCategory;

  const parsedDate =
    input.eventDate instanceof Date
      ? new Date(input.eventDate.getTime())
      : new Date(typeof input.eventDate === "string" ? input.eventDate : "");
  const dateMs = parsedDate.getTime();
  const utcYear = parsedDate.getUTCFullYear();
  if (
    Number.isNaN(dateMs) ||
    utcYear < EVENT_YEAR_MIN ||
    utcYear > EVENT_YEAR_MAX
  ) {
    return {
      valid: false,
      field: "eventDate",
      fieldError: `Date year must be between ${EVENT_YEAR_MIN} and ${EVENT_YEAR_MAX}`,
      errorTitle: "Invalid Date / Time",
      errorMessage: `Please select a valid event date between ${EVENT_YEAR_MIN} and ${EVENT_YEAR_MAX}.`,
    };
  }

  const location =
    typeof input.location === "string" ? input.location.trim() : "";
  if (!location) {
    return {
      valid: false,
      field: "location",
      fieldError: "Venue / Location is required",
      errorTitle: "Location Required",
      errorMessage: "Please provide a venue or room (e.g. Main Auditorium).",
    };
  }
  if (location.length < EVENT_LOCATION_MIN_LENGTH) {
    return {
      valid: false,
      field: "location",
      fieldError: `Location must be at least ${EVENT_LOCATION_MIN_LENGTH} characters`,
      errorTitle: "Location Too Short",
      errorMessage: "Please provide a valid venue or room name.",
    };
  }
  if (location.length > EVENT_LOCATION_MAX_LENGTH) {
    return {
      valid: false,
      field: "location",
      fieldError: `Location must be ${EVENT_LOCATION_MAX_LENGTH} characters or fewer`,
      errorTitle: "Location Too Long",
      errorMessage: `Venue / Location must be ${EVENT_LOCATION_MAX_LENGTH} characters or fewer.`,
    };
  }

  const trimmedOrg =
    typeof input.organizer === "string" ? input.organizer.trim() : "";
  if (trimmedOrg.length > EVENT_ORGANIZER_MAX_LENGTH) {
    return {
      valid: false,
      field: "organizer",
      fieldError: `Organizer must be ${EVENT_ORGANIZER_MAX_LENGTH} characters or fewer`,
      errorTitle: "Organizer Too Long",
      errorMessage: `Organizer name must be ${EVENT_ORGANIZER_MAX_LENGTH} characters or fewer.`,
    };
  }
  const organizer = trimmedOrg || null;

  const rawDesc =
    typeof input.description === "string" ? input.description.trim() : "";
  const plainDesc = extractPlainTextForEventCopyShare(rawDesc);
  if (!plainDesc) {
    return {
      valid: true,
      sanitized: {
        title,
        category,
        description: null,
        location,
        organizer,
        eventDate: parsedDate.toISOString(),
      },
    };
  }
  if (plainDesc.length > EVENT_DESCRIPTION_PLAIN_MAX_LENGTH) {
    return {
      valid: false,
      field: "description",
      fieldError: `Description text must be ${EVENT_DESCRIPTION_PLAIN_MAX_LENGTH.toLocaleString()} characters or fewer`,
      errorTitle: "Description Too Long",
      errorMessage: `Description must be ${EVENT_DESCRIPTION_PLAIN_MAX_LENGTH.toLocaleString()} plain-text characters or fewer.`,
    };
  }
  if (rawDesc.length > EVENT_DESCRIPTION_HTML_MAX_LENGTH) {
    return {
      valid: false,
      field: "description",
      fieldError: "Description formatting markup exceeds maximum limit",
      errorTitle: "Description Markup Too Long",
      errorMessage:
        "Formatted event description is too long. Please shorten or simplify formatting.",
    };
  }

  return {
    valid: true,
    sanitized: {
      title,
      category,
      description: rawDesc,
      location,
      organizer,
      eventDate: parsedDate.toISOString(),
    },
  };
}
