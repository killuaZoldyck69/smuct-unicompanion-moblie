import {
  BUS_DAY_SHORT_LABELS,
  BUS_OPERATING_DAYS,
  DEFAULT_BUS_OPERATING_DAYS,
  compareBusRoutes,
  format12HourTime,
  isBusOperatingDay,
  normalizeBusSearchQuery,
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
  maxDepartureTimeInputLength: 20,
  maxDriverPhoneInputLength: 30,
  maxRoutesList: 100,
} as const;

const ASCII_CONTROL_REGEX = /[\u0000-\u001f\u007f]/g;
const MULTILINE_CONTROL_REGEX = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export function collapseAdminSingleLineText(value: string): string {
  return value.replace(ASCII_CONTROL_REGEX, " ").trim().replace(/\s+/g, " ");
}

export function sanitizeAdminMultilineText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(MULTILINE_CONTROL_REGEX, "")
    .trim();
}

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
    item.operatingDays.length > 0
      ? normalizeOperatingDaysSelection(item.operatingDays)
      : [...DEFAULT_BUS_OPERATING_DAYS];

  return {
    route: item.route,
    direction: item.direction,
    busNumber: item.busNumber,
    departureTime: item.departureTime,
    stops: [...item.stops],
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
  if (
    typeof raw !== "string" ||
    raw.length > BUS_ADMIN_LIMITS.maxDepartureTimeInputLength
  ) {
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
      formatted: format12HourTime(hour24, minute),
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

    return {
      formatted: format12HourTime(hour24, minute),
      minutes: hour24 * 60 + minute,
    };
  }

  return null;
}

export function minutesToFormattedDepartureTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  return format12HourTime(Math.floor(clamped / 60), clamped % 60);
}

export function normalizeAdminDriverPhone(
  raw: string | null | undefined,
): { valid: boolean; value: string | null } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: null };
  }
  if (raw.length > BUS_ADMIN_LIMITS.maxDriverPhoneInputLength) {
    return { valid: false, value: null };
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
    const cleaned = collapseAdminSingleLineText(raw);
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
    if (isBusOperatingDay(code)) {
      seen.add(code);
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
  const next = days.includes(day)
    ? days.filter((item) => item !== day)
    : [...days, day];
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

  const route = collapseAdminSingleLineText(draft.route);
  if (!route) {
    fieldErrors.route = "Route name is required.";
  } else if (route.length > BUS_ADMIN_LIMITS.maxRouteLength) {
    fieldErrors.route = `Route name must be at most ${BUS_ADMIN_LIMITS.maxRouteLength} characters.`;
  }

  const busNumber = collapseAdminSingleLineText(draft.busNumber);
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

  const trimmedDriverName = collapseAdminSingleLineText(draft.driverName);
  if (trimmedDriverName.length > BUS_ADMIN_LIMITS.maxDriverNameLength) {
    fieldErrors.driverName = `Driver name must be at most ${BUS_ADMIN_LIMITS.maxDriverNameLength} characters.`;
  }

  const normalizedPhone = normalizeAdminDriverPhone(draft.driverPhone);
  if (!normalizedPhone.valid) {
    fieldErrors.driverPhone =
      "Driver phone must be a valid Bangladesh mobile number (e.g. 01712345678).";
  }

  const trimmedNotes = sanitizeAdminMultilineText(draft.notes);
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
      driverName: trimmedDriverName || null,
      driverPhone: normalizedPhone.value,
      notes: trimmedNotes || null,
      isActive: draft.isActive,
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
  return {
    ok: true,
    payload: {
      route: normalized.route,
      direction: normalized.direction,
      busNumber: normalized.busNumber,
      departureTime: normalized.departureTime,
      stops: normalized.stops,
      operatingDays: normalized.operatingDays,
      isActive: normalized.isActive,
      ...(normalized.driverName !== null && {
        driverName: normalized.driverName,
      }),
      ...(normalized.driverPhone !== null && {
        driverPhone: normalized.driverPhone,
      }),
      ...(normalized.notes !== null && { notes: normalized.notes }),
    },
  };
}

function stringArraysEqual(
  a: readonly string[],
  b: readonly string[],
): boolean {
  return a.length === b.length && a.every((item, idx) => item === b[idx]);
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
  const origDays = normalizeOperatingDaysSelection(
    original.operatingDays.length > 0
      ? original.operatingDays
      : DEFAULT_BUS_OPERATING_DAYS,
  );

  const payload: UpdateBusScheduleInput = {
    ...(normalized.route !== original.route && { route: normalized.route }),
    ...(normalized.direction !== original.direction && {
      direction: normalized.direction,
    }),
    ...(normalized.busNumber !== original.busNumber && {
      busNumber: normalized.busNumber,
    }),
    ...(normalized.departureTime !== original.departureTime && {
      departureTime: normalized.departureTime,
    }),
    ...(!stringArraysEqual(normalized.stops, original.stops) && {
      stops: normalized.stops,
    }),
    ...(!stringArraysEqual(normalized.operatingDays, origDays) && {
      operatingDays: normalized.operatingDays,
    }),
    ...(normalized.driverName !== (original.driverName ?? null) && {
      driverName: normalized.driverName,
    }),
    ...(normalized.driverPhone !== (original.driverPhone ?? null) && {
      driverPhone: normalized.driverPhone,
    }),
    ...(normalized.notes !== (original.notes ?? null) && {
      notes: normalized.notes,
    }),
    ...(normalized.isActive !== original.isActive && {
      isActive: normalized.isActive,
    }),
  };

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
  const list: readonly BusScheduleItem[] = Array.isArray(schedules)
    ? schedules
    : [];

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

  const q = normalizeBusSearchQuery(searchQuery);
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

    const matchesPrimary = [
      item.route,
      item.busNumber,
      item.departureTime,
      item.driverName ?? "",
      item.driverPhone ?? "",
      item.notes ?? "",
    ].some((field) => field.toLowerCase().includes(q));

    return (
      matchesPrimary ||
      item.stops.some((stop) => stop.toLowerCase().includes(q))
    );
  });

  filtered.sort((a, b) => {
    if (a.isActive !== b.isActive) {
      return a.isActive ? -1 : 1;
    }
    return compareBusRoutes(a, b);
  });

  return {
    items: filtered,
    stats: {
      total: list.length,
      active,
      paused,
      toCampus,
      fromCampus,
    },
  };
}
