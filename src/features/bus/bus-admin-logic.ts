import {
  BUS_DAY_SHORT_LABELS,
  BUS_OPERATING_DAYS,
  DEFAULT_BUS_OPERATING_DAYS,
} from "./bus-logic";
import type {
  BusDirection,
  BusDirectionFilter,
  BusOperatingDay,
  BusScheduleItem,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "./types";

export { BUS_DAY_SHORT_LABELS, BUS_OPERATING_DAYS, DEFAULT_BUS_OPERATING_DAYS };

export const BUS_ADMIN_LIMITS = {
  maxRouteLength: 120,
  maxBusNumberLength: 40,
  maxStopLength: 80,
  maxStopsCount: 25,
  maxDriverNameLength: 80,
  maxNotesLength: 300,
} as const;

export const BUS_QUICK_TIME_PRESETS = [
  "07:00 AM",
  "07:30 AM",
  "08:00 AM",
  "01:30 PM",
  "04:30 PM",
] as const;

export type AdminBusStatusFilter = "ALL" | "ACTIVE" | "PAUSED";

export interface BusFormDraft {
  route: string;
  direction: BusDirection;
  busNumber: string;
  departureTime: string;
  stops: string[];
  operatingDays: BusOperatingDay[];
  driverName: string;
  driverPhone: string;
  notes: string;
  isActive: boolean;
}

export interface BusFormFieldErrors {
  route?: string;
  busNumber?: string;
  departureTime?: string;
  stops?: string;
  operatingDays?: string;
  driverName?: string;
  driverPhone?: string;
  notes?: string;
}

export interface AdminBusFleetStats {
  total: number;
  active: number;
  paused: number;
  toCampus: number;
  fromCampus: number;
}

const DAY_ORDER_INDEX = new Map<BusOperatingDay, number>(
  BUS_OPERATING_DAYS.map((day, idx) => [day, idx]),
);

const VALID_DAY_SET = new Set<string>(BUS_OPERATING_DAYS);

export function createEmptyBusFormDraft(): BusFormDraft {
  return {
    route: "",
    direction: "TO_CAMPUS",
    busNumber: "",
    departureTime: "07:30 AM",
    stops: [],
    operatingDays: [...DEFAULT_BUS_OPERATING_DAYS],
    driverName: "",
    driverPhone: "",
    notes: "",
    isActive: true,
  };
}

export function busScheduleToFormDraft(item: BusScheduleItem): BusFormDraft {
  const days =
    Array.isArray(item.operatingDays) && item.operatingDays.length > 0
      ? normalizeOperatingDaysSelection(item.operatingDays)
      : [...DEFAULT_BUS_OPERATING_DAYS];

  return {
    route: item.route,
    direction: item.direction,
    busNumber: item.busNumber,
    departureTime: item.departureTime,
    stops: Array.isArray(item.stops) ? [...item.stops] : [],
    operatingDays: days,
    driverName: item.driverName ?? "",
    driverPhone: item.driverPhone ?? "",
    notes: item.notes ?? "",
    isActive: item.isActive,
  };
}

export function parseAndNormalizeDepartureTime(
  raw: string,
): { formatted: string; minutes: number } | null {
  if (typeof raw !== "string") {
    return null;
  }
  const normalized = raw.replace(/[\u202F\u00A0]/g, " ").trim();
  if (!normalized) {
    return null;
  }

  const match12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(normalized);
  if (match12) {
    const hour12 = Number(match12[1]);
    const minute = Number(match12[2]);
    const meridiem = match12[3].toUpperCase();
    if (hour12 < 1 || hour12 > 12 || minute < 0 || minute > 59) {
      return null;
    }

    const hour24 =
      meridiem === "AM"
        ? hour12 === 12
          ? 0
          : hour12
        : hour12 === 12
          ? 12
          : hour12 + 12;

    return {
      formatted: `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`,
      minutes: hour24 * 60 + minute,
    };
  }

  const match24 = /^(\d{1,2}):(\d{2})$/.exec(normalized);
  if (match24) {
    const hour24 = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
      return null;
    }

    const meridiem = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

    return {
      formatted: `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`,
      minutes: hour24 * 60 + minute,
    };
  }

  return null;
}

export function minutesToFormattedDepartureTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hour24 = Math.floor(clamped / 60);
  const minute = clamped % 60;
  const meridiem = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`;
}

export function normalizeAdminDriverPhone(
  raw: string | null | undefined,
): { valid: boolean; value: string | null } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: null };
  }
  const stripped = raw.trim().replace(/[\s\-()]/g, "");
  if (!stripped) {
    return { valid: true, value: null };
  }

  if (/^\+8801[3-9]\d{8}$/.test(stripped)) {
    return { valid: true, value: stripped };
  }
  if (/^8801[3-9]\d{8}$/.test(stripped)) {
    return { valid: true, value: `+${stripped}` };
  }
  if (/^01[3-9]\d{8}$/.test(stripped)) {
    return { valid: true, value: `+88${stripped}` };
  }

  return { valid: false, value: null };
}

export function normalizeAdminStops(stops: readonly string[]): string[] {
  const result: string[] = [];
  for (const raw of stops) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) {
      continue;
    }
    const prev = result[result.length - 1];
    if (prev && prev.toLowerCase() === cleaned.toLowerCase()) {
      continue;
    }
    result.push(cleaned);
  }
  return result;
}

export function parseStopsFromText(raw: string): string[] {
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }
  return normalizeAdminStops(raw.split(/[\n,]+/));
}

export function moveStopInList(
  stops: readonly string[],
  fromIndex: number,
  toIndex: number,
): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= stops.length ||
    toIndex >= stops.length ||
    fromIndex === toIndex
  ) {
    return [...stops];
  }
  const next = [...stops];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function normalizeOperatingDaysSelection(
  days: readonly string[],
): BusOperatingDay[] {
  const seen = new Set<BusOperatingDay>();
  for (const raw of days) {
    const code = raw.trim().toUpperCase();
    if (VALID_DAY_SET.has(code)) {
      seen.add(code as BusOperatingDay);
    }
  }
  return Array.from(seen).sort(
    (a, b) => (DAY_ORDER_INDEX.get(a) ?? 99) - (DAY_ORDER_INDEX.get(b) ?? 99),
  );
}

export function toggleOperatingDayInList(
  days: readonly BusOperatingDay[],
  day: BusOperatingDay,
): BusOperatingDay[] {
  const normalized = normalizeOperatingDaysSelection(days);
  const exists = normalized.includes(day);
  const next = exists
    ? normalized.filter((item) => item !== day)
    : [...normalized, day];
  return normalizeOperatingDaysSelection(next);
}

interface NormalizedBusDraftResult {
  route: string;
  direction: BusDirection;
  busNumber: string;
  departureTime: string;
  stops: string[];
  operatingDays: BusOperatingDay[];
  driverName: string | null;
  driverPhone: string | null;
  notes: string | null;
  isActive: boolean;
}

function validateAndNormalizeDraft(
  draft: BusFormDraft,
):
  | { ok: true; normalized: NormalizedBusDraftResult }
  | { ok: false; fieldErrors: BusFormFieldErrors; firstError: string } {
  const fieldErrors: BusFormFieldErrors = {};

  const route = draft.route.trim();
  if (!route) {
    fieldErrors.route = "Route name is required.";
  } else if (route.length > BUS_ADMIN_LIMITS.maxRouteLength) {
    fieldErrors.route = `Route name must be at most ${BUS_ADMIN_LIMITS.maxRouteLength} characters.`;
  }

  const busNumber = draft.busNumber.trim();
  if (!busNumber) {
    fieldErrors.busNumber = "Bus number is required.";
  } else if (busNumber.length > BUS_ADMIN_LIMITS.maxBusNumberLength) {
    fieldErrors.busNumber = `Bus number must be at most ${BUS_ADMIN_LIMITS.maxBusNumberLength} characters.`;
  }

  const parsedTime = parseAndNormalizeDepartureTime(draft.departureTime);
  if (!parsedTime) {
    fieldErrors.departureTime =
      "Departure time must be a valid time like 07:30 AM or 14:30.";
  }

  const stops = normalizeAdminStops(draft.stops);
  if (stops.length === 0) {
    fieldErrors.stops = "Add at least one stop for this bus route.";
  } else if (stops.length > BUS_ADMIN_LIMITS.maxStopsCount) {
    fieldErrors.stops = `At most ${BUS_ADMIN_LIMITS.maxStopsCount} stops are allowed per route.`;
  } else if (stops.some((stop) => stop.length > BUS_ADMIN_LIMITS.maxStopLength)) {
    fieldErrors.stops = `Each stop must be at most ${BUS_ADMIN_LIMITS.maxStopLength} characters.`;
  }

  const operatingDays = normalizeOperatingDaysSelection(draft.operatingDays);
  if (operatingDays.length === 0) {
    fieldErrors.operatingDays = "Select at least one operating day.";
  }

  const trimmedDriverName = draft.driverName.trim();
  if (trimmedDriverName.length > BUS_ADMIN_LIMITS.maxDriverNameLength) {
    fieldErrors.driverName = `Driver name must be at most ${BUS_ADMIN_LIMITS.maxDriverNameLength} characters.`;
  }

  const normalizedPhone = normalizeAdminDriverPhone(draft.driverPhone);
  if (!normalizedPhone.valid) {
    fieldErrors.driverPhone =
      "Driver phone must be a valid Bangladesh mobile number (e.g. 01712345678).";
  }

  const trimmedNotes = draft.notes.trim();
  if (trimmedNotes.length > BUS_ADMIN_LIMITS.maxNotesLength) {
    fieldErrors.notes = `Notes must be at most ${BUS_ADMIN_LIMITS.maxNotesLength} characters.`;
  }

  const firstError =
    fieldErrors.route ||
    fieldErrors.busNumber ||
    fieldErrors.departureTime ||
    fieldErrors.operatingDays ||
    fieldErrors.stops ||
    fieldErrors.driverName ||
    fieldErrors.driverPhone ||
    fieldErrors.notes;

  if (firstError || !parsedTime) {
    return {
      ok: false,
      fieldErrors,
      firstError: firstError || "Please review highlighted fields.",
    };
  }

  return {
    ok: true,
    normalized: {
      route,
      direction: draft.direction,
      busNumber,
      departureTime: parsedTime.formatted,
      stops,
      operatingDays,
      driverName: trimmedDriverName.length > 0 ? trimmedDriverName : null,
      driverPhone: normalizedPhone.value,
      notes: trimmedNotes.length > 0 ? trimmedNotes : null,
      isActive: Boolean(draft.isActive),
    },
  };
}

export function validateAndBuildBusCreatePayload(
  draft: BusFormDraft,
):
  | { ok: true; payload: CreateBusScheduleInput }
  | { ok: false; fieldErrors: BusFormFieldErrors; firstError: string } {
  const result = validateAndNormalizeDraft(draft);
  if (!result.ok) {
    return result;
  }

  const { normalized } = result;
  const payload: CreateBusScheduleInput = {
    route: normalized.route,
    direction: normalized.direction,
    busNumber: normalized.busNumber,
    departureTime: normalized.departureTime,
    stops: normalized.stops,
    operatingDays: normalized.operatingDays,
    isActive: normalized.isActive,
  };

  if (normalized.driverName !== null) {
    payload.driverName = normalized.driverName;
  }
  if (normalized.driverPhone !== null) {
    payload.driverPhone = normalized.driverPhone;
  }
  if (normalized.notes !== null) {
    payload.notes = normalized.notes;
  }

  return { ok: true, payload };
}

function stringArraysEqual(
  a: readonly string[],
  b: readonly string[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

export function validateAndBuildBusUpdatePayload(
  draft: BusFormDraft,
  original: BusScheduleItem,
):
  | { ok: true; payload: UpdateBusScheduleInput; hasChanges: boolean }
  | { ok: false; fieldErrors: BusFormFieldErrors; firstError: string } {
  const result = validateAndNormalizeDraft(draft);
  if (!result.ok) {
    return result;
  }

  const { normalized } = result;
  const payload: UpdateBusScheduleInput = {};

  if (normalized.route !== original.route) {
    payload.route = normalized.route;
  }
  if (normalized.direction !== original.direction) {
    payload.direction = normalized.direction;
  }
  if (normalized.busNumber !== original.busNumber) {
    payload.busNumber = normalized.busNumber;
  }
  if (normalized.departureTime !== original.departureTime) {
    payload.departureTime = normalized.departureTime;
  }

  const origStops = Array.isArray(original.stops) ? original.stops : [];
  if (!stringArraysEqual(normalized.stops, origStops)) {
    payload.stops = normalized.stops;
  }

  const origDays = normalizeOperatingDaysSelection(
    Array.isArray(original.operatingDays) && original.operatingDays.length > 0
      ? original.operatingDays
      : DEFAULT_BUS_OPERATING_DAYS,
  );
  if (!stringArraysEqual(normalized.operatingDays, origDays)) {
    payload.operatingDays = normalized.operatingDays;
  }

  const origDriverName = original.driverName ?? null;
  if (normalized.driverName !== origDriverName) {
    payload.driverName = normalized.driverName;
  }

  const origDriverPhone = original.driverPhone ?? null;
  if (normalized.driverPhone !== origDriverPhone) {
    payload.driverPhone = normalized.driverPhone;
  }

  const origNotes = original.notes ?? null;
  if (normalized.notes !== origNotes) {
    payload.notes = normalized.notes;
  }

  if (normalized.isActive !== original.isActive) {
    payload.isActive = normalized.isActive;
  }

  return {
    ok: true,
    payload,
    hasChanges: Object.keys(payload).length > 0,
  };
}

export function filterAdminBusSchedules(
  schedules: readonly BusScheduleItem[] | undefined,
  statusFilter: AdminBusStatusFilter,
  directionFilter: BusDirectionFilter,
  searchQuery: string,
): { items: BusScheduleItem[]; stats: AdminBusFleetStats } {
  const list = Array.isArray(schedules) ? schedules : [];

  let active = 0;
  let paused = 0;
  let toCampus = 0;
  let fromCampus = 0;

  for (const item of list) {
    if (item.isActive) {
      active++;
    } else {
      paused++;
    }
    if (item.direction === "TO_CAMPUS") {
      toCampus++;
    } else if (item.direction === "FROM_CAMPUS") {
      fromCampus++;
    }
  }

  const stats: AdminBusFleetStats = {
    total: list.length,
    active,
    paused,
    toCampus,
    fromCampus,
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = list.filter((item) => {
    if (statusFilter === "ACTIVE" && !item.isActive) {
      return false;
    }
    if (statusFilter === "PAUSED" && item.isActive) {
      return false;
    }
    if (directionFilter !== "ALL" && item.direction !== directionFilter) {
      return false;
    }
    if (!q) {
      return true;
    }

    const matchesText = [
      item.route,
      item.busNumber,
      item.departureTime,
      item.driverName ?? "",
      item.driverPhone ?? "",
      item.notes ?? "",
    ].some((field) => field.toLowerCase().includes(q));

    if (matchesText) {
      return true;
    }

    const itemStops: readonly string[] = Array.isArray(item.stops)
      ? item.stops
      : [];
    return itemStops.some((stop) => stop.toLowerCase().includes(q));
  });

  filtered.sort((a, b) => {
    if (a.isActive !== b.isActive) {
      return a.isActive ? -1 : 1;
    }
    if (a.departureMinutes !== b.departureMinutes) {
      return a.departureMinutes - b.departureMinutes;
    }
    const routeCmp = a.route.localeCompare(b.route);
    if (routeCmp !== 0) {
      return routeCmp;
    }
    return a.id.localeCompare(b.id);
  });

  return { items: filtered, stats };
}

export function extractBusApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (typeof error === "object" && error !== null) {
    if ("response" in error && typeof error.response === "object" && error.response !== null) {
      const responseObj = error.response;
      if ("data" in responseObj && typeof responseObj.data === "object" && responseObj.data !== null) {
        const dataObj = responseObj.data;
        if ("message" in dataObj && typeof dataObj.message === "string" && dataObj.message.trim()) {
          return dataObj.message.trim();
        }
      }
    }
    if ("message" in error && typeof error.message === "string" && error.message.trim()) {
      return error.message.trim();
    }
  }
  return fallback;
}
