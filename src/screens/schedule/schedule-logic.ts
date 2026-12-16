export const DAYS_ORDER = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type CanonicalWeekday = (typeof DAYS_ORDER)[number];

export const DAY_ABBREVIATIONS: Record<string, string> = {
  Sunday: "SUN",
  Monday: "MON",
  Tuesday: "TUE",
  Wednesday: "WED",
  Thursday: "THU",
  Friday: "FRI",
  Saturday: "SAT",
};

const WEEKDAY_BY_LOWER = new Map<string, CanonicalWeekday>(
  DAYS_ORDER.map((day) => [day.toLowerCase(), day]),
);

export const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

const MONTH_SHORT = [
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

const MONTH_LONG = [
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

export interface DhakaDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekdayIndex: number;
  weekday: CanonicalWeekday;
  minutesOfDay: number;
}

export const getDhakaDateParts = (date: Date = new Date()): DhakaDateParts => {
  const safeMs =
    date instanceof Date && !isNaN(date.getTime()) ? date.getTime() : Date.now();
  const dhaka = new Date(safeMs + DHAKA_OFFSET_MS);
  const weekdayIndex = dhaka.getUTCDay();
  const hour = dhaka.getUTCHours();
  const minute = dhaka.getUTCMinutes();
  return {
    year: dhaka.getUTCFullYear(),
    month: dhaka.getUTCMonth() + 1,
    day: dhaka.getUTCDate(),
    hour,
    minute,
    weekdayIndex,
    weekday: DAYS_ORDER[weekdayIndex],
    minutesOfDay: hour * 60 + minute,
  };
};

export const formatDhakaShortDate = (date: Date = new Date()): string => {
  const p = getDhakaDateParts(date);
  return `${MONTH_SHORT[p.month - 1]} ${p.day}`;
};

export const formatDhakaFullDate = (date: Date = new Date()): string => {
  const p = getDhakaDateParts(date);
  return `${MONTH_LONG[p.month - 1]} ${p.day}, ${p.year}`;
};

export type ClassNoticeType =
  | "CANCELLED"
  | "ROOM_CHANGE"
  | "TIME_CHANGE"
  | "ONLINE_CLASS"
  | "URGENT_NOTICE";

export interface ClassNoticeSummary {
  id: string;
  hubId: string;
  authorId: string;
  authorName?: string;
  authorRole?: string;
  author?: {
    id: string;
    name: string;
    image?: string | null;
    role?: string;
  };
  type: ClassNoticeType;
  message: string;
  targetDay: string;
  targetStartTime?: string | null;
  effectiveDate: string;
  newRoom?: string | null;
  newTime?: string | null;
  meetUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ClassRoutineItem {
  id: string;
  hubId: string;
  courseCode: string;
  courseName: string;
  day: string;
  startTime: string;
  endTime: string;
  room: string;
  duration: string | null;
  sortValue: number;
  teacherName?: string;
  section?: string;
  semester?: number | string;
  userRole?: string;
  activeNotice?: ClassNoticeSummary;
}

export interface TodayStats {
  weekday: string;
  dateFormatted: string;
  totalClassesToday: number;
  activeClassesCountToday: number;
  liveClass?: ClassRoutineItem;
  nextClass?: ClassRoutineItem;
}

export interface DayScheduleSection {
  title: string;
  data: ClassRoutineItem[];
}

export interface RoutineDayFilterItem {
  dayName: string;
  abbrev: string;
  dateNumber: number;
  dateFormatted: string;
  isToday: boolean;
  hasClasses: boolean;
  classCount: number;
}

export interface ClassIntervalInfo {
  diffMinutes: number;
  label: string;
  timeSpan: string;
  isBackToBack: boolean;
  isOverlap: boolean;
}

export interface RawScheduleSessionInput {
  day?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  room?: string | null;
  teacherName?: string | null;
  instructor?: string | null;
  teacher?: string | null;
  section?: string | number | null;
  semesterNumber?: number | string | null;
  semester?: number | string | null;
}

export interface RawClassNoticeInput {
  id: string;
  hubId?: string;
  authorId: string;
  author?: {
    id?: string;
    name?: string | null;
    image?: string | null;
    role?: string | null;
  };
  type: ClassNoticeType;
  message: string;
  targetDay: string;
  targetStartTime?: string | null;
  effectiveDate: string | Date;
  newRoom?: string | null;
  newTime?: string | null;
  meetUrl?: string | null;
  isActive: boolean;
  createdAt: string | Date;
}

export interface RawHubMembershipInput {
  id?: string;
  role?: string;
  hub?: {
    id: string;
    courseCode?: string | null;
    courseName?: string | null;
    section?: string | number | null;
    semesterNumber?: number | string | null;
    semester?: number | string | null;
    isArchived?: boolean;
    weeklyClassSchedule?: RawScheduleSessionInput[] | string | null;
    members?: Array<{
      role?: string;
      name?: string | null;
      user?: { name?: string | null } | null;
    }>;
    classNotices?: RawClassNoticeInput[];
  } | null;
}

export const normalizeWeekday = (
  raw?: string | null,
): CanonicalWeekday | null => {
  if (!raw || typeof raw !== "string") return null;
  return WEEKDAY_BY_LOWER.get(raw.trim().toLowerCase()) ?? null;
};

export const formatLocalDateYmd = (date: Date): string => {
  const p = getDhakaDateParts(date);
  const month = String(p.month).padStart(2, "0");
  const day = String(p.day).padStart(2, "0");
  return `${p.year}-${month}-${day}`;
};

export const parseLocalOrIsoDate = (
  value: string | Date | null | undefined,
): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }
  const trimmed = String(value).trim();
  if (!trimmed) return null;

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const dhakaNoon = new Date(Date.UTC(year, month - 1, day, 6, 0, 0));
    if (
      dhakaNoon.getUTCFullYear() !== year ||
      dhakaNoon.getUTCMonth() !== month - 1 ||
      dhakaNoon.getUTCDate() !== day
    ) {
      return null;
    }
    return dhakaNoon;
  }

  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
};

export const resolveUpcomingDateForWeekday = (
  dayName: string,
  now: Date = new Date(),
): Date => {
  const normalized = normalizeWeekday(dayName);
  const targetIdx = normalized ? DAYS_ORDER.indexOf(normalized) : -1;
  const p = getDhakaDateParts(now);
  const delta = targetIdx >= 0 ? (targetIdx - p.weekdayIndex + 7) % 7 : 0;
  return new Date(Date.UTC(p.year, p.month - 1, p.day + delta, 6, 0, 0));
};

const IPV4_LITERAL_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  const ipv4Match = host.match(IPV4_LITERAL_REGEX);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some((n) => n > 255)) return true;
    const [a, b] = octets;
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }

  return false;
}

export const MAX_HUB_MEET_URL_LENGTH = 500;

export const normalizeSafeMeetUrl = (rawUrl?: string | null): string | null => {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > MAX_HUB_MEET_URL_LENGTH) return null;

  const hasExplicitScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    if (isPrivateOrLoopbackHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
};

export const getScheduleRoomLabel = (
  room?: string | null,
  notice?: Pick<ClassNoticeSummary, "type" | "newRoom"> | null,
): string => {
  const candidate =
    notice?.type === "ROOM_CHANGE" && notice.newRoom ? notice.newRoom : room;
  const trimmed = candidate?.trim();
  if (!trimmed || trimmed.toUpperCase() === "TBA") {
    return "Room TBA";
  }
  return /^room\b/i.test(trimmed) ? trimmed : `Room ${trimmed}`;
};

export const parseTimeToMinutes = (timeStr?: string): number | null => {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;

  let h = Number(match[1]);
  const m = Number(match[2]);
  if (m < 0 || m > 59) return null;

  const modifier = match[3]?.toUpperCase();
  if (modifier) {
    if (h < 1 || h > 12) return null;
    if (modifier === "AM" && h === 12) h = 0;
    else if (modifier === "PM" && h !== 12) h += 12;
  } else if (h < 0 || h > 23) {
    return null;
  }

  return h * 60 + m;
};

export const timeToMinutes = (timeStr: string): number =>
  parseTimeToMinutes(timeStr) ?? 0;

export const formatMinutes12h = (minutes: number): string => {
  const clamped = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
};

export const normalizeScheduleStartTime = (
  raw?: string | null,
): string | null => {
  const min = parseTimeToMinutes(raw ?? undefined);
  return min === null ? null : formatMinutes12h(min);
};

export const formatDateTo12hTime = (date: Date): string => {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return "10:00 AM";
  }
  return formatMinutes12h(date.getHours() * 60 + date.getMinutes());
};

export const parseScheduleTimeToDate = (timeStr?: string): Date => {
  const d = new Date();
  d.setSeconds(0, 0);
  const parsedMinutes = parseTimeToMinutes(timeStr);
  if (parsedMinutes === null) {
    d.setHours(10, 0);
    return d;
  }
  d.setHours(Math.floor(parsedMinutes / 60), parsedMinutes % 60);
  return d;
};

export const validateScheduleTimeRanges = (
  slots: ReadonlyArray<{
    day?: string;
    startTime: Date | string;
    endTime: Date | string;
  }>,
): { ok: true } | { ok: false; index: number; message: string } => {
  const toMinutes = (val: Date | string): number | null => {
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return null;
      return val.getHours() * 60 + val.getMinutes();
    }
    return parseTimeToMinutes(val);
  };

  for (let i = 0; i < slots.length; i++) {
    const startMin = toMinutes(slots[i].startTime);
    const endMin = toMinutes(slots[i].endTime);
    if (startMin === null || endMin === null) {
      return {
        ok: false,
        index: i,
        message: `Class #${i + 1} has an invalid start or end time.`,
      };
    }
    if (endMin <= startMin) {
      return {
        ok: false,
        index: i,
        message: `Class #${i + 1} end time must be after start time.`,
      };
    }
  }

  return { ok: true };
};

export const formatTimeDisplay = (timeStr?: string): string => {
  if (!timeStr) return "TBA";
  const parsed = parseTimeToMinutes(timeStr);
  return parsed === null ? timeStr.trim() : formatMinutes12h(parsed);
};

export const parseNoticeTimeRange = (
  rawTime?: string | null,
): {
  startText: string;
  endText?: string;
  startMin: number;
  endMin?: number;
} | null => {
  const clean = rawTime?.replace(/^Now\s*/i, "").trim();
  if (!clean) return null;

  const parts = clean
    .split(/\s*[–—-]\s*/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const startMin = parseTimeToMinutes(parts[0]);
    const endMin = parseTimeToMinutes(parts[1]);
    if (startMin !== null && endMin !== null && endMin > startMin) {
      return { startText: parts[0], endText: parts[1], startMin, endMin };
    }
  }

  if (parts.length >= 1) {
    const startMin = parseTimeToMinutes(parts[0]);
    if (startMin !== null) {
      return { startText: parts[0], startMin };
    }
  }

  return null;
};

export const calculateDuration = (
  startTime: string,
  endTime: string,
): string | null => {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);
  if (startMin === null || endMin === null || endMin <= startMin) return null;
  const diffMin = endMin - startMin;
  const hours = Math.floor(diffMin / 60);
  const minutes = diffMin % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return minutes > 0 ? `${minutes}m` : null;
};

export const getEffectiveClassTimes = (
  item: ClassRoutineItem,
): { startTime: string; endTime: string } => {
  if (item.activeNotice?.type === "TIME_CHANGE") {
    const parsed = parseNoticeTimeRange(item.activeNotice.newTime);
    if (parsed?.endText) {
      return { startTime: parsed.startText, endTime: parsed.endText };
    }
  }
  return { startTime: item.startTime, endTime: item.endTime };
};

export const getEffectiveSessionWindow = (cls: ClassRoutineItem) => {
  const baseStart = parseTimeToMinutes(cls.startTime);
  const baseEnd = parseTimeToMinutes(cls.endTime);

  if (cls.activeNotice?.type === "TIME_CHANGE") {
    const parsed = parseNoticeTimeRange(cls.activeNotice.newTime);
    if (parsed) {
      if (parsed.endMin !== undefined) {
        return { startMin: parsed.startMin, endMin: parsed.endMin };
      }
      const duration =
        baseStart !== null && baseEnd !== null && baseEnd > baseStart
          ? baseEnd - baseStart
          : 90;
      return {
        startMin: parsed.startMin,
        endMin: Math.min(1439, parsed.startMin + duration),
      };
    }
  }

  return { startMin: baseStart, endMin: baseEnd };
};

export const calculateClassInterval = (
  prevItem: ClassRoutineItem,
  nextItem: ClassRoutineItem,
): ClassIntervalInfo | null => {
  const prevWindow = getEffectiveSessionWindow(prevItem);
  const nextWindow = getEffectiveSessionWindow(nextItem);

  const prevEndMin = prevWindow.endMin;
  const nextStartMin = nextWindow.startMin;

  if (prevEndMin === null || nextStartMin === null) return null;

  const diffMinutes = nextStartMin - prevEndMin;
  const timeSpan = `${formatMinutes12h(prevEndMin)} → ${formatMinutes12h(nextStartMin)}`;

  if (diffMinutes === 0) {
    return {
      diffMinutes: 0,
      label: "Back-to-back",
      timeSpan,
      isBackToBack: true,
      isOverlap: false,
    };
  }

  if (diffMinutes < 0) {
    return {
      diffMinutes,
      label: `Overlap (${Math.abs(diffMinutes)}m)`,
      timeSpan,
      isBackToBack: false,
      isOverlap: true,
    };
  }

  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  const label =
    hours > 0 && minutes > 0
      ? `${hours}h ${minutes}m break`
      : hours > 0
        ? `${hours}h break`
        : `${minutes} min break`;

  return {
    diffMinutes,
    label,
    timeSpan,
    isBackToBack: false,
    isOverlap: false,
  };
};

export const isSameCalendarDay = (a: Date, b: Date): boolean => {
  const da = getDhakaDateParts(a);
  const db = getDhakaDateParts(b);
  return da.year === db.year && da.month === db.month && da.day === db.day;
};

export const isClassNoticeEffective = (
  effectiveDateValue: string | Date | null | undefined,
  targetDate: Date = new Date(),
  now: Date = targetDate,
): boolean => {
  if (!effectiveDateValue) return true;
  const noticeDate = parseLocalOrIsoDate(effectiveDateValue);
  if (!noticeDate) return false;

  if (isSameCalendarDay(noticeDate, targetDate)) {
    return true;
  }

  if (isSameCalendarDay(targetDate, now)) {
    const diffHours =
      (now.getTime() - noticeDate.getTime()) / (1000 * 60 * 60);
    return diffHours >= 0 && diffHours <= 24;
  }

  return false;
};

const isNowWithinTimeWindow = (
  day: string,
  startMin: number | null,
  endMin: number | null,
  now: Date,
): boolean => {
  const normalizedDay = normalizeWeekday(day);
  const p = getDhakaDateParts(now);
  if (!normalizedDay || normalizedDay !== p.weekday) return false;
  if (startMin === null || endMin === null || endMin <= startMin) return false;

  return p.minutesOfDay >= startMin && p.minutesOfDay < endMin;
};

export const isClassLiveNow = (
  day: string,
  startTime: string,
  endTime: string,
  now: Date = new Date(),
): boolean =>
  isNowWithinTimeWindow(
    day,
    parseTimeToMinutes(startTime),
    parseTimeToMinutes(endTime),
    now,
  );

export const isRoutineItemLiveNow = (
  item: ClassRoutineItem,
  now: Date = new Date(),
): boolean => {
  if (item.activeNotice?.type === "CANCELLED") return false;
  const { startMin, endMin } = getEffectiveSessionWindow(item);
  return isNowWithinTimeWindow(item.day, startMin, endMin, now);
};

export const getCurrentWeekDays = (
  classesCountByDay: Map<string, number>,
  now: Date = new Date(),
): RoutineDayFilterItem[] => {
  const p = getDhakaDateParts(now);

  return Array.from({ length: 7 }, (_, offset) => {
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offset, 6, 0, 0));
    const dp = getDhakaDateParts(d);
    const dayName = dp.weekday;
    const count = classesCountByDay.get(dayName) || 0;

    return {
      dayName,
      abbrev: DAY_ABBREVIATIONS[dayName] || dayName.substring(0, 3),
      dateNumber: dp.day,
      dateFormatted: formatDhakaShortDate(d),
      isToday: offset === 0,
      hasClasses: count > 0,
      classCount: count,
    };
  });
};

const parseRawScheduleArray = (
  raw: RawScheduleSessionInput[] | string | null | undefined,
): RawScheduleSessionInput[] => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RawScheduleSessionInput[]) : [];
  } catch {
    return [];
  }
};

const sortByEffectiveStart = (items: ClassRoutineItem[]): ClassRoutineItem[] =>
  items
    .map((item) => ({
      item,
      sortKey: getEffectiveSessionWindow(item).startMin ?? item.sortValue,
    }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(({ item }) => item);

export const parseWeeklySchedule = (
  myHubs: RawHubMembershipInput[] | null | undefined,
  now: Date = new Date(),
): {
  allClasses: ClassRoutineItem[];
  scheduleSections: DayScheduleSection[];
  todayStats: TodayStats;
} => {
  const rawList: ClassRoutineItem[] = [];
  const seenIds = new Map<string, number>();

  for (const membership of myHubs ?? []) {
    const hub = membership?.hub;
    if (!hub || hub.isArchived) continue;

    const teacherMember =
      hub.members?.find((m) => m.role === "TEACHER") ||
      hub.members?.find((m) => m.user?.name) ||
      hub.members?.[0];
    const hubTeacherName =
      teacherMember?.user?.name || teacherMember?.name || undefined;
    const hubSection =
      hub.section != null && String(hub.section).trim()
        ? String(hub.section).trim()
        : undefined;
    const hubSemester = hub.semesterNumber ?? hub.semester ?? undefined;

    for (const session of parseRawScheduleArray(hub.weeklyClassSchedule)) {
      const normalizedDay = normalizeWeekday(session?.day);
      const startTime = session?.startTime?.trim();
      if (!normalizedDay || !startTime) continue;

      const endTime = session.endTime?.trim() || "";
      const startMin = timeToMinutes(startTime);
      const duration = calculateDuration(startTime, endTime);
      const sessionTeacher =
        session.teacherName || session.instructor || session.teacher || undefined;
      const sessionSection =
        session.section != null && String(session.section).trim()
          ? String(session.section).trim()
          : undefined;
      const sessionSemester =
        session.semesterNumber ?? session.semester ?? hubSemester ?? undefined;

      const targetDateForDay = resolveUpcomingDateForWeekday(normalizedDay, now);
      const dayNotices = Array.isArray(hub.classNotices)
        ? hub.classNotices.filter((n) => {
            if (!n.isActive) return false;
            if (normalizeWeekday(n.targetDay) !== normalizedDay) return false;
            return isClassNoticeEffective(n.effectiveDate, targetDateForDay, now);
          })
        : [];
      const normalizedSlotStart = normalizeScheduleStartTime(startTime);
      const activeNotice =
        (normalizedSlotStart
          ? dayNotices.find(
              (n) =>
                normalizeScheduleStartTime(n.targetStartTime) ===
                normalizedSlotStart,
            )
          : undefined) ?? dayNotices.find((n) => !n.targetStartTime?.trim());

      const mappedNotice: ClassNoticeSummary | undefined = activeNotice
        ? {
            id: activeNotice.id,
            hubId: activeNotice.hubId || hub.id,
            authorId: activeNotice.authorId,
            authorName: activeNotice.author?.name ?? undefined,
            authorRole: activeNotice.author?.role ?? undefined,
            type: activeNotice.type,
            message: activeNotice.message,
            targetDay: normalizedDay,
            targetStartTime: activeNotice.targetStartTime ?? null,
            effectiveDate: String(activeNotice.effectiveDate),
            newRoom: activeNotice.newRoom,
            newTime: activeNotice.newTime,
            meetUrl: activeNotice.meetUrl,
            isActive: activeNotice.isActive,
            createdAt: String(activeNotice.createdAt),
          }
        : undefined;

      const baseId = `${hub.id}-${normalizedDay}-${startTime}`;
      const occurrence = (seenIds.get(baseId) ?? 0) + 1;
      seenIds.set(baseId, occurrence);
      const uniqueId = occurrence === 1 ? baseId : `${baseId}-${occurrence}`;

      rawList.push({
        id: uniqueId,
        hubId: hub.id,
        courseCode: hub.courseCode || "COURSE",
        courseName: hub.courseName || "Untitled Course",
        day: normalizedDay,
        startTime,
        endTime,
        room: session.room?.trim() || "TBA",
        duration,
        sortValue: startMin,
        teacherName: sessionTeacher || hubTeacherName,
        section: sessionSection || hubSection,
        semester: sessionSemester,
        userRole: membership.role,
        activeNotice: mappedNotice,
      });
    }
  }

  const allClasses = sortByEffectiveStart(rawList);
  const scheduleSections: DayScheduleSection[] = DAYS_ORDER.map((day) => ({
    title: day,
    data: allClasses.filter((c) => c.day === day),
  })).filter((group) => group.data.length > 0);

  const nowParts = getDhakaDateParts(now);
  const currentWeekday = nowParts.weekday;
  const formattedDate = formatDhakaShortDate(now);
  const currentMinutes = nowParts.minutesOfDay;

  const classesToday = allClasses.filter((c) => c.day === currentWeekday);
  const activeClassesToday = classesToday.filter(
    (c) => c.activeNotice?.type !== "CANCELLED",
  );

  const liveClass = activeClassesToday.find((c) => {
    const { startMin, endMin } = getEffectiveSessionWindow(c);
    return (
      startMin !== null &&
      endMin !== null &&
      endMin > startMin &&
      currentMinutes >= startMin &&
      currentMinutes < endMin
    );
  });

  const liveWindow = liveClass ? getEffectiveSessionWindow(liveClass) : null;
  const searchAfterMin = liveWindow?.endMin ?? currentMinutes;
  const nextClass = activeClassesToday.find((c) => {
    const { startMin } = getEffectiveSessionWindow(c);
    return startMin !== null && startMin > searchAfterMin;
  });

  return {
    allClasses,
    scheduleSections,
    todayStats: {
      weekday: currentWeekday,
      dateFormatted: formattedDate,
      totalClassesToday: classesToday.length,
      activeClassesCountToday: activeClassesToday.length,
      liveClass,
      nextClass,
    },
  };
};

export const buildTodaySummaryCopy = (todayStats: TodayStats) => {
  const allCancelledToday =
    todayStats.totalClassesToday > 0 && todayStats.activeClassesCountToday === 0;

  let title: string;
  if (todayStats.totalClassesToday === 0) {
    title = "No classes scheduled today";
  } else if (allCancelledToday) {
    title =
      todayStats.totalClassesToday === 1
        ? "1 class cancelled today"
        : `${todayStats.totalClassesToday} classes cancelled today`;
  } else {
    title =
      todayStats.activeClassesCountToday === 1
        ? "1 class scheduled today"
        : `${todayStats.activeClassesCountToday} classes scheduled today`;
  }

  let subtitle: string;
  if (todayStats.liveClass) {
    const liveRoom = getScheduleRoomLabel(
      todayStats.liveClass.room,
      todayStats.liveClass.activeNotice,
    );
    subtitle = `Live now: ${todayStats.liveClass.courseCode} (${liveRoom})`;
  } else if (todayStats.nextClass) {
    const nextStart = formatTimeDisplay(
      getEffectiveClassTimes(todayStats.nextClass).startTime,
    );
    subtitle = `Next: ${nextStart} · ${todayStats.nextClass.courseCode}`;
  } else if (todayStats.totalClassesToday === 0) {
    subtitle = "Free day · Enjoy your time off";
  } else if (allCancelledToday) {
    subtitle = "All scheduled sessions cancelled today";
  } else {
    subtitle = "All sessions completed for today";
  }

  let badgeLabel: string;
  if (todayStats.liveClass) {
    badgeLabel = "LIVE";
  } else if (allCancelledToday) {
    badgeLabel = "Cancelled";
  } else if (todayStats.totalClassesToday === 0) {
    badgeLabel = "Free Day";
  } else {
    badgeLabel = `${todayStats.activeClassesCountToday} ${
      todayStats.activeClassesCountToday === 1 ? "Class" : "Classes"
    }`;
  }

  return { allCancelledToday, title, subtitle, badgeLabel };
};

export const CLASS_NOTICE_LIMITS = {
  messageMax: 500,
  newRoomMax: 60,
  newTimeMax: 60,
  meetUrlMax: 500,
} as const;

export const clampMinuteOfDay = (minute: number): number =>
  Math.max(0, Math.min(1439, Math.round(minute)));

export const minutesToTodayDate = (minutes: number, base = new Date()): Date => {
  const clamped = clampMinuteOfDay(minutes);
  const d = new Date(base);
  d.setHours(Math.floor(clamped / 60), clamped % 60, 0, 0);
  return d;
};

export const dateToMinutesOfDay = (date: Date): number =>
  clampMinuteOfDay(date.getHours() * 60 + date.getMinutes());

export const buildCanonicalTimeRange = (
  startMin: number,
  endMin: number,
): string => `${formatMinutes12h(startMin)} - ${formatMinutes12h(endMin)}`;

export const buildDisplayTimeRange = (
  startMin: number,
  endMin: number,
): string => `${formatMinutes12h(startMin)} – ${formatMinutes12h(endMin)}`;

export const resolveOriginalSessionMinutes = (
  startTime?: string,
  endTime?: string,
  fallbackDuration = 80,
): { startMin: number; endMin: number; durationMin: number } => {
  const parsedStart = parseTimeToMinutes(startTime);
  const parsedEnd = parseTimeToMinutes(endTime);
  if (parsedStart !== null && parsedEnd !== null && parsedEnd > parsedStart) {
    return {
      startMin: parsedStart,
      endMin: parsedEnd,
      durationMin: parsedEnd - parsedStart,
    };
  }
  const safeStart = parsedStart ?? 9 * 60;
  const safeEnd = clampMinuteOfDay(safeStart + fallbackDuration);
  return {
    startMin: safeStart,
    endMin: Math.max(safeStart + 1, safeEnd),
    durationMin: Math.max(1, safeEnd - safeStart),
  };
};

export const parseMinutesRangeFromNotice = (
  existingTime?: string | null,
  origStartMin = 9 * 60,
  origEndMin = 10 * 60 + 20,
  durationMin = 80,
): { startMin: number; endMin: number } => {
  const parsed = parseNoticeTimeRange(existingTime);
  if (!parsed) {
    return { startMin: origStartMin, endMin: origEndMin };
  }
  if (parsed.endMin !== undefined) {
    return { startMin: parsed.startMin, endMin: parsed.endMin };
  }
  const nextEnd = Math.min(1439, parsed.startMin + Math.max(15, durationMin));
  if (nextEnd > parsed.startMin) {
    return { startMin: parsed.startMin, endMin: nextEnd };
  }
  return { startMin: origStartMin, endMin: origEndMin };
};

export const shiftSameDayMinutes = (
  startMin: number,
  endMin: number,
  offsetMin: number,
): { startMin: number; endMin: number } => {
  const span = Math.max(15, endMin - startMin);
  const maxStart = Math.max(0, 1439 - span);
  const nextStart = Math.max(0, Math.min(maxStart, startMin + offsetMin));
  const nextEnd = Math.min(1439, nextStart + span);
  return {
    startMin: Math.min(nextStart, nextEnd - 1),
    endMin: nextEnd,
  };
};

export const updateStartMinuteSameDay = (
  nextStartMin: number,
  currentEndMin: number,
  durationMin: number,
): { startMin: number; endMin: number } => {
  const clampedStart = Math.max(0, Math.min(1438, Math.round(nextStartMin)));
  const safeDuration = Math.max(15, durationMin);
  const nextEnd =
    clampedStart >= currentEndMin
      ? Math.min(1439, clampedStart + safeDuration)
      : currentEndMin;
  return { startMin: clampedStart, endMin: nextEnd };
};

export const updateEndMinuteSameDay = (
  currentStartMin: number,
  nextEndMin: number,
  durationMin: number,
): { startMin: number; endMin: number } => {
  const clampedEnd = Math.max(1, Math.min(1439, Math.round(nextEndMin)));
  const safeDuration = Math.max(15, durationMin);
  const nextStart =
    clampedEnd <= currentStartMin
      ? Math.max(0, clampedEnd - safeDuration)
      : currentStartMin;
  return { startMin: nextStart, endMin: clampedEnd };
};

export interface ClassNoticePayloadDraft {
  type: ClassNoticeType;
  message?: string;
  targetDay: string;
  targetStartTime?: string;
  effectiveDate: string;
  newRoom?: string;
  newTime?: string;
  meetUrl?: string;
}

export type ClassNoticeSubmissionBuildResult =
  | { ok: true; payload: ClassNoticePayloadDraft }
  | { ok: false; title: string; message: string };

export const buildClassNoticeSubmission = (params: {
  selectedType: ClassNoticeType;
  day: string;
  startTime?: string;
  message: string;
  newRoom: string;
  reschedStartMin: number;
  reschedEndMin: number;
  meetUrl: string;
  now?: Date;
}): ClassNoticeSubmissionBuildResult => {
  const targetDay = normalizeWeekday(params.day);
  if (!targetDay) {
    return {
      ok: false,
      title: "Invalid Class Day",
      message: "Could not determine the weekday for this class slot.",
    };
  }

  const trimmedMessage = params.message.trim();
  if (trimmedMessage.length > CLASS_NOTICE_LIMITS.messageMax) {
    return {
      ok: false,
      title: "Message Too Long",
      message: `Notice message cannot exceed ${CLASS_NOTICE_LIMITS.messageMax} characters.`,
    };
  }

  const trimmedRoom = params.newRoom.trim();
  if (params.selectedType === "ROOM_CHANGE") {
    if (!trimmedRoom) {
      return {
        ok: false,
        title: "Room Required",
        message: "Please specify the new room number.",
      };
    }
    if (trimmedRoom.length > CLASS_NOTICE_LIMITS.newRoomMax) {
      return {
        ok: false,
        title: "Room Too Long",
        message: `Room name cannot exceed ${CLASS_NOTICE_LIMITS.newRoomMax} characters.`,
      };
    }
  }

  let normalizedTime: string | undefined;
  if (params.selectedType === "TIME_CHANGE") {
    if (params.reschedEndMin <= params.reschedStartMin) {
      return {
        ok: false,
        title: "Invalid Time Range",
        message: "End time must be after start time on the same day.",
      };
    }
    normalizedTime = buildCanonicalTimeRange(
      params.reschedStartMin,
      params.reschedEndMin,
    );
  }

  let normalizedMeetUrl: string | undefined;
  if (params.selectedType === "ONLINE_CLASS" && params.meetUrl.trim()) {
    const safe = normalizeSafeMeetUrl(params.meetUrl);
    if (!safe) {
      return {
        ok: false,
        title: "Invalid Meeting URL",
        message: "Please enter a valid http:// or https:// class link.",
      };
    }
    normalizedMeetUrl = safe;
  }

  const targetDate = resolveUpcomingDateForWeekday(
    targetDay,
    params.now ?? new Date(),
  );
  const targetStartTime = params.startTime
    ? (normalizeScheduleStartTime(params.startTime) ?? undefined)
    : undefined;

  return {
    ok: true,
    payload: {
      type: params.selectedType,
      message: trimmedMessage || undefined,
      targetDay,
      targetStartTime,
      effectiveDate: formatLocalDateYmd(targetDate),
      newRoom: params.selectedType === "ROOM_CHANGE" ? trimmedRoom : undefined,
      newTime: params.selectedType === "TIME_CHANGE" ? normalizedTime : undefined,
      meetUrl:
        params.selectedType === "ONLINE_CLASS" ? normalizedMeetUrl : undefined,
    },
  };
};

export const extractClassNoticeErrorMessage = (
  err: unknown,
  fallback: string,
): string => {
  if (err && typeof err === "object") {
    const maybeErr = err as {
      response?: { data?: { message?: unknown } };
      message?: unknown;
    };
    const apiMsg = maybeErr.response?.data?.message;
    if (typeof apiMsg === "string" && apiMsg.trim().length > 0) {
      return apiMsg.trim();
    }
    if (
      typeof maybeErr.message === "string" &&
      maybeErr.message.trim().length > 0
    ) {
      return maybeErr.message.trim();
    }
  }
  return fallback;
};
