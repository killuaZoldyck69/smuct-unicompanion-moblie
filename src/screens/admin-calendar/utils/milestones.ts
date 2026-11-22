import { getProgramShortName, universityPrograms } from "@/data/programs";
import { AcademicCalendarItem, AcademicEventItem } from "@/services/calendar-service";
import { formatDisplayDate, formatDisplayDateRange } from "@/utils/calendar-date";

export interface CalendarMilestones {
  commencement: string;
  midtermWindow: string;
  finaltermWindow: string;
  termEnd: string;
}

export interface TargetedProgramSummary {
  fullName: string;
  shortName: string;
}

export function extractCalendarMilestones(
  events?: AcademicEventItem[],
): CalendarMilestones {
  const list = events || [];
  let commencement = "";
  let midtermWindow = "";
  let finaltermWindow = "";
  let termEnd = "";

  if (list.length > 0) {
    const sorted = [...list].sort(
      (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
    commencement = formatDisplayDate(sorted[0].startDate);
    termEnd = formatDisplayDate(
      sorted[sorted.length - 1].endDate || sorted[sorted.length - 1].startDate,
    );

    const midEvent = sorted.find((e) => {
      const t = e.title.toLowerCase();
      return t.includes("mid-term") || t.includes("midterm") || t.includes("mid term");
    });
    if (midEvent) {
      midtermWindow = formatDisplayDateRange(midEvent.startDate, midEvent.endDate);
    } else {
      const nonFinalExam = sorted.find(
        (e) =>
          e.category === "EXAM" &&
          !e.title.toLowerCase().includes("final") &&
          !e.title.toLowerCase().includes("preparation"),
      );
      if (nonFinalExam) {
        midtermWindow = formatDisplayDateRange(
          nonFinalExam.startDate,
          nonFinalExam.endDate,
        );
      }
    }

    const finalEvent = sorted.find((e) => {
      const t = e.title.toLowerCase();
      return (
        t.includes("final examination") ||
        t.includes("final exam") ||
        t.includes("finalterm") ||
        t.includes("final-term") ||
        t.includes("final term") ||
        (t.includes("final") && e.category === "EXAM")
      );
    });
    if (finalEvent) {
      finaltermWindow = formatDisplayDateRange(
        finalEvent.startDate,
        finalEvent.endDate,
      );
    }
  }

  return {
    commencement: commencement || "Not scheduled yet",
    midtermWindow: midtermWindow || "Not scheduled",
    finaltermWindow: finaltermWindow || "Not scheduled",
    termEnd: termEnd || "Not scheduled yet",
  };
}

export function resolveCalendarDisplayTitle(
  calendar: Pick<AcademicCalendarItem, "title" | "semester" | "academicYear">,
): string {
  if (calendar.title && calendar.title.trim().length > 0) {
    return calendar.title.trim();
  }
  return `${calendar.semester} ${calendar.academicYear || new Date().getFullYear()}`;
}

export function getMaxWeekNumber(events?: AcademicEventItem[]): number {
  if (!events || events.length === 0) return 0;
  const weeks = events
    .map((e) => e.weekNumber)
    .filter((w): w is number => typeof w === "number" && w > 0);
  return weeks.length > 0 ? Math.max(...weeks) : 0;
}

export function resolveTargetedPrograms(
  calendar: Pick<AcademicCalendarItem, "targetPrograms" | "targetFaculties">,
): TargetedProgramSummary[] {
  if (calendar.targetPrograms && calendar.targetPrograms.length > 0) {
    return calendar.targetPrograms.map((p) => ({
      fullName: p,
      shortName: getProgramShortName(p) || p,
    }));
  }

  if (calendar.targetFaculties && calendar.targetFaculties.length > 0) {
    const matched = universityPrograms.filter((up) =>
      calendar.targetFaculties.some(
        (fac) =>
          fac.toLowerCase().includes(up.faculty.toLowerCase()) ||
          up.faculty.toLowerCase().includes(fac.toLowerCase()),
      ),
    );
    if (matched.length > 0) {
      return matched.map((p) => ({
        fullName: p.name,
        shortName: p.shortName || getProgramShortName(p.name),
      }));
    }
  }

  return [];
}
