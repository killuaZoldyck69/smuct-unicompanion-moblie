import { clampMinuteOfDay } from "../schedule-logic";

export {
  CLASS_NOTICE_LIMITS,
  clampMinuteOfDay,
  buildCanonicalTimeRange,
  buildDisplayTimeRange,
  resolveOriginalSessionMinutes,
  parseMinutesRangeFromNotice,
  shiftSameDayMinutes,
  updateStartMinuteSameDay,
  updateEndMinuteSameDay,
  buildClassNoticeSubmission,
  extractClassNoticeErrorMessage,
  type ClassNoticePayloadDraft,
  type ClassNoticeSubmissionBuildResult,
} from "../schedule-logic";

export const minutesToTodayDate = (minutes: number, base = new Date()): Date => {
  const clamped = clampMinuteOfDay(minutes);
  const d = new Date(base);
  d.setHours(Math.floor(clamped / 60), clamped % 60, 0, 0);
  return d;
};

export const dateToMinutesOfDay = (date: Date): number =>
  clampMinuteOfDay(date.getHours() * 60 + date.getMinutes());
