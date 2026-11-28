import type { TermExamItem } from "@/features/hubs/types";
import type { ScheduleBlock } from "@/screens/hubs/components/create-hub";

export type { ScheduleBlock };

export interface EditHubFormState {
  courseName: string;
  courseCode: string;
  credit: string;
  department: string;
  batch: string;
  section: string;
  semesterNumber: string;
  termOffer: string;
  meetUrl: string;
}

export interface ExamState {
  date: string | null; // YYYY-MM-DD
  time: string | null; // Canonical 12h e.g. "10:00 AM"
  room: string;
}

export interface TermExamPayload {
  type: "Midterm" | "Final";
  date: string;
  time?: string;
  room?: string;
}

export interface WeeklySchedulePayload {
  day: string;
  startTime: string;
  endTime: string;
  room: string;
}

export interface EditHubPayload {
  courseName: string;
  courseCode?: string;
  credit?: number;
  department: string;
  batch: string;
  section?: string | null;
  semesterNumber?: number;
  termOffer?: string;
  meetUrl: string | null;
  weeklyClassSchedule: WeeklySchedulePayload[];
  termExams: TermExamPayload[];
}

export interface EditableScheduleEntry {
  day?: string;
  startTime?: string;
  endTime?: string;
  room?: string;
}

export interface EditableHubDetails {
  courseName?: string | null;
  courseCode?: string | null;
  credit?: number | string | null;
  department?: string | null;
  batch?: string | null;
  section?: string | null;
  semesterNumber?: number | string | null;
  termOffer?: string | null;
  meetUrl?: string | null;
  weeklyClassSchedule?: EditableScheduleEntry[] | null;
  schedule?: EditableScheduleEntry[] | null;
  termExams?: TermExamItem[] | string | null;
}

export interface EditHubModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSubmit: (payload: EditHubPayload) => void;
  isPending: boolean;
  hubDetails: EditableHubDetails | null | undefined;
  submitError?: string | null;
}

// Discriminated union keeps native picker dispatch exhaustive and type-safe
export type DateTimePickerTarget =
  | { target: "schedule"; id: string; type: "start" | "end" }
  | { target: "midterm"; mode: "date" | "time" }
  | { target: "final"; mode: "date" | "time" };
