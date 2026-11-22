export const MONTH_NAMES = [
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

export const MONTH_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

/**
 * Formats a Date in the device's local calendar timezone as "YYYY-MM-DD"
 * (avoiding UTC day shifts from Date.prototype.toISOString in UTC+N zones).
 */
export function formatLocalDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes ISO timestamps or slash/dash-separated dates down to "YYYY-MM-DD".
 */
export function cleanDateYmd(dateStr?: string | null): string {
  if (!dateStr) return "";
  const match = dateStr.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) {
    const y = match[1];
    const m = match[2].padStart(2, "0");
    const d = match[3].padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const slashMatch = dateStr.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (slashMatch) {
    const m = slashMatch[1].padStart(2, "0");
    const d = slashMatch[2].padStart(2, "0");
    const y = slashMatch[3];
    return `${y}-${m}-${d}`;
  }
  return dateStr.split("T")[0];
}

export function parseUtcDate(str: string): Date {
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m
    ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
    : new Date(str);
}

interface ParsedYmdParts {
  cleaned: string;
  year: string;
  monthIndex: number;
  rawMonth: string;
  dayNum: number;
  dayPadded: string;
}

function parseYmdParts(dateStr?: string | null): ParsedYmdParts | null {
  if (!dateStr) return null;
  const cleaned = cleanDateYmd(dateStr);
  const parts = cleaned.split("-");
  if (parts.length < 3) return null;

  const year = parts[0];
  const monthIndex = parseInt(parts[1], 10) - 1;
  const dayNum = parseInt(parts[2], 10);
  if (Number.isNaN(monthIndex) || Number.isNaN(dayNum)) {
    return null;
  }

  return {
    cleaned,
    year,
    monthIndex,
    rawMonth: parts[1],
    dayNum,
    dayPadded: parts[2].padStart(2, "0"),
  };
}

/** Returns student badge month (UPPERCASE) and 2-digit UTC day. */
export function getMonthAndDay(dateStr: string): { month: string; day: string } {
  if (!dateStr) return { month: "TBA", day: "00" };
  const d = parseUtcDate(dateStr);
  return {
    month: MONTH_SHORT[d.getUTCMonth()] ?? "TBA",
    day: String(d.getUTCDate()).padStart(2, "0"),
  };
}

/** Returns admin badge month ("Aug") and 2-digit day. */
export function getBadgeMonthAndDay(dateStr: string): { month: string; day: string } {
  const parts = parseYmdParts(dateStr);
  if (!parts) return { month: "N/A", day: "--" };
  return {
    month: MONTH_NAMES[parts.monthIndex] || parts.rawMonth,
    day: parts.dayPadded,
  };
}

/** Formats student event date span: "5 Aug", "5 – 8 Aug", or "29 Aug – 2 Sep". */
export function formatEventDate(startStr: string, endStr?: string | null): string {
  if (!startStr) return "TBA";

  const start = parseUtcDate(startStr);
  const startMonth = MONTH_NAMES[start.getUTCMonth()] ?? "";
  const startDay = start.getUTCDate();

  if (!endStr) return `${startDay} ${startMonth}`;

  const end = parseUtcDate(endStr);
  const endMonth = MONTH_NAMES[end.getUTCMonth()] ?? "";
  const endDay = end.getUTCDate();

  return startMonth === endMonth
    ? `${startDay} – ${endDay} ${startMonth}`
    : `${startDay} ${startMonth} – ${endDay} ${endMonth}`;
}

/** Formats admin span: "22 – 28 Aug 2026", "4 Sep 2026", or "26 Dec 2026 – 15 Jan 2027". */
export function formatFormattedDateRange(
  startDateStr: string,
  endDateStr?: string | null,
): string {
  const start = parseYmdParts(startDateStr);
  if (!start) return startDateStr;

  const sM = MONTH_NAMES[start.monthIndex] || start.rawMonth;
  const single = `${start.dayNum} ${sM} ${start.year}`;

  const end = endDateStr ? parseYmdParts(endDateStr) : null;
  if (!end || end.cleaned === start.cleaned) {
    return single;
  }

  const eM = MONTH_NAMES[end.monthIndex] || end.rawMonth;
  if (start.year === end.year && sM === eM) {
    return `${start.dayNum} – ${end.dayNum} ${sM} ${start.year}`;
  }
  if (start.year === end.year) {
    return `${start.dayNum} ${sM} – ${end.dayNum} ${eM} ${start.year}`;
  }
  return `${single} – ${end.dayNum} ${eM} ${end.year}`;
}

/** Formats "YYYY-MM-DD" to "Aug 5, 2026" (returns "" when empty). */
export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const parts = parseYmdParts(dateStr);
  if (!parts) return dateStr;
  const month = MONTH_NAMES[parts.monthIndex] || parts.rawMonth;
  return `${month} ${parts.dayNum}, ${parts.year}`;
}

/** Formats milestone spans: "Aug 5, 2026", "Aug 5–8, 2026", or "Aug 29 – Sep 2, 2026". */
export function formatDisplayDateRange(
  startStr?: string | null,
  endStr?: string | null,
): string {
  if (!startStr) return "";
  const start = parseYmdParts(startStr);
  const end = endStr ? parseYmdParts(endStr) : null;
  if (!start || !end || start.cleaned === end.cleaned) {
    return formatDisplayDate(startStr);
  }

  const sM = MONTH_NAMES[start.monthIndex] || start.rawMonth;
  const eM = MONTH_NAMES[end.monthIndex] || end.rawMonth;
  if (sM === eM) {
    return `${sM} ${start.dayNum}–${end.dayNum}, ${end.year}`;
  }
  return `${sM} ${start.dayNum} – ${eM} ${end.dayNum}, ${end.year}`;
}

/** Formats student short card date: "Aug 5" or "TBA". */
export function formatShortMonthDay(dateStr?: string | null): string {
  if (!dateStr) return "TBA";
  const { month, day } = getMonthAndDay(dateStr);
  const titleMonth = month.length > 0 ? month.charAt(0) + month.slice(1).toLowerCase() : "";
  return `${titleMonth} ${parseInt(day, 10)}`;
}

/** Formats student event header month-year: "AUG 2026". */
export function formatEventMonthYear(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = parseUtcDate(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const month = MONTH_SHORT[d.getUTCMonth()] ?? "";
  return `${month} ${d.getUTCFullYear()}`;
}

/** Formats admin nested row left date block ({ month: "AUG" | "AUG–SEP", dayText, isSpan }). */
export function getDateBlockInfo(startDateStr: string, endDateStr?: string | null) {
  const start = parseYmdParts(startDateStr);
  const month = start ? MONTH_SHORT[start.monthIndex] || "DATE" : "DATE";
  const startDay = start ? start.dayNum : NaN;

  const end = endDateStr ? parseYmdParts(endDateStr) : null;
  if (!end || end.cleaned === start?.cleaned) {
    return { month, dayText: String(startDay), isSpan: false };
  }

  const endMonth = MONTH_SHORT[end.monthIndex] || month;
  if (endMonth !== month) {
    return {
      month: `${month}–${endMonth}`,
      dayText: `${startDay}–${end.dayNum}`,
      isSpan: true,
    };
  }

  return { month, dayText: `${startDay}–${end.dayNum}`, isSpan: true };
}
