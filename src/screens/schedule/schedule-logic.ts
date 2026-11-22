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

export const normalizeWeekday = (
  raw?: string | null,
): CanonicalWeekday | null => {
  if (!raw || typeof raw !== "string") return null;
  return WEEKDAY_BY_LOWER.get(raw.trim().toLowerCase()) ?? null;
};

export const formatLocalDateYmd = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
    const localNoon = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (
      localNoon.getFullYear() !== year ||
      localNoon.getMonth() !== month - 1 ||
      localNoon.getDate() !== day
    ) {
      return null;
    }
    return localNoon;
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
  const delta = targetIdx >= 0 ? (targetIdx - now.getDay() + 7) % 7 : 0;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta, 12, 0, 0, 0);
};

export const normalizeSafeMeetUrl = (rawUrl?: string | null): string | null => {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return null;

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

/**
 * Parses a time string into minutes since midnight (`0..1439`), returning `null`
 * when the string is missing or unparseable (distinguishing invalid input from `00:00`).
 */
export const parseTimeToMinutes = (timeStr?: string): number | null => {
  if (!timeStr) return null;
  try {
    const trimmed = timeStr.trim();
    const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!match) return null;

    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    if (isNaN(h) || isNaN(m) || m < 0 || m > 59) return null;

    const modifier = match[3]?.toUpperCase();
    if (modifier) {
      if (h < 1 || h > 12) return null;
      if (modifier === "AM" && h === 12) h = 0;
      if (modifier === "PM" && h !== 12) h += 12;
    } else if (h < 0 || h > 23) {
      return null;
    }

    return h * 60 + m;
  } catch {
    return null;
  }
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

export const formatTimeDisplay = (timeStr?: string): string => {
  if (!timeStr) return "TBA";
  const trimmed = timeStr.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return trimmed;

  const h = parseInt(match[1], 10);
  const m = match[2];
  const mod = match[3]?.toUpperCase();

  if (mod) {
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const paddedH = hour12 < 10 ? `0${hour12}` : `${hour12}`;
    return `${paddedH}:${m} ${mod}`;
  }

  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  const paddedH = hour12 < 10 ? `0${hour12}` : `${hour12}`;
  return `${paddedH}:${m} ${period}`;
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
  if (hours > 0 && minutes > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return null;
};

export const getEffectiveClassTimes = (
  item: ClassRoutineItem,
): { startTime: string; endTime: string } => {
  if (item.activeNotice?.type === "TIME_CHANGE" && item.activeNotice.newTime) {
    const clean = item.activeNotice.newTime.replace(/^Now\s*/i, "").trim();
    const parts = clean.split(/\s*[–—-]\s*/);
    if (parts.length === 2) {
      const s = parts[0].trim();
      const e = parts[1].trim();
      if (s && e) {
        return { startTime: s, endTime: e };
      }
    }
  }
  return { startTime: item.startTime, endTime: item.endTime };
};

export const getEffectiveSessionWindow = (cls: ClassRoutineItem) => {
  const effective = getEffectiveClassTimes(cls);
  const baseStart = parseTimeToMinutes(cls.startTime);
  const baseEnd = parseTimeToMinutes(cls.endTime);

  if (
    cls.activeNotice?.type === "TIME_CHANGE" &&
    cls.activeNotice.newTime
  ) {
    const rangeStart = parseTimeToMinutes(effective.startTime);
    const rangeEnd = parseTimeToMinutes(effective.endTime);
    if (
      (effective.startTime !== cls.startTime ||
        effective.endTime !== cls.endTime) &&
      rangeStart !== null &&
      rangeEnd !== null &&
      rangeEnd > rangeStart
    ) {
      return { startMin: rangeStart, endMin: rangeEnd };
    }

    const shiftedStart = parseTimeToMinutes(cls.activeNotice.newTime);
    if (shiftedStart !== null) {
      const duration =
        baseStart !== null && baseEnd !== null && baseEnd > baseStart
          ? baseEnd - baseStart
          : 90;
      return {
        startMin: shiftedStart,
        endMin: Math.min(1439, shiftedStart + duration),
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
    const overlap = Math.abs(diffMinutes);
    return {
      diffMinutes,
      label: `Overlap (${overlap}m)`,
      timeSpan,
      isBackToBack: false,
      isOverlap: true,
    };
  }

  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;

  let label = "";
  if (hours > 0 && minutes > 0) {
    label = `${hours}h ${minutes}m break`;
  } else if (hours > 0) {
    label = `${hours}h break`;
  } else {
    label = `${minutes} min break`;
  }

  return {
    diffMinutes,
    label,
    timeSpan,
    isBackToBack: false,
    isOverlap: false,
  };
};

export const isSameCalendarDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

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

export const isClassLiveNow = (
  day: string,
  startTime: string,
  endTime: string,
  now: Date = new Date(),
): boolean => {
  const normalizedDay = normalizeWeekday(day);
  const currentWeekday = now.toLocaleDateString("en-US", { weekday: "long" });
  if (!normalizedDay || normalizedDay !== currentWeekday) return false;

  const currentMin = now.getHours() * 60 + now.getMinutes();
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);

  if (startMin === null || endMin === null || endMin <= startMin) return false;
  return currentMin >= startMin && currentMin < endMin;
};

export const isRoutineItemLiveNow = (
  item: ClassRoutineItem,
  now: Date = new Date(),
): boolean => {
  if (item.activeNotice?.type === "CANCELLED") return false;
  const normalizedDay = normalizeWeekday(item.day);
  const currentWeekday = now.toLocaleDateString("en-US", { weekday: "long" });
  if (!normalizedDay || normalizedDay !== currentWeekday) return false;

  const { startMin, endMin } = getEffectiveSessionWindow(item);
  if (startMin === null || endMin === null || endMin <= startMin) return false;

  const currentMin = now.getHours() * 60 + now.getMinutes();
  return currentMin >= startMin && currentMin < endMin;
};

export const getCurrentWeekDays = (
  classesCountByDay: Map<string, number>,
  now: Date = new Date(),
): RoutineDayFilterItem[] => {
  const currentDayIndex = now.getDay();
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - currentDayIndex);

  return DAYS_ORDER.map((dayName, idx) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + idx);
    const isToday = isSameCalendarDay(d, now);
    const count = classesCountByDay.get(dayName) || 0;

    return {
      dayName,
      abbrev: DAY_ABBREVIATIONS[dayName] || dayName.substring(0, 3),
      dateNumber: d.getDate(),
      dateFormatted: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      isToday,
      hasClasses: count > 0,
      classCount: count,
    };
  });
};

const getEffectiveSortValue = (item: ClassRoutineItem): number =>
  getEffectiveSessionWindow(item).startMin ?? item.sortValue;

export const parseWeeklySchedule = (
  myHubs: any[] | null | undefined,
  now: Date = new Date(),
): {
  allClasses: ClassRoutineItem[];
  scheduleSections: DayScheduleSection[];
  todayStats: TodayStats;
} => {
  const list: ClassRoutineItem[] = [];
  const seenIds = new Map<string, number>();

  if (myHubs && Array.isArray(myHubs)) {
    myHubs.forEach((membership: any) => {
      const hub = membership?.hub;
      if (!hub || hub.isArchived) return;

      const teacherMember =
        hub.members?.find((m: any) => m.role === "TEACHER") ||
        hub.members?.find((m: any) => m.user?.name) ||
        hub.members?.[0];
      const hubTeacherName =
        teacherMember?.user?.name || teacherMember?.name || undefined;
      const hubSection = hub.section ? String(hub.section).trim() : undefined;
      const hubSemester = hub.semesterNumber ?? hub.semester ?? undefined;

      let scheduleArray = hub.weeklyClassSchedule;
      if (typeof scheduleArray === "string") {
        try {
          scheduleArray = JSON.parse(scheduleArray);
        } catch {
          scheduleArray = [];
        }
      }

      if (Array.isArray(scheduleArray)) {
        scheduleArray.forEach((session: any) => {
          const normalizedDay = normalizeWeekday(session?.day);
          if (!normalizedDay || !session?.startTime) return;

          const startMin = timeToMinutes(session.startTime);
          const duration = calculateDuration(
            session.startTime,
            session.endTime || "",
          );

          const sessionTeacher =
            session.teacherName || session.instructor || session.teacher;
          const sessionSection = session.section
            ? String(session.section).trim()
            : undefined;
          const sessionSemester =
            session.semesterNumber ?? session.semester ?? hubSemester;

          const targetDateForDay = resolveUpcomingDateForWeekday(
            normalizedDay,
            now,
          );

          const activeNotice = Array.isArray(hub.classNotices)
            ? hub.classNotices.find((n: any) => {
                if (!n.isActive) return false;
                if (normalizeWeekday(n.targetDay) !== normalizedDay) {
                  return false;
                }
                return isClassNoticeEffective(
                  n.effectiveDate,
                  targetDateForDay,
                  now,
                );
              })
            : undefined;

          const mappedNotice: ClassNoticeSummary | undefined = activeNotice
            ? {
                id: activeNotice.id,
                hubId: activeNotice.hubId || hub.id,
                authorId: activeNotice.authorId,
                authorName: activeNotice.author?.name,
                authorRole: activeNotice.author?.role,
                type: activeNotice.type,
                message: activeNotice.message,
                targetDay: normalizedDay,
                effectiveDate: String(activeNotice.effectiveDate),
                newRoom: activeNotice.newRoom,
                newTime: activeNotice.newTime,
                meetUrl: activeNotice.meetUrl,
                isActive: activeNotice.isActive,
                createdAt: String(activeNotice.createdAt),
              }
            : undefined;

          const baseId = `${hub.id}-${normalizedDay}-${session.startTime}`;
          const occurrence = (seenIds.get(baseId) ?? 0) + 1;
          seenIds.set(baseId, occurrence);
          const uniqueId =
            occurrence === 1 ? baseId : `${baseId}-${occurrence}`;

          list.push({
            id: uniqueId,
            hubId: hub.id,
            courseCode: hub.courseCode || "COURSE",
            courseName: hub.courseName || "Untitled Course",
            day: normalizedDay,
            startTime: session.startTime,
            endTime: session.endTime || "",
            room: session.room?.trim() || "TBA",
            duration,
            sortValue: startMin,
            teacherName: sessionTeacher || hubTeacherName,
            section: sessionSection || hubSection,
            semester: sessionSemester,
            userRole: membership.role,
            activeNotice: mappedNotice,
          });
        });
      }
    });
  }

  list.sort((a, b) => getEffectiveSortValue(a) - getEffectiveSortValue(b));

  const grouped: DayScheduleSection[] = DAYS_ORDER.map((day) => {
    const classesForDay = list
      .filter((c) => c.day === day)
      .sort((a, b) => getEffectiveSortValue(a) - getEffectiveSortValue(b));

    return {
      title: day,
      data: classesForDay,
    };
  }).filter((group) => group.data.length > 0);

  const currentWeekday = now.toLocaleDateString("en-US", { weekday: "long" });
  const formattedDate = now.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const classesToday = list
    .filter((c) => c.day === currentWeekday)
    .sort((a, b) => getEffectiveSortValue(a) - getEffectiveSortValue(b));

  const activeClassesToday = classesToday.filter(
    (c) => c.activeNotice?.type !== "CANCELLED",
  );

  const liveClass = activeClassesToday.find((c) => {
    const { startMin, endMin } = getEffectiveSessionWindow(c);
    if (startMin === null || endMin === null || endMin <= startMin) {
      return false;
    }
    return currentMinutes >= startMin && currentMinutes < endMin;
  });

  const liveWindow = liveClass ? getEffectiveSessionWindow(liveClass) : null;
  const searchAfterMin =
    liveWindow && liveWindow.endMin !== null
      ? liveWindow.endMin
      : currentMinutes;

  const nextClass = activeClassesToday.find((c) => {
    const { startMin } = getEffectiveSessionWindow(c);
    return startMin !== null && startMin > searchAfterMin;
  });

  return {
    allClasses: list,
    scheduleSections: grouped,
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

export const CLASS_NOTICE_LIMITS = {
  messageMax: 500,
  newRoomMax: 60,
  newTimeMax: 60,
  meetUrlMax: 500,
} as const;

export const clampMinuteOfDay = (minute: number): number =>
  Math.max(0, Math.min(1439, Math.round(minute)));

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
  const raw = existingTime?.replace(/^Now\s*/i, "").trim();
  if (!raw) {
    return { startMin: origStartMin, endMin: origEndMin };
  }

  const parts = raw.split(/\s*[–—-]\s*/);
  if (parts.length >= 2) {
    const start = parseTimeToMinutes(parts[0]);
    const end = parseTimeToMinutes(parts[1]);
    if (start !== null && end !== null && end > start) {
      return { startMin: start, endMin: end };
    }
  } else {
    const single = parseTimeToMinutes(raw);
    if (single !== null) {
      const nextEnd = Math.min(1439, single + Math.max(15, durationMin));
      if (nextEnd > single) {
        return { startMin: single, endMin: nextEnd };
      }
    }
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

  return {
    ok: true,
    payload: {
      type: params.selectedType,
      message: trimmedMessage || undefined,
      targetDay,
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
