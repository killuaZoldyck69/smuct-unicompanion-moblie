import type {
  AssessmentAttachment,
  AssessmentLink,
  AssessmentSubmission,
} from "../types";

export interface BulkGradeEntry {
  studentId: string;
  marks: number;
  feedback?: string;
}

export type BulkFilterTab =
  | "ALL"
  | "UNGRADED"
  | "GRADED"
  | "SUBMITTED"
  | "MISSING";

export interface BulkHubMember {
  id?: string;
  userId?: string;
  role?: string;
  name?: string | null;
  image?: string | null;
  studentId?: string | null;
  user?: {
    id?: string;
    name?: string | null;
    image?: string | null;
    avatar?: string | null;
    studentId?: string | null;
    studentProfile?: {
      studentId?: string | null;
    } | null;
  } | null;
}

export interface BulkStudentRowItem {
  studentId: string;
  name: string;
  avatar?: string;
  studentIdDisplay?: string | null;
  submission?: AssessmentSubmission;
  hasSubmitted: boolean;
  isLate?: boolean;
  submittedAt?: string;
  attachments?: AssessmentAttachment[];
  links?: AssessmentLink[];
  content?: string;
  initialMarks: number | null;
  initialFeedback: string;
}
