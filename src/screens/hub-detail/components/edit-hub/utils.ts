import type { ScheduleBlock } from "@/screens/hubs/components/create-hub";
import {
  formatDateTo12hTime,
  parseScheduleTimeToDate,
} from "@/screens/schedule/schedule-logic";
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
): boolean {
  return (
    courseName.trim().length > 0 &&
    department.trim().length > 0 &&
    batch.trim().length > 0
  );
}
