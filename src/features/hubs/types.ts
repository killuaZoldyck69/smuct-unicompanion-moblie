import type {
  ClassNoticeSummary,
  ClassNoticeType,
} from "@/screens/schedule/schedule-logic";

export type { ClassNoticeSummary, ClassNoticeType };

export interface AttachmentItem {
  name: string;
  url: string;
  size?: number;
  type?: string;
  publicId?: string;
}

export interface LinkItem {
  title: string;
  url: string;
}

export interface WeeklyClassScheduleItem {
  day: string;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface TermExamItem {
  type: string;
  date?: string;
  time?: string;
  room?: string;
}

export interface CreateHubInput {
  title?: string;
  courseCode: string;
  courseName: string;
  credit?: number;
  termOffer?: string;
  weeklyClassSchedule?: WeeklyClassScheduleItem[];
  department?: string;
  batch: string;
  section?: string;
  semester?: number;
  semesterNumber?: number;
  teacherId?: string;
  description?: string;
  isReviewOpen?: boolean;
}

export interface UpdateHubInput {
  title?: string;
  courseCode?: string;
  courseName?: string;
  credit?: number;
  department?: string;
  batch?: string;
  section?: string;
  semester?: number;
  semesterNumber?: number;
  termOffer?: string;
  description?: string;
  weeklyClassSchedule?: WeeklyClassScheduleItem[];
  isReviewOpen?: boolean;
  termExams?: TermExamItem[];
  meetUrl?: string | null;
  isClassLive?: boolean;
}

export interface CreateClassNoticeInput {
  type: ClassNoticeType;
  message?: string;
  targetDay: string;
  targetStartTime?: string;
  effectiveDate: string;
  newRoom?: string;
  newTime?: string;
  meetUrl?: string;
}

export interface CreateAssessmentInput {
  title: string;
  description?: string;
  type: "ASSIGNMENT" | "QUIZ" | "PRESENTATION" | string;
  submissionType?: "ONLINE" | "HAND" | string;
  deadline: string | Date;
  startDate?: string | Date;
  totalMarks: number;
  allowLateSubmission?: boolean;
  status?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export interface SubmitAssessmentInput {
  submittedUrl?: string;
  content?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
  status?: string;
  isLate?: boolean;
}

export interface CreateResourceInput {
  title: string;
  driveUrl?: string;
  description?: string;
  category?: string;
  fileType?: string;
  fileSize?: number;
  isStudentNote?: boolean;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export interface CreateAnnouncementInput {
  title?: string;
  content: string;
  attachedLinkUrl?: string;
  attachedLinkTitle?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export interface CreateDiscussionInput {
  title: string;
  content: string;
}

export interface SubmitReviewInput {
  rating: number;
  comment?: string;
  isAnonymous?: boolean;
  answers?: any;
}

export interface EditReviewInput {
  rating?: number;
  comment?: string;
  answers?: any;
}
