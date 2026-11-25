import type { TermExamItem } from "@/features/hubs/types";

export type ExamTimingStatus =
  | "upcoming"
  | "today"
  | "startingSoon"
  | "inProgress"
  | "completed";

export type HeroTimingStatus =
  | "NEXT EXAM"
  | "TODAY'S EXAM"
  | "STARTING SOON"
  | "IN PROGRESS"
  | "ALL CLEAR";

export type ExamTabType = "Midterms" | "Finals";

export interface ExamHubMembershipInput {
  id?: string;
  hub?: {
    id?: string;
    courseCode?: string | null;
    courseName?: string | null;
    title?: string | null;
    isArchived?: boolean;
    termExams?: TermExamItem[] | string | null;
  } | null;
}

export interface ExamItem {
  id: string;
  hubId: string;
  courseCode: string | null;
  courseName: string;
  type: string;
  date: string;
  time: string;
  room: string;
  hasTime: boolean;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  formattedDateHeader: string;
  formattedHeroDate: string;
  startDateTime: Date;
  endDateTime: Date;
  sortTimestamp: number;
}

export interface ExamCountdownInfo {
  status: ExamTimingStatus;
  days: number;
  hours: number;
  minutes: number;
  diffMinutes: number;
  formattedText: string;
  sublabel: string;
}
