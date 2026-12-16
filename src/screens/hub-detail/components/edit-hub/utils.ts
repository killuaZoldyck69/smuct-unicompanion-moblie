import type { ScheduleBlock } from "@/screens/hubs/components/create-hub";
import {
  formatDateTo12hTime,
  parseScheduleTimeToDate,
} from "@/screens/schedule/schedule-logic";
import {
  MAX_HUB_CREDIT,
  MAX_HUB_ROOM_LENGTH,
  MAX_HUB_SCHEDULE_SLOTS,
  MAX_HUB_SEMESTER,
  MIN_HUB_CREDIT,
} from "@/features/hubs/hub-core-logic";
import type { EditableHubDetails, WeeklySchedulePayload } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toHHMM(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function buildSchedulePayload(
  schedules: ScheduleBlock[],
): WeeklySchedulePayload[] {
  return schedules.map((s) => ({
    day: s.day,
    startTime: formatDateTo12hTime(s.startTime),
    endTime: formatDateTo12hTime(s.endTime),
    room: s.room.trim() || "TBA",
  }));
}

export function parseScheduleBlocks(
  hubDetails: EditableHubDetails | null | undefined,
): ScheduleBlock[] {
  const raw =
    (Array.isArray(hubDetails?.weeklyClassSchedule) &&
      hubDetails.weeklyClassSchedule.length > 0 &&
      hubDetails.weeklyClassSchedule) ||
    (Array.isArray(hubDetails?.schedule) &&
      hubDetails.schedule.length > 0 &&
      hubDetails.schedule) ||
    null;

  if (!raw) return [];

  return raw.map((s, i) => ({
    id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
    day: s.day || "Sunday",
    startTime: parseScheduleTimeToDate(s.startTime),
    endTime: parseScheduleTimeToDate(s.endTime),
    room: s.room || "",
  }));
}

export function isEditFormValid(
  courseName: string,
  department: string,
  batch: string,
  extra?: {
    courseCode?: string;
    credit?: string;
    semesterNumber?: string;
    termOffer?: string;
    schedules?: ScheduleBlock[];
  },
): boolean {
  const trimmedName = courseName.trim();
  const trimmedDept = department.trim();
  const trimmedBatch = batch.trim();
  if (
    trimmedName.length === 0 ||
    trimmedName.length > 120 ||
    trimmedDept.length === 0 ||
    trimmedDept.length > 120 ||
    trimmedBatch.length === 0 ||
    trimmedBatch.length > 20
  ) {
    return false;
  }

  if (!extra) return true;

  const trimmedCode = extra.courseCode?.trim() ?? "";
  if (trimmedCode.length === 0 || trimmedCode.length > 24) return false;

  const parsedCredit = Number(extra.credit);
  if (
    !Number.isFinite(parsedCredit) ||
    parsedCredit < MIN_HUB_CREDIT ||
    parsedCredit > MAX_HUB_CREDIT
  ) {
    return false;
  }

  const parsedSemester = Number.parseInt(extra.semesterNumber ?? "", 10);
  if (
    !Number.isInteger(parsedSemester) ||
    parsedSemester < 1 ||
    parsedSemester > MAX_HUB_SEMESTER
  ) {
    return false;
  }

  const trimmedTerm = extra.termOffer?.trim() ?? "";
  if (trimmedTerm.length === 0 || trimmedTerm.length > 40) return false;

  if (extra.schedules) {
    if (extra.schedules.length > MAX_HUB_SCHEDULE_SLOTS) return false;
    if (extra.schedules.some((s) => s.room.trim().length > MAX_HUB_ROOM_LENGTH)) {
      return false;
    }
  }

  return true;
}
