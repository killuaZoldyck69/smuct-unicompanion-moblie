export const FIELD_BOOKING_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;

export type FieldBookingStatusValue = (typeof FIELD_BOOKING_STATUSES)[number];

export const FIELD_LIMITS = {
  purposeMin: 2,
  purposeMax: 250,
  closedNoticeMax: 500,
  searchMax: 100,
  defaultLimit: 20,
  pageSize: 15,
  maxLimit: 50,
  maxPage: 200,
  scheduleDefaultLimit: 100,
  scheduleMaxLimit: 150,
  scheduleMaxRangeDays: 90,
  minDurationMinutes: 30,
  maxDurationMinutes: 360,
  maxAdvanceDays: 30,
  maxActivePendingPerUser: 3,
  requestTimeoutMs: 45_000,
  staleTimeMs: 60_000,
  gcTimeMs: 10 * 60 * 1000,
} as const;

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_TZ_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i;
const IPV4_LITERAL_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isValidCalendarYmd(value: string): boolean {
  const match = DATE_ONLY_REGEX.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function isValidScheduleDateParam(value: string): boolean {
  if (isValidCalendarYmd(value)) return true;
  if (!ISO_TZ_REGEX.test(value)) return false;
  if (!isValidCalendarYmd(value.slice(0, 10))) return false;
  return Number.isFinite(Date.parse(value));
}

function resolveScheduleBoundaryMs(
  value: string,
  edge: "start" | "end",
): number | null {
  if (isValidCalendarYmd(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const startMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - DHAKA_OFFSET_MS;
    return edge === "start" ? startMs : startMs + 24 * 60 * 60 * 1000 - 1;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidFieldBookingUuid(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return UUID_REGEX.test(value.trim());
}

export function assertValidFieldBookingUuid(id: string): string {
  if (!isValidFieldBookingUuid(id)) {
    throw new Error("Invalid booking ID.");
  }
  return id.trim();
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    !host.includes(".") ||
    host.startsWith("::ffff:") ||
    /^f[cd][0-9a-f]{2}:/.test(host) ||
    /^fe[89ab][0-9a-f]:/.test(host)
  ) {
    return true;
  }

  const ipv4Match = host.match(IPV4_LITERAL_REGEX);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => n > 255)) return true;
    const [a, b] = octets;
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

export function isSafeFieldImageUrl(url: unknown): url is string {
  if (typeof url !== "string") return false;
  if (url !== url.trim()) return false;
  const trimmed = url;
  if (!trimmed || trimmed.length > 2048) return false;
  if (/[\u0000-\u001f\u007f\s]/.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    return !isPrivateOrLoopbackHost(parsed.hostname);
  } catch {
    return false;
  }
}

export function deduplicateFieldBookingsById<T extends { id: string }>(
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
 * Matches §33.1 deletion authorization: non-admins may delete only PENDING bookings;
 * admins may delete any booking.
 */
export function canMemberDeleteBooking(
  item: { status?: string | null } | null | undefined,
  isAdmin: boolean,
): boolean {
  if (!item) return false;
  if (isAdmin) return true;
  return (item.status || "").trim().toUpperCase() === "PENDING";
}

function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const int = Math.trunc(value);
  if (int < min) return min;
  if (int > max) return max;
  return int;
}

export interface NormalizedBookingsQueryParams {
  page?: number;
  limit?: number;
  status?: FieldBookingStatusValue;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface NormalizedMyBookingsQueryParams {
  page?: number;
  limit?: number;
  status?: FieldBookingStatusValue;
}

export function buildMyBookingsQueryParams(params?: {
  page?: number;
  limit?: number;
  status?: string;
}): NormalizedMyBookingsQueryParams {
  if (!params) return {};
  const query: NormalizedMyBookingsQueryParams = {};

  if (params.page !== undefined) {
    query.page = clampInt(params.page, 1, 1, FIELD_LIMITS.maxPage);
  }
  if (params.limit !== undefined) {
    query.limit = clampInt(
      params.limit,
      FIELD_LIMITS.defaultLimit,
      1,
      FIELD_LIMITS.maxLimit,
    );
  }
  if (typeof params.status === "string") {
    const upper = params.status.trim().toUpperCase();
    if (
      upper &&
      upper !== "ALL" &&
      (FIELD_BOOKING_STATUSES as readonly string[]).includes(upper)
    ) {
      query.status = upper as FieldBookingStatusValue;
    }
  }
  return query;
}

export function buildBookingsQueryParams(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}): NormalizedBookingsQueryParams {
  if (!params) return {};
  const query: NormalizedBookingsQueryParams = {
    ...buildMyBookingsQueryParams(params),
  };

  if (typeof params.search === "string") {
    const trimmed = params.search.trim().slice(0, FIELD_LIMITS.searchMax);
    if (trimmed) {
      query.search = trimmed;
    }
  }
  if (typeof params.startDate === "string") {
    const startTrimmed = params.startDate.trim();
    if (startTrimmed && isValidScheduleDateParam(startTrimmed)) {
      query.startDate = startTrimmed;
    }
  }
  if (typeof params.endDate === "string") {
    const endTrimmed = params.endDate.trim();
    if (endTrimmed && isValidScheduleDateParam(endTrimmed)) {
      query.endDate = endTrimmed;
    }
  }
  if (query.startDate && query.endDate) {
    const startMs = resolveScheduleBoundaryMs(query.startDate, "start");
    const endMs = resolveScheduleBoundaryMs(query.endDate, "end");
    if (startMs !== null && endMs !== null && endMs < startMs) {
      delete query.startDate;
      delete query.endDate;
    }
  }
  return query;
}

export interface NormalizedScheduleQueryParams {
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export function buildScheduleQueryParams(params?: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}): NormalizedScheduleQueryParams {
  if (!params) return {};
  const query: NormalizedScheduleQueryParams = {};

  if (typeof params.startDate === "string") {
    const startTrimmed = params.startDate.trim();
    if (startTrimmed && isValidScheduleDateParam(startTrimmed)) {
      query.startDate = startTrimmed;
    }
  }
  if (typeof params.endDate === "string") {
    const endTrimmed = params.endDate.trim();
    if (endTrimmed && isValidScheduleDateParam(endTrimmed)) {
      query.endDate = endTrimmed;
    }
  }
  if (query.startDate && query.endDate) {
    const startMs = resolveScheduleBoundaryMs(query.startDate, "start");
    const endMs = resolveScheduleBoundaryMs(query.endDate, "end");
    if (startMs !== null && endMs !== null && endMs < startMs) {
      delete query.startDate;
      delete query.endDate;
    }
  }
  if (params.limit !== undefined) {
    query.limit = clampInt(
      params.limit,
      FIELD_LIMITS.scheduleDefaultLimit,
      1,
      FIELD_LIMITS.scheduleMaxLimit,
    );
  }
  return query;
}

function toNonNegativeInt(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) return 0;
  return Math.trunc(val);
}

export function sanitizeBookingCounts(raw: unknown): {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
} {
  if (!raw || typeof raw !== "object") {
    return { all: 0, pending: 0, approved: 0, rejected: 0 };
  }
  const obj = raw as Record<string, unknown>;
  return {
    all: toNonNegativeInt(obj.all),
    pending: toNonNegativeInt(obj.pending),
    approved: toNonNegativeInt(obj.approved),
    rejected: toNonNegativeInt(obj.rejected),
  };
}

export function extractFieldBookingErrorMessage(
  err: unknown,
  fallback: string,
): string {
  if (!err || typeof err !== "object") {
    return fallback;
  }

  const record = err as {
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: { message?: string; error?: string };
    };
  };

  const apiMessage =
    record.response?.data?.message || record.response?.data?.error;
  if (typeof apiMessage === "string" && apiMessage.trim()) {
    return apiMessage.trim();
  }

  if (record.code === "ERR_CANCELED") {
    return fallback;
  }

  if (
    record.code === "ERR_NETWORK" ||
    record.code === "ECONNABORTED" ||
    record.message === "Network Error"
  ) {
    return "Network unavailable. Please check your connection and try again.";
  }

  if (record.response) {
    return fallback;
  }

  if (typeof record.message === "string" && record.message.trim()) {
    return record.message.trim();
  }

  return fallback;
}

/**
 * Formats a timestamp or YYYY-MM-DD value into its canonical YYYY-MM-DD date key
 * in Asia/Dhaka (UTC+6).
 */
export function formatDhakaDateKey(
  value: string | Date | null | undefined,
): string {
  if (value === null || value === undefined || value === "") return "";

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (DATE_ONLY_REGEX.test(trimmed)) {
      return isValidCalendarYmd(trimmed) ? trimmed : "";
    }
  }

  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return "";

  const dhaka = new Date(parsed.getTime() + DHAKA_OFFSET_MS);
  const year = dhaka.getUTCFullYear();
  const month = String(dhaka.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dhaka.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getScheduleDateBounds(now: Date = new Date()): {
  todayDateKey: string;
  minWeekStart: Date;
  maxDateKey: string;
  maxDate: Date;
  maxBookableDateKey: string;
} {
  const safeNow =
    now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const todayDateKey = formatDhakaDateKey(safeNow);
  const [y, m, d] = todayDateKey.split("-").map(Number);
  const todayLocal = new Date(y, m - 1, d);
  const minWeekStart = new Date(todayLocal);
  minWeekStart.setDate(todayLocal.getDate() - todayLocal.getDay());

  const maxDate = new Date(todayLocal);
  maxDate.setDate(todayLocal.getDate() + (FIELD_LIMITS.scheduleMaxRangeDays - 1));
  const maxDateKey = `${maxDate.getFullYear()}-${String(maxDate.getMonth() + 1).padStart(2, "0")}-${String(maxDate.getDate()).padStart(2, "0")}`;

  const maxBookable = new Date(todayLocal);
  maxBookable.setDate(todayLocal.getDate() + FIELD_LIMITS.maxAdvanceDays);
  const maxBookableDateKey = `${maxBookable.getFullYear()}-${String(maxBookable.getMonth() + 1).padStart(2, "0")}-${String(maxBookable.getDate()).padStart(2, "0")}`;

  return {
    todayDateKey,
    minWeekStart,
    maxDateKey,
    maxDate,
    maxBookableDateKey,
  };
}

function stripAsciiControlChars(raw: string, preserveNewline: boolean): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (preserveNewline && code === 10) {
      out += "\n";
      continue;
    }
    if ((code >= 0 && code <= 31) || code === 127) {
      out += " ";
      continue;
    }
    out += raw[i];
  }
  return out;
}

export function sanitizeBookingPurpose(raw: string): string {
  if (typeof raw !== "string") return "";
  return stripAsciiControlChars(raw, false)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, FIELD_LIMITS.purposeMax)
    .trim();
}

export function sanitizeClosedNotice(
  raw: string | null | undefined,
): string | null {
  if (typeof raw !== "string") return null;
  const normalized = stripAsciiControlChars(raw.replace(/\r\n?/g, "\n"), true)
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .trim()
    .slice(0, FIELD_LIMITS.closedNoticeMax)
    .trim();
  return normalized || null;
}

const HH_MM_OPT_SEC_REGEX = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

export function normalizeHHmmTime(raw: string): string | null {
  if (typeof raw !== "string") return null;
  const match = HH_MM_OPT_SEC_REGEX.exec(raw.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] ? Number(match[3]) : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function buildDhakaIsoRange(
  dateYmd: string,
  startHHmm: string,
  endHHmm: string,
): {
  startIso: string;
  endIso: string;
  startMs: number;
  endMs: number;
  durationMinutes: number;
} | null {
  const cleanYmd = dateYmd.trim();
  if (!isValidCalendarYmd(cleanYmd)) return null;

  const normStart = normalizeHHmmTime(startHHmm);
  const normEnd = normalizeHHmmTime(endHHmm);
  if (!normStart || !normEnd) return null;

  const [sh, sm] = normStart.split(":").map(Number);
  const [eh, em] = normEnd.split(":").map(Number);

  const [year, month, day] = cleanYmd.split("-").map(Number);
  const startMs = Date.UTC(year, month - 1, day, sh, sm, 0, 0) - DHAKA_OFFSET_MS;
  const endMs = Date.UTC(year, month - 1, day, eh, em, 0, 0) - DHAKA_OFFSET_MS;
  const durationMinutes = Math.round((endMs - startMs) / 60_000);

  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    startMs,
    endMs,
    durationMinutes,
  };
}

export type FieldBookingDraftValidationResult =
  | {
      ok: true;
      payload: { purpose: string; startTime: string; endTime: string };
      durationMinutes: number;
    }
  | {
      ok: false;
      title: string;
      message: string;
    };

export function validateFieldBookingDraft(input: {
  purpose: string;
  dateYmd: string;
  startTime: string;
  endTime: string;
  nowMs?: number;
}): FieldBookingDraftValidationResult {
  const nowMs =
    typeof input.nowMs === "number" && Number.isFinite(input.nowMs)
      ? input.nowMs
      : Date.now();

  const cleanPurpose = sanitizeBookingPurpose(input.purpose);
  if (cleanPurpose.length < FIELD_LIMITS.purposeMin) {
    return {
      ok: false,
      title: "Invalid Purpose",
      message: `Please specify a purpose of at least ${FIELD_LIMITS.purposeMin} characters.`,
    };
  }

  const range = buildDhakaIsoRange(input.dateYmd, input.startTime, input.endTime);
  if (!range) {
    return {
      ok: false,
      title: "Invalid Date or Time",
      message: "Please select a valid date and time slot.",
    };
  }

  if (range.endMs <= range.startMs) {
    return {
      ok: false,
      title: "Invalid Time Slot",
      message: "End time must be after start time.",
    };
  }

  if (range.durationMinutes < FIELD_LIMITS.minDurationMinutes) {
    return {
      ok: false,
      title: "Slot Too Short",
      message: `Booking duration must be at least ${FIELD_LIMITS.minDurationMinutes} minutes.`,
    };
  }

  if (range.durationMinutes > FIELD_LIMITS.maxDurationMinutes) {
    return {
      ok: false,
      title: "Slot Too Long",
      message: `Booking duration cannot exceed ${FIELD_LIMITS.maxDurationMinutes / 60} hours.`,
    };
  }

  if (range.startMs < nowMs - 5 * 60 * 1000) {
    return {
      ok: false,
      title: "Past Time Slot",
      message: "Cannot book a date or time that has already passed.",
    };
  }

  const bounds = getScheduleDateBounds(new Date(nowMs));
  if (input.dateYmd.trim() > bounds.maxBookableDateKey) {
    return {
      ok: false,
      title: "Date Out of Range",
      message: `Cannot book more than ${FIELD_LIMITS.maxAdvanceDays} days in advance.`,
    };
  }

  return {
    ok: true,
    payload: {
      purpose: cleanPurpose,
      startTime: range.startIso,
      endTime: range.endIso,
    },
    durationMinutes: range.durationMinutes,
  };
}

export function hasBookingStarted(
  item: { startTime?: string | null } | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!item?.startTime) return false;
  const startMs = Date.parse(item.startTime);
  return Number.isFinite(startMs) && startMs < nowMs;
}
