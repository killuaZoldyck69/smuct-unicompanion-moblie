import type {
  BusDepartureStatus,
  BusDirectionFilter,
  BusOperatingDay,
  BusScheduleCounts,
  BusScheduleItem,
  BusScheduleQueryParams,
  EnrichedBusScheduleItem,
  NextBusDepartureInfo,
} from "./types";

export const BUS_REQUEST_TIMEOUT_MS = 45_000;
export const BUS_MAX_PINNED_ROUTES = 20;
export const BUS_SEARCH_MAX_LENGTH = 100;
export const DHAKA_UTC_OFFSET_MINUTES = 360;

export const BUS_OPERATING_DAYS = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
] as const;

export const DEFAULT_BUS_OPERATING_DAYS: readonly BusOperatingDay[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
];

export const BUS_DAY_SHORT_LABELS: Record<BusOperatingDay, string> = {
  SUN: "Sun",
  MON: "Mon",
  TUE: "Tue",
  WED: "Wed",
  THU: "Thu",
  FRI: "Fri",
  SAT: "Sat",
};

export const BUS_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidBusUuid(value: unknown): value is string {
  return typeof value === "string" && BUS_UUID_PATTERN.test(value.trim());
}

export function buildBusQueryParams(
  params?: BusScheduleQueryParams,
): Record<string, string> {
  const query: Record<string, string> = {};
  if (
    params?.direction === "TO_CAMPUS" ||
    params?.direction === "FROM_CAMPUS"
  ) {
    query.direction = params.direction;
  }
  if (params?.includeInactive === true) {
    query.includeInactive = "true";
  }
  return query;
}

export interface DhakaNowContext {
  day: BusOperatingDay;
  dayIndex: number;
  minutesSinceMidnight: number;
  formattedTime: string;
}

function formatDhakaTimeFromHoursMinutes(hours24: number, minutes: number): string {
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const hh = String(hours12).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  return `${hh}:${mm} ${period}`;
}

export function getDhakaNowContext(now: Date = new Date()): DhakaNowContext {
  const dhakaMs = now.getTime() + DHAKA_UTC_OFFSET_MINUTES * 60_000;
  const shifted = new Date(dhakaMs);
  const dayIndex = shifted.getUTCDay();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  return {
    day: BUS_OPERATING_DAYS[dayIndex],
    dayIndex,
    minutesSinceMidnight: hours * 60 + minutes,
    formattedTime: formatDhakaTimeFromHoursMinutes(hours, minutes),
  };
}

export function formatMinutesDuration(minutes: number): string {
  if (minutes <= 0) {
    return "Departing now";
  }
  if (minutes < 60) {
    return `In ${minutes}m`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `In ${h}h ${m}m` : `In ${h}h`;
}

function getEffectiveOperatingDays(
  days: readonly BusOperatingDay[] | undefined,
): readonly BusOperatingDay[] {
  return Array.isArray(days) && days.length > 0
    ? days
    : DEFAULT_BUS_OPERATING_DAYS;
}

export function computeBusDepartureStatus(
  route: BusScheduleItem,
  now: Date = new Date(),
): BusDepartureStatus {
  if (!route.isActive) {
    return {
      state: "PAUSED",
      minutesUntil: null,
      label: "Suspended",
      isNextSoon: false,
    };
  }

  const effectiveDays = getEffectiveOperatingDays(route.operatingDays);
  const ctx = getDhakaNowContext(now);
  if (!effectiveDays.includes(ctx.day)) {
    return {
      state: "NOT_TODAY",
      minutesUntil: null,
      label: "Not today",
      isNextSoon: false,
    };
  }

  const delta = route.departureMinutes - ctx.minutesSinceMidnight;
  if (delta < 0) {
    return {
      state: "DEPARTED",
      minutesUntil: null,
      label: "Departed",
      isNextSoon: false,
    };
  }

  return {
    state: "UPCOMING",
    minutesUntil: delta,
    label: formatMinutesDuration(delta),
    isNextSoon: delta <= 60,
  };
}

export function findNextBusDeparture(
  schedules: readonly BusScheduleItem[] | undefined,
  now: Date = new Date(),
): NextBusDepartureInfo | null {
  if (!Array.isArray(schedules) || schedules.length === 0) {
    return null;
  }

  const active = schedules.filter((item) => item.isActive !== false);
  if (active.length === 0) {
    return null;
  }

  const ctx = getDhakaNowContext(now);

  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const targetDayIndex = (ctx.dayIndex + dayOffset) % 7;
    const targetDay = BUS_OPERATING_DAYS[targetDayIndex];

    const candidates = active.filter((item) => {
      const days = getEffectiveOperatingDays(item.operatingDays);
      if (!days.includes(targetDay)) {
        return false;
      }
      if (dayOffset === 0) {
        return item.departureMinutes >= ctx.minutesSinceMidnight;
      }
      return true;
    });

    if (candidates.length === 0) {
      continue;
    }

    candidates.sort((a, b) => {
      if (a.departureMinutes !== b.departureMinutes) {
        return a.departureMinutes - b.departureMinutes;
      }
      const routeCmp = a.route.localeCompare(b.route);
      if (routeCmp !== 0) {
        return routeCmp;
      }
      return a.id.localeCompare(b.id);
    });

    const best = candidates[0];
    const minutesUntil =
      dayOffset === 0
        ? best.departureMinutes - ctx.minutesSinceMidnight
        : dayOffset * 1440 - ctx.minutesSinceMidnight + best.departureMinutes;

    const dayLabel =
      dayOffset === 0
        ? "Today"
        : dayOffset === 1
          ? "Tomorrow"
          : BUS_DAY_SHORT_LABELS[targetDay];

    const label =
      dayOffset === 0
        ? formatMinutesDuration(minutesUntil)
        : `${dayLabel} · ${best.departureTime}`;

    return {
      route: best,
      minutesUntil,
      label,
      isToday: dayOffset === 0,
      dayLabel,
    };
  }

  return null;
}

export function formatOperatingDaysSummary(
  days: readonly BusOperatingDay[] | undefined,
): string {
  const source = getEffectiveOperatingDays(days);
  const daySet = new Set<BusOperatingDay>(source);
  const ordered = BUS_OPERATING_DAYS.filter((d) => daySet.has(d));

  if (ordered.length === 0) {
    return "Sun – Thu";
  }
  if (ordered.length === 7) {
    return "Daily";
  }

  const key = ordered.join(",");
  if (key === "SUN,MON,TUE,WED,THU") {
    return "Sun – Thu";
  }
  if (key === "SUN,MON,TUE,WED,THU,SAT") {
    return "Sat – Thu";
  }

  if (ordered.length >= 3) {
    const indices = ordered.map((d) => BUS_OPERATING_DAYS.indexOf(d));
    const isContiguous = indices.every(
      (idx, pos) => pos === 0 || idx === indices[pos - 1] + 1,
    );
    if (isContiguous) {
      const first = ordered[0];
      const last = ordered[ordered.length - 1];
      return `${BUS_DAY_SHORT_LABELS[first]} – ${BUS_DAY_SHORT_LABELS[last]}`;
    }
  }

  return ordered.map((d) => BUS_DAY_SHORT_LABELS[d]).join(", ");
}

export function summarizeFleetOperatingDays(
  schedules: readonly BusScheduleItem[] | undefined,
): string {
  if (!Array.isArray(schedules) || schedules.length === 0) {
    return formatOperatingDaysSummary(DEFAULT_BUS_OPERATING_DAYS);
  }

  const active = schedules.filter((item) => item.isActive !== false);
  const source = active.length > 0 ? active : schedules;
  const union = new Set<BusOperatingDay>();

  for (const item of source) {
    for (const day of getEffectiveOperatingDays(item.operatingDays)) {
      union.add(day);
    }
  }

  return formatOperatingDaysSummary(Array.from(union));
}

export function normalizeBusSearchQuery(query: string): string {
  return query.trim().slice(0, BUS_SEARCH_MAX_LENGTH).toLowerCase();
}

export function filterAndEnrichBusSchedules(
  schedules: readonly BusScheduleItem[] | undefined,
  directionFilter: BusDirectionFilter,
  searchQuery: string,
  pinnedIds: ReadonlySet<string>,
  now: Date = new Date(),
): {
  items: EnrichedBusScheduleItem[];
  counts: BusScheduleCounts;
} {
  const list = Array.isArray(schedules) ? schedules : [];

  let toCampus = 0;
  let fromCampus = 0;
  let pinnedCount = 0;
  const uniqueStops = new Set<string>();

  for (const item of list) {
    if (item.direction === "TO_CAMPUS") {
      toCampus++;
    } else if (item.direction === "FROM_CAMPUS") {
      fromCampus++;
    }

    if (pinnedIds.has(item.id)) {
      pinnedCount++;
    }

    if (Array.isArray(item.stops)) {
      for (const stop of item.stops) {
        const cleaned = stop.trim().toLowerCase();
        if (cleaned.length > 0) {
          uniqueStops.add(cleaned);
        }
      }
    }
  }

  const counts: BusScheduleCounts = {
    total: list.length,
    toCampus,
    fromCampus,
    totalStops: uniqueStops.size,
    pinnedCount,
  };

  const q = normalizeBusSearchQuery(searchQuery);
  const enriched: EnrichedBusScheduleItem[] = [];

  for (const item of list) {
    if (directionFilter !== "ALL" && item.direction !== directionFilter) {
      continue;
    }

    const stops: readonly string[] = Array.isArray(item.stops)
      ? item.stops
      : [];
    const matchedStopIndices: number[] = [];
    const matchedStopNames: string[] = [];

    if (q.length > 0) {
      stops.forEach((stop, index) => {
        if (stop.toLowerCase().includes(q)) {
          matchedStopIndices.push(index);
          matchedStopNames.push(stop);
        }
      });

      const matchesPrimaryFields = [
        item.route,
        item.busNumber,
        item.departureTime,
        item.driverName ?? "",
        item.notes ?? "",
      ].some((field) => field.toLowerCase().includes(q));

      if (matchedStopIndices.length === 0 && !matchesPrimaryFields) {
        continue;
      }
    }

    enriched.push({
      item,
      isPinned: pinnedIds.has(item.id),
      departureStatus: computeBusDepartureStatus(item, now),
      matchedStopIndices,
      matchedStopNames,
    });
  }

  enriched.sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    if (a.item.departureMinutes !== b.item.departureMinutes) {
      return a.item.departureMinutes - b.item.departureMinutes;
    }
    const routeCmp = a.item.route.localeCompare(b.item.route);
    if (routeCmp !== 0) {
      return routeCmp;
    }
    return a.item.id.localeCompare(b.item.id);
  });

  return { items: enriched, counts };
}

export function sanitizePhoneForDial(
  phone: string | null | undefined,
): string | null {
  if (typeof phone !== "string") {
    return null;
  }
  const compact = phone.trim().replace(/[\s\-().]/g, "");
  if (!/^\+?\d{8,15}$/.test(compact)) {
    return null;
  }
  return compact;
}

export function parseStoredPinnedBusIds(
  raw: string | null | undefined,
): string[] {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const valid: string[] = [];
    for (const entry of parsed) {
      if (isValidBusUuid(entry)) {
        const trimmed = entry.trim();
        if (!seen.has(trimmed)) {
          seen.add(trimmed);
          valid.push(trimmed);
          if (valid.length >= BUS_MAX_PINNED_ROUTES) {
            break;
          }
        }
      }
    }
    return valid;
  } catch {
    return [];
  }
}
