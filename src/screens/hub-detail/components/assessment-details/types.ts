import { Feather } from "@expo/vector-icons";
import type { ImageSource } from "expo-image";
import type { BulkHubMember } from "./bulk-grading/types";

export type AssessmentTypeEnum =
  | "ASSIGNMENT"
  | "QUIZ"
  | "CT"
  | "PRESENTATION"
  | "EXAM"
  | string;

export interface AssessmentAttachment {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

export interface AssessmentLink {
  title?: string;
  url: string;
}

export interface AssessmentSubmission {
  id: string;
  assessmentId: string;
  studentId: string;
  student?: {
    id: string;
    userId?: string;
    name: string;
    avatar?: string;
    image?: string;
    studentId?: string;
    studentProfile?: {
      studentId?: string | null;
      roll?: string | null;
      regNo?: string | null;
      department?: string | null;
    } | null;
  };
  submittedUrl?: string;
  content?: string;
  attachments?: AssessmentAttachment[];
  links?: AssessmentLink[];
  marks?: number | null;
  feedback?: string | null;
  status?: string;
  isLate?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface AssessmentData {
  id: string;
  hubId: string;
  creatorId?: string | null;
  creator?: {
    id: string;
    name?: string;
    image?: string | null;
    role?: string;
  } | null;
  title: string;
  description?: string | null;
  type: AssessmentTypeEnum;
  submissionType?: "ONLINE" | "HAND" | "OFFLINE";
  status?: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "CLOSED" | "ARCHIVED" | string;
  deadline?: string;
  startDate?: string;
  totalMarks: number;
  allowLateSubmission?: boolean;
  attachments?: AssessmentAttachment[] | null;
  links?: AssessmentLink[] | null;
  submissions?: AssessmentSubmission[];
  mySubmission?: AssessmentSubmission | null;
  submissionStats?: {
    total: number;
    graded: number;
    pending: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface AssessmentTypeConfig {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  assetIcon?: ImageSource;
  badgeBg: string;
  badgeText: string;
  iconBg: string;
  iconColor: string;
  iconBorder: string;
}

export interface GradingStudentTarget {
  submissionId: string;
  userId: string;
  name: string;
  avatar?: string | null;
  studentIdDisplay?: string | null;
}

export interface AssessmentDetailsModalProps {
  isVisible: boolean;
  onClose: () => void;
  assessment?: AssessmentData | null;
  hubId: string;
  canManage: boolean;
  canSubmit?: boolean;
  isTeacher?: boolean;
  currentUserId?: string;
  hubMembers?: BulkHubMember[];
  onEdit?: (item: AssessmentData) => void;
  onDelete?: (assessmentId: string) => void;
  courseTitle?: string;
}
