import type {
  ExamCountdownInfo,
  ExamHubMembershipInput,
  ExamItem,
  ExamTabType,
  ExamTimingStatus,
  HeroTimingStatus,
} from "@/screens/exams/types";
import type {
  EditableHubDetails,
  ExamState,
  TermExamPayload,
} from "@/screens/hub-detail/components/edit-hub/types";

export const EXAM_ROOM_MAX_LENGTH = 60;

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60_000;

const WEEKDAY_SHORT = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const MONTH_SHORT_UPPER = [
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
const MONTH_SHORT_TITLE = [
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

const STRICT_ISO_WITH_TZ =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

const HERO_STATUS_BY_TIMING: Record<ExamTimingStatus, HeroTimingStatus> = {
  completed: "ALL CLEAR",
  inProgress: "IN PROGRESS",
  startingSoon: "STARTING SOON",
  today: "TODAY'S EXAM",
  upcoming: "NEXT EXAM",
};

const TBA_START = Object.freeze({
  hasTime: false,
  startTime: "Time TBA",
  startHours: 0,
  startMinutes: 0,
});

const pad2 = (n: number) => String(n).padStart(2, "0");

const formatYmd = (year: number, month: number, day: number) =>
  `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;

function isValidCalendarYmd(year: number, month: number, day: number): boolean {
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

function getDhakaParts(date: Date = new Date()) {
  const safeMs =
    date instanceof Date && !Number.isNaN(date.getTime())
      ? date.getTime()
      : Date.now();
  const dhaka = new Date(safeMs + DHAKA_OFFSET_MS);
  return {
    year: dhaka.getUTCFullYear(),
    month: dhaka.getUTCMonth() + 1,
    day: dhaka.getUTCDate(),
  };
}

function isSameDhakaDate(d1: Date, d2: Date): boolean {
  const a = getDhakaParts(d1);
  const b = getDhakaParts(d2);
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function format12hTime(hour24: number, minute: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 || 12;
  return `${pad2(h12)}:${pad2(minute)} ${period}`;
}

export function parseExamDateYmd(
  raw: string | undefined | null,
): { year: number; month: number; day: number; canonicalYmd: string } | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const ymdOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdOnly) {
    const year = Number(ymdOnly[1]);
    const month = Number(ymdOnly[2]);
    const day = Number(ymdOnly[3]);
    if (!isValidCalendarYmd(year, month, day)) return null;
    return { year, month, day, canonicalYmd: formatYmd(year, month, day) };
  }

  if (!STRICT_ISO_WITH_TZ.test(trimmed)) return null;
  const [py, pm, pd] = trimmed.slice(0, 10).split("-").map(Number);
  if (!isValidCalendarYmd(py, pm, pd)) return null;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  const { year, month, day } = getDhakaParts(parsed);
  return { year, month, day, canonicalYmd: formatYmd(year, month, day) };
}

export function parseExamDateToYmd(
  raw: string | null | undefined,
): string | null {
  return parseExamDateYmd(raw)?.canonicalYmd ?? null;
}

export function parseYmdToLocalDate(ymd: string | null): Date {
  const parsed = parseExamDateYmd(ymd);
  if (!parsed) return new Date();
  return new Date(parsed.year, parsed.month - 1, parsed.day, 12, 0, 0, 0);
}

export function formatShortExamDate(ymd: string | null): string {
  const parsed = parseExamDateYmd(ymd);
  if (!parsed) return "Select Date";
  return `${MONTH_SHORT_TITLE[parsed.month - 1]} ${parsed.day}, ${parsed.year}`;
}

export function getExamDuration(type: string | undefined | null): number {
  return type?.toLowerCase().includes("fin") ? 120 : 90;
}

export function parseStartTime(timeStr: string | undefined | null): {
  hasTime: boolean;
  startTime: string;
  startHours: number;
  startMinutes: number;
} {
  if (typeof timeStr !== "string") return TBA_START;

  const cleaned = timeStr.replace(/[\u202F\u00A0]/g, " ").trim();
  if (!cleaned || cleaned.toUpperCase() === "TBA") return TBA_START;

  const startPart = cleaned.split(/\s*[–—-]\s*/)[0].trim();
  const match = startPart.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return TBA_START;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const modifier = match[3]?.toUpperCase();
  if (minute < 0 || minute > 59) return TBA_START;

  if (modifier) {
    if (hour < 1 || hour > 12) return TBA_START;
    if (modifier === "PM" && hour < 12) hour += 12;
    if (modifier === "AM" && hour === 12) hour = 0;
  } else if (hour < 0 || hour > 23) {
    return TBA_START;
  }

  return {
    hasTime: true,
    startTime: format12hTime(hour, minute),
    startHours: hour,
    startMinutes: minute,
  };
}

export function normalizeExamTime12h(
  raw: string | null | undefined,
): string | null {
  const parsed = parseStartTime(raw);
  return parsed.hasTime ? parsed.startTime : null;
}

export function parseTime12hToLocalDate(time12h: string | null): Date {
  const d = new Date();
  const parsed = parseStartTime(time12h);
  if (!parsed.hasTime) {
    d.setHours(10, 0, 0, 0);
    return d;
  }
  d.setHours(parsed.startHours, parsed.startMinutes, 0, 0);
  return d;
}

export function toHHMMFrom12h(time12h: string | null): string {
  const d = parseTime12hToLocalDate(time12h);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatEndTime(
  startHours: number,
  startMinutes: number,
  durationMinutes: number,
): string {
  const totalEndMinutes = startHours * 60 + startMinutes + durationMinutes;
  return format12hTime(
    Math.floor((totalEndMinutes / 60) % 24),
    totalEndMinutes % 60,
  );
}

function parseRawExamArray(raw: unknown): Record<string, unknown>[] {
  let parsed = raw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object",
  );
}

function compareExamItems(a: ExamItem, b: ExamItem): number {
  const dayCmp = a.date.localeCompare(b.date);
  if (dayCmp !== 0) return dayCmp;
  // On the same Dhaka calendar day, prioritize timed exams over "Time TBA".
  if (a.hasTime !== b.hasTime) return a.hasTime ? -1 : 1;
  return a.sortTimestamp - b.sortTimestamp;
}

function toExamItem(
  hub: NonNullable<ExamHubMembershipInput["hub"]>,
  rawExam: Record<string, unknown>,
  index: number,
): ExamItem | null {
  const parsedDate = parseExamDateYmd(
    typeof rawExam.date === "string" ? rawExam.date : null,
  );
  if (!parsedDate) return null;

  const { year, month, day, canonicalYmd } = parsedDate;
  const examType =
    typeof rawExam.type === "string" && rawExam.type.trim()
      ? rawExam.type.trim()
      : "Exam";
  const durationMinutes = getExamDuration(examType);
  const start = parseStartTime(
    typeof rawExam.time === "string" ? rawExam.time : null,
  );

  const dayStartUtc = Date.UTC(year, month - 1, day) - DHAKA_OFFSET_MS;
  const startDateTime = start.hasTime
    ? new Date(
        Date.UTC(year, month - 1, day, start.startHours, start.startMinutes) -
          DHAKA_OFFSET_MS,
      )
    : new Date(dayStartUtc);
  const endDateTime = start.hasTime
    ? new Date(startDateTime.getTime() + durationMinutes * MINUTE_MS)
    : new Date(Date.UTC(year, month - 1, day + 1) - DHAKA_OFFSET_MS - 1);

  const weekday =
    WEEKDAY_SHORT[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  const hubId = hub.id || "hub";
  const courseCode =
    typeof hub.courseCode === "string" && hub.courseCode.trim()
      ? hub.courseCode.trim()
      : null;
  const courseName =
    (typeof hub.courseName === "string" && hub.courseName.trim()) ||
    hub.title?.trim() ||
    "Untitled Course";
  const room =
    typeof rawExam.room === "string" && rawExam.room.trim()
      ? rawExam.room.trim()
      : "Room not assigned";

  return {
    id: `${hubId}-${examType}-${canonicalYmd}-${index}`,
    hubId,
    courseCode,
    courseName,
    type: examType,
    date: canonicalYmd,
    time: start.hasTime ? start.startTime : "TBA",
    room,
    hasTime: start.hasTime,
    startTime: start.startTime,
    endTime: start.hasTime
      ? formatEndTime(start.startHours, start.startMinutes, durationMinutes)
      : "",
    durationMinutes,
    formattedDateHeader: `${weekday}, ${MONTH_SHORT_UPPER[month - 1]} ${day}, ${year}`,
    formattedHeroDate: `${MONTH_SHORT_TITLE[month - 1]} ${day}, ${year}`,
    startDateTime,
    endDateTime,
    sortTimestamp: startDateTime.getTime(),
  };
}

export function normalizeHubExams(
  myHubs: readonly ExamHubMembershipInput[] | undefined | null,
): ExamItem[] {
  if (!Array.isArray(myHubs)) return [];

  const exams: ExamItem[] = [];
  for (const membership of myHubs) {
    const hub = membership?.hub;
    if (!hub || hub.isArchived) continue;
    parseRawExamArray(hub.termExams).forEach((rawExam, index) => {
      const item = toExamItem(hub, rawExam, index);
      if (item) exams.push(item);
    });
  }
  return exams.sort(compareExamItems);
}

export function getExamTimingStatus(
  exam: ExamItem,
  now: Date,
): ExamTimingStatus {
  const nowMs = now.getTime();
  if (nowMs > exam.endDateTime.getTime()) return "completed";
  if (!exam.hasTime) {
    return isSameDhakaDate(exam.startDateTime, now) ? "today" : "upcoming";
  }

  const startMs = exam.startDateTime.getTime();
  if (nowMs >= startMs) return "inProgress";

  const diffMinutes = Math.floor((startMs - nowMs) / MINUTE_MS);
  if (diffMinutes >= 0 && diffMinutes <= 60) return "startingSoon";
  return isSameDhakaDate(exam.startDateTime, now) ? "today" : "upcoming";
}

export function getNextUpcomingExam(
  exams: readonly ExamItem[],
  now: Date,
): ExamItem | null {
  if (!exams.length) return null;
  const nowMs = now.getTime();
  const active = exams.filter((ex) => ex.endDateTime.getTime() >= nowMs);
  return active.length ? active.sort(compareExamItems)[0] : null;
}

export function getHeroStatus(
  nextExam: ExamItem | null,
  now: Date,
): HeroTimingStatus {
  return nextExam
    ? HERO_STATUS_BY_TIMING[getExamTimingStatus(nextExam, now)]
    : "ALL CLEAR";
}

export function getCountdown(
  exam: ExamItem | null,
  now: Date,
): ExamCountdownInfo {
  if (!exam) {
    return {
      status: "completed",
      days: 0,
      hours: 0,
      minutes: 0,
      diffMinutes: 0,
      formattedText: "All clear",
      sublabel: "No upcoming exams scheduled",
    };
  }

  const status = getExamTimingStatus(exam, now);
  const nowMs = now.getTime();

  if (status === "completed") {
    return {
      status,
      days: 0,
      hours: 0,
      minutes: 0,
      diffMinutes: 0,
      formattedText: "Completed",
      sublabel: "Examination finished",
    };
  }

  if (!exam.hasTime) {
    const nowDay = getDhakaParts(now);
    const examDay = getDhakaParts(exam.startDateTime);
    const dayDiff = Math.max(
      0,
      Math.round(
        (Date.UTC(examDay.year, examDay.month - 1, examDay.day) -
          Date.UTC(nowDay.year, nowDay.month - 1, nowDay.day)) /
          DAY_MS,
      ),
    );
    return dayDiff === 0
      ? {
          status: "today",
          days: 0,
          hours: 0,
          minutes: 0,
          diffMinutes: 0,
          formattedText: "Time TBA",
          sublabel: "Scheduled today",
        }
      : {
          status: "upcoming",
          days: dayDiff,
          hours: 0,
          minutes: 0,
          diffMinutes: dayDiff * 24 * 60,
          formattedText: `${dayDiff} ${dayDiff === 1 ? "Day" : "Days"}`,
          sublabel: "Time TBA",
        };
  }

  if (status === "inProgress") {
    const minsLeft = Math.max(
      1,
      Math.round((exam.endDateTime.getTime() - nowMs) / MINUTE_MS),
    );
    return {
      status,
      days: 0,
      hours: 0,
      minutes: minsLeft,
      diffMinutes: minsLeft,
      formattedText: "In progress",
      sublabel: "Examination currently in progress",
    };
  }

  const diffMinutes = Math.max(
    0,
    Math.floor((exam.startDateTime.getTime() - nowMs) / MINUTE_MS),
  );
  const days = Math.floor(diffMinutes / (24 * 60));
  const hours = Math.floor((diffMinutes % (24 * 60)) / 60);
  const minutes = diffMinutes % 60;

  if (diffMinutes === 0) {
    return {
      status: "startingSoon",
      days: 0,
      hours: 0,
      minutes: 0,
      diffMinutes: 0,
      formattedText: "Starting now",
      sublabel: "Starts in",
    };
  }
  if (diffMinutes < 60) {
    return {
      status: "startingSoon",
      days: 0,
      hours: 0,
      minutes: diffMinutes,
      diffMinutes,
      formattedText: `${diffMinutes} ${diffMinutes === 1 ? "Minute" : "Minutes"}`,
      sublabel: "Starts in",
    };
  }

  const formattedText =
    days === 0
      ? `${pad2(hours)} Hours ${pad2(minutes)} Minutes`
      : `${pad2(days)} Days ${pad2(hours)} Hours ${pad2(minutes)} Minutes`;

  return {
    status,
    days,
    hours,
    minutes,
    diffMinutes,
    formattedText,
    sublabel: "Starts in",
  };
}

export function getExamsByType(
  exams: readonly ExamItem[],
  type: ExamTabType,
): ExamItem[] {
  const token = type === "Midterms" ? "mid" : "fin";
  return exams.filter((ex) => ex.type.toLowerCase().includes(token));
}

function normalizeEditableExamType(raw: unknown): "Midterm" | "Final" | null {
  if (typeof raw !== "string") return null;
  const lower = raw.trim().toLowerCase();
  if (lower === "midterm" || lower === "mid-term" || lower === "mid term") {
    return "Midterm";
  }
  if (lower === "final" || lower === "final exam") {
    return "Final";
  }
  return null;
}

export function parseExamState(
  hubDetails: EditableHubDetails | null | undefined,
  type: "Midterm" | "Final",
): ExamState {
  const entry = parseRawExamArray(hubDetails?.termExams).find(
    (e) => normalizeEditableExamType(e.type) === type,
  );
  if (!entry) {
    return { date: null, time: null, room: "" };
  }

  return {
    date: parseExamDateToYmd(
      typeof entry.date === "string" ? entry.date : null,
    ),
    time: normalizeExamTime12h(
      typeof entry.time === "string" ? entry.time : null,
    ),
    room:
      typeof entry.room === "string"
        ? entry.room.trim().slice(0, EXAM_ROOM_MAX_LENGTH)
        : "",
  };
}

export function validateExamDrafts(
  midterm: ExamState,
  final: ExamState,
): { ok: true; entries: TermExamPayload[] } | { ok: false; message: string } {
  const drafts: Array<{ type: "Midterm" | "Final"; state: ExamState }> = [
    { type: "Midterm", state: midterm },
    { type: "Final", state: final },
  ];

  const entries: TermExamPayload[] = [];
  for (const { type, state } of drafts) {
    const cleanDate = parseExamDateToYmd(state.date);
    const cleanTime = normalizeExamTime12h(state.time);
    const cleanRoom = state.room.trim();
    if (!cleanDate && !cleanTime && !cleanRoom) continue;

    if (!cleanDate) {
      return {
        ok: false,
        message: `Please select an exam date for ${type} before saving.`,
      };
    }
    if (cleanRoom.length > EXAM_ROOM_MAX_LENGTH) {
      return {
        ok: false,
        message: `${type} room must not exceed ${EXAM_ROOM_MAX_LENGTH} characters.`,
      };
    }

    entries.push({
      type,
      date: cleanDate,
      ...(cleanTime ? { time: cleanTime } : {}),
      ...(cleanRoom ? { room: cleanRoom } : {}),
    });
  }

  return { ok: true, entries };
}
