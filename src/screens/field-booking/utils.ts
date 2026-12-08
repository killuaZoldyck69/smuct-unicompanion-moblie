import type { FieldBookingItem } from "@/services/field-service";
import {
  buildDhakaIsoRange,
  formatDhakaDateKey,
  isValidCalendarYmd,
} from "@/features/field-booking/field-logic";
import type { DurationInfo } from "./types";

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const SHORT_MONTHS = [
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

interface DhakaCalendarParts {
  year: number;
  monthIndex: number;
  day: number;
  dow: number;
  hours: number;
  minutes: number;
}

function toDhakaCalendarParts(value: string): DhakaCalendarParts | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (isValidCalendarYmd(trimmed)) {
    const [year, month, day] = trimmed.split("-").map(Number);
    const utc = new Date(Date.UTC(year, month - 1, day));
    return {
      year,
      monthIndex: month - 1,
      day,
      dow: utc.getUTCDay(),
      hours: 0,
      minutes: 0,
    };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const dhaka = new Date(parsed.getTime() + DHAKA_OFFSET_MS);
  return {
    year: dhaka.getUTCFullYear(),
    monthIndex: dhaka.getUTCMonth(),
    day: dhaka.getUTCDate(),
    dow: dhaka.getUTCDay(),
    hours: dhaka.getUTCHours(),
    minutes: dhaka.getUTCMinutes(),
  };
}

export function toISODateString(d: Date): string {
  const year = String(d.getFullYear()).padStart(4, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTime12h(time24: string): string {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  const h = parseInt(hStr, 10);
  const m = mStr || "00";
  if (isNaN(h)) return time24;
  const ampm = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 || 12;
  return `${displayH}:${m} ${ampm}`;
}

export function formatDate(isoString?: string | null): string {
  if (!isoString) return "";
  const parts = toDhakaCalendarParts(isoString);
  if (!parts) return isoString;
  return `${SHORT_WEEKDAYS[parts.dow]}, ${parts.day} ${SHORT_MONTHS[parts.monthIndex]} ${parts.year}`;
}

export function formatRequestedDate(isoString?: string | null): string {
  if (!isoString) return "";
  const parts = toDhakaCalendarParts(isoString);
  if (!parts) return isoString;
  return `${SHORT_MONTHS[parts.monthIndex]} ${parts.day}, ${parts.year}`;
}

export function formatTime(isoOrTime?: string | null): string {
  if (!isoOrTime) return "";
  const trimmed = isoOrTime.trim();
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
    return formatTime12h(trimmed);
  }
  const parts = toDhakaCalendarParts(trimmed);
  if (!parts) return isoOrTime;
  const ampm = parts.hours >= 12 ? "PM" : "AM";
  const displayH = parts.hours % 12 || 12;
  const mins = String(parts.minutes).padStart(2, "0");
  return `${displayH}:${mins} ${ampm}`;
}

export function calculateDurationString(
  dateStr: string,
  startTime: string,
  endTime: string,
): DurationInfo {
  if (!dateStr || !startTime || !endTime) {
    return { durationText: "", isValid: false, minutes: 0 };
  }

  const range = buildDhakaIsoRange(dateStr, startTime, endTime);
  if (!range) {
    return { durationText: "", isValid: false, minutes: 0 };
  }

  const diffMins = range.durationMinutes;
  if (!Number.isFinite(diffMins) || diffMins <= 0) {
    return {
      durationText: !Number.isFinite(diffMins)
        ? ""
        : "End time must be after start time",
      isValid: false,
      minutes: Number.isFinite(diffMins) ? diffMins : 0,
    };
  }

  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  let text = "";
  if (hours > 0 && mins > 0) {
    text = `${hours}h ${mins}m`;
  } else if (hours > 0) {
    text = `${hours}h`;
  } else {
    text = `${mins}m`;
  }

  return { durationText: text, isValid: true, minutes: diffMins };
}

export function getBookingDuration(item: FieldBookingItem): string {
  try {
    const s = new Date(item.startTime).getTime();
    const e = new Date(item.endTime).getTime();
    const diffMins = Math.round((e - s) / (1000 * 60));
    if (!Number.isFinite(diffMins) || diffMins <= 0) return "";
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h`;
    return `${mins}m`;
  } catch {
    return "";
  }
}

export function getSportEmoji(purpose: string): string {
  const p = (purpose || "").toLowerCase();
  if (p.includes("cricket")) return "🏏";
  if (p.includes("football") || p.includes("soccer")) return "⚽";
  if (p.includes("badminton") || p.includes("tennis")) return "🏸";
  if (
    p.includes("fest") ||
    p.includes("cultural") ||
    p.includes("event") ||
    p.includes("concert")
  ) {
    return "🎉";
  }
  if (
    p.includes("sports") ||
    p.includes("athletic") ||
    p.includes("race") ||
    p.includes("run")
  ) {
    return "🏃";
  }
  if (p.includes("photo") || p.includes("shoot") || p.includes("film")) {
    return "📸";
  }
  return "🏟️";
}

export function formatPurposeWithEmoji(purpose?: string | null): string {
  if (!purpose) return "";
  const trimmed = purpose.trim();
  const startsWithEmoji =
    /^(\p{Extended_Pictographic}|\p{Emoji_Presentation})/u.test(trimmed);
  if (startsWithEmoji) {
    return trimmed;
  }
  const emoji = getSportEmoji(trimmed);
  return `${emoji} ${trimmed}`;
}

export function getBookingDateKey(item: FieldBookingItem): string {
  return formatDhakaDateKey(item.bookingDate || item.startTime);
}

export function formatFullHeaderDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const dateKey = formatDhakaDateKey(dateStr);
  const parts = dateKey ? toDhakaCalendarParts(dateKey) : null;
  if (!parts) return String(dateStr);
  return `${SHORT_WEEKDAYS[parts.dow]}, ${parts.day} ${SHORT_MONTHS[parts.monthIndex]} ${parts.year}`;
}

export function isPastBooking(item: FieldBookingItem): boolean {
  try {
    if (item.endTime) {
      const endD = new Date(item.endTime);
      if (!isNaN(endD.getTime()) && item.endTime.includes("T")) {
        return endD.getTime() < Date.now();
      }
    }

    const rawDate = item.bookingDate || item.startTime;
    if (rawDate) {
      const dateKey = formatDhakaDateKey(rawDate);
      if (dateKey) {
        const [y, mon, d] = dateKey.split("-").map(Number);

        if (item.endTime && /^\d{1,2}:\d{2}/.test(item.endTime)) {
          const [h, m] = item.endTime.split(":").map(Number);
          if (Number.isFinite(h) && Number.isFinite(m)) {
            const bookingEndMs =
              Date.UTC(y, mon - 1, d, h, m, 0) - DHAKA_OFFSET_MS;
            return bookingEndMs < Date.now();
          }
        }

        const dayEndMs =
          Date.UTC(y, mon - 1, d, 23, 59, 59, 999) - DHAKA_OFFSET_MS;
        return dayEndMs < Date.now();
      }

      const parsed = new Date(rawDate);
      if (!isNaN(parsed.getTime())) {
        return parsed.getTime() < Date.now();
      }
    }

    return false;
  } catch {
    return false;
  }
}

export interface CalendarStripDay {
  date: Date;
  dateString: string;
  dayName: string;
  dayNumber: number;
  isToday: boolean;
  isWeekend: boolean;
}

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export function getScheduleWeekDates(
  startDate: Date,
  count = 14,
  todayDateKey?: string,
): CalendarStripDay[] {
  const todayStr = todayDateKey || formatDhakaDateKey(new Date());
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const dateString = toISODateString(d);
    const dow = d.getDay();
    return {
      date: d,
      dateString,
      dayName: DAY_NAMES[dow],
      dayNumber: d.getDate(),
      isToday: dateString === todayStr,
      isWeekend: dow === 5 || dow === 6,
    };
  });
}
