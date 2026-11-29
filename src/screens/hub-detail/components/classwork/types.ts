import type { CourseHubDetails } from "@/features/hubs/types";
import {
  AssessmentData,
  AssessmentSubmission,
  AssessmentTypeConfig,
} from "../assessment-details/types";

export interface ClassworkTabProps {
  hubId: string;
  hubDetails?: CourseHubDetails | null;
  canManage: boolean;
  canSubmit?: boolean;
  isTeacher?: boolean;
  isCR?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  myRole?: string;
  readOnly?: boolean;
  currentUserId?: string;
  initialAssessmentId?: string;
  fromNotification?: boolean;
  onClearInitialAssessment?: () => void;
}

export interface RemainingDaysInfo {
  text: string;
  isOverdue: boolean;
  isUrgent: boolean;
}

export interface SubmissionTypeInfo {
  isHand: boolean;
  label: string;
  icon: "clipboard" | "globe";
}

export type { AssessmentData, AssessmentSubmission, AssessmentTypeConfig };
