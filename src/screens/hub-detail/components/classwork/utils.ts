import {
  formatDueDate,
  getAssessmentTypeConfig,
  parseDateSafe,
  type SafeDateInput,
} from "../assessment-details/utils";
import { RemainingDaysInfo, SubmissionTypeInfo } from "./types";

export { parseDateSafe, formatDueDate, getAssessmentTypeConfig };
export type { SafeDateInput };

export const getRemainingDaysInfo = (
  deadline?: SafeDateInput,
): RemainingDaysInfo | null => {
  const d = parseDateSafe(deadline);
  if (!d) return null;

  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));

  if (diffMs < 0) {
    const pastDays = Math.max(
      1,
      Math.floor(Math.abs(diffMs) / (1000 * 60 * 60 * 24)),
    );
    return {
      text: pastDays === 1 ? "Overdue (1d ago)" : `Overdue (${pastDays}d ago)`,
      isOverdue: true,
      isUrgent: false,
    };
  }
  if (diffHours <= 24) {
    if (diffHours <= 1) {
      return {
        text: "Due in < 1h",
        isOverdue: false,
        isUrgent: true,
      };
    }
    return {
      text: `Due in ${diffHours}h`,
      isOverdue: false,
      isUrgent: true,
    };
  }
  if (diffDays === 1) {
    return {
      text: "1 day left",
      isOverdue: false,
      isUrgent: true,
    };
  }
  return {
    text: `${diffDays} days left`,
    isOverdue: false,
    isUrgent: diffDays <= 2,
  };
};

export const getSubmissionTypeInfo = (
  submissionType?: string,
): SubmissionTypeInfo => {
  const type = (submissionType || "ONLINE").toUpperCase();
  const isHand = type === "HAND" || type === "OFFLINE";
  return {
    isHand,
    label: isHand ? "In-Hand" : "Online",
    icon: isHand ? "clipboard" : "globe",
  };
};
