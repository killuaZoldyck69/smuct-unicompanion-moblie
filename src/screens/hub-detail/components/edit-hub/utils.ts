import type { ScheduleBlock } from "@/screens/hubs/components/create-hub";
import {
  formatDateTo12hTime,
  parseScheduleTimeToDate,
} from "@/screens/schedule/schedule-logic";
import type {
  EditableHubDetails,
  ExamState,
  TermExamPayload,
  WeeklySchedulePayload,
} from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toHHMM(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatShortDate(d: Date | null): string {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) return "Select Date";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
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

export function buildExamPayload(
  type: "Midterm" | "Final",
  exam: ExamState,
): TermExamPayload | null {
  if (!exam.date && !exam.room.trim()) return null;
  return {
    type,
    date: exam.date ? toISODate(exam.date) : undefined,
    time: exam.date ? formatDateTo12hTime(exam.date) : undefined,
    room: exam.room.trim() || undefined,
  };
}

export function mergeDatePart(base: Date | null, incoming: Date): Date {
  const d = base ? new Date(base) : new Date();
  d.setFullYear(incoming.getFullYear(), incoming.getMonth(), incoming.getDate());
  return d;
}

export function mergeTimePart(base: Date | null, incoming: Date): Date {
  const d = base ? new Date(base) : new Date();
  d.setHours(incoming.getHours(), incoming.getMinutes(), 0, 0);
  return d;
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

export function parseExamState(
  hubDetails: EditableHubDetails | null | undefined,
  type: "Midterm" | "Final",
): ExamState {
  const entry = hubDetails?.termExams?.find((e) => e.type === type);
  if (!entry?.date) return { date: null, room: entry?.room || "" };

  const d = new Date(entry.date);
  if (entry.time) {
    const t = parseScheduleTimeToDate(entry.time);
    d.setHours(t.getHours(), t.getMinutes(), 0, 0);
  }
  return { date: d, room: entry.room || "" };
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
