import type {
  ClassNoticeSummary,
  ClassNoticeType,
} from "@/screens/schedule/schedule-logic";
import type { CourseHubMember } from "@/types/member.types";
import type { ConsultationSlotLike } from "@/utils/consultation-formatter";

export type { ClassNoticeSummary, ClassNoticeType, CourseHubMember };

export interface Teacher {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phoneNumber?: string | null;
  role?: string | null;
  teacherProfile?: {
    department?: string | null;
    designation?: string | null;
    faculty?: string | null;
    officeRoom?: string | null;
    consultationSlots?: ConsultationSlotLike[] | null;
    expertiseFields?: string[] | null;
    linkedInUrl?: string | null;
    personalWebsiteUrl?: string | null;
  } | null;
}

export interface AttachmentItem {
  name: string;
  url: string;
  size?: number;
  type?: string;
  publicId?: string;
}

export interface LinkItem {
  title?: string | null;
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

export interface HubListTeacherSummary {
  id: string;
  role: string;
  user?: {
    id: string;
    name?: string | null;
    image?: string | null;
  } | null;
}

export interface HubListAssessmentSummary {
  id: string;
  title: string;
  type: string;
  deadline: string;
}

export interface HubListMembership {
  id: string;
  userId: string;
  hubId: string;
  role: string;
  isActive?: boolean;
  hub: {
    id: string;
    courseCode?: string | null;
    courseName?: string | null;
    semesterNumber?: number | null;
    section?: string | null;
    isArchived?: boolean;
    isClassLive?: boolean;
    createdAt?: string;
    _count?: {
      members?: number;
    };
    members?: HubListTeacherSummary[];
    assessments?: HubListAssessmentSummary[];
  };
}

export interface ExamHubMembership {
  id: string;
  userId: string;
  hubId: string;
  role: string;
  isActive?: boolean;
  hub: {
    id: string;
    courseCode?: string | null;
    courseName?: string | null;
    department?: string | null;
    batch?: string | null;
    section?: string | null;
    semesterNumber?: number | null;
    termOffer?: string | null;
    isArchived?: boolean;
    termExams?: TermExamItem[] | string | null;
    createdAt?: string;
  };
}

export interface CgpaHubMembership {
  id: string;
  userId: string;
  hubId: string;
  role: string;
  isActive?: boolean;
  hub: {
    id: string;
    courseCode?: string | null;
    courseName?: string | null;
    credit?: number | null;
    semesterNumber?: number | null;
    termOffer?: string | null;
    isArchived?: boolean;
    createdAt?: string;
  };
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
  section?: string | null;
  semester?: number;
  semesterNumber?: number;
  termOffer?: string;
  description?: string;
  weeklyClassSchedule?: WeeklyClassScheduleItem[];
  termExams?: TermExamItem[] | null;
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

export type UpdateAssessmentInput = Partial<
  Omit<CreateAssessmentInput, "description">
> & {
  description?: string | null;
};

export interface SubmitAssessmentInput {
  submittedUrl?: string;
  content?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
  status?: string;
  isLate?: boolean;
}

export interface UnsubmitAssessmentInput {
  clearWork?: boolean;
  attachments?: AttachmentItem[] | null;
  links?: { title?: string | null; url: string }[] | null;
  submittedUrl?: string | null;
  content?: string | null;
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

export interface CourseHubUserSummary {
  id: string;
  name?: string | null;
  image?: string | null;
  role?: string | null;
  studentProfile?: {
    section?: string | null;
    batch?: string | null;
    studentId?: string | null;
  } | null;
  hubs?: { role?: string | null }[];
}

export interface CourseHubMemberSummary {
  id: string;
  userId?: string;
  hubId?: string;
  role: string;
  isActive?: boolean;
  joinedAt?: string;
  user?: CourseHubUserSummary | null;
}

export interface CourseHubDetails {
  id: string;
  teacherId?: string | null;
  courseCode?: string | null;
  code?: string | null;
  courseName?: string | null;
  name?: string | null;
  title?: string | null;
  description?: string | null;
  credit?: number | null;
  department?: string | null;
  batch?: string | null;
  section?: string | null;
  semester?: number | null;
  semesterNumber?: number | null;
  termOffer?: string | null;
  colorIndex?: number | null;
  joinCode?: string | null;
  meetUrl?: string | null;
  isClassLive?: boolean;
  isArchived?: boolean;
  isReviewOpen?: boolean;
  reviewQuestions?: string[] | null;
  weeklyClassSchedule?: WeeklyClassScheduleItem[] | null;
  termExams?: TermExamItem[] | null;
  teacher?: CourseHubUserSummary | null;
  members?: CourseHubMember[];
  assessments?: HubListAssessmentSummary[];
  courseWorks?: HubListAssessmentSummary[];
  assignments?: HubListAssessmentSummary[];
  _count?: {
    members?: number;
  };
}

export interface HubAnnouncementComment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  authorId?: string;
  userId?: string;
  parentId?: string | null;
  author?: CourseHubUserSummary | null;
  user?: CourseHubUserSummary | null;
  replies?: HubAnnouncementComment[];
}

export interface HubAnnouncementItem {
  id: string;
  hubId?: string;
  title?: string | null;
  content: string;
  createdAt: string;
  updatedAt?: string;
  creatorId?: string | null;
  creator?: CourseHubUserSummary | null;
  attachedLinkUrl?: string | null;
  attachedLinkTitle?: string | null;
  attachments?: AttachmentItem[] | null;
  links?: LinkItem[] | null;
  comments?: HubAnnouncementComment[];
}

export interface CreateAnnouncementInput {
  title?: string;
  content: string;
  attachedLinkUrl?: string | null;
  attachedLinkTitle?: string | null;
  attachments?: AttachmentItem[] | null;
  links?: LinkItem[] | null;
}

export interface SubmitReviewInput {
  rating: number;
  comment?: string | null;
  isAnonymous?: boolean;
  answers?: Record<string, string> | null;
}

export interface EditReviewInput {
  rating?: number;
  comment?: string | null;
  answers?: Record<string, string> | null;
}
