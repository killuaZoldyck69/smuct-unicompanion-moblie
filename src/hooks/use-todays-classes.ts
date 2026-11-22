import { useMemo } from "react";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import {
  ClassRoutineItem,
  TodayStats,
} from "@/screens/schedule/constants";
import {
  parseWeeklySchedule,
  type RawHubMembershipInput,
} from "@/screens/schedule/utils";

export type { ClassRoutineItem };

export interface TodaysClassesResult {
  classes: ClassRoutineItem[];
  stats: TodayStats;
  liveClass?: ClassRoutineItem;
  nextClass?: ClassRoutineItem;
}

export const useTodaysClassesData = (
  myHubs: RawHubMembershipInput[] | null | undefined,
): TodaysClassesResult => {
  const now = useMinuteClock();

  return useMemo(() => {
    const { todayStats, scheduleSections } = parseWeeklySchedule(myHubs, now);
    const todaySection = scheduleSections.find(
      (sec) => sec.title === todayStats.weekday,
    );

    return {
      classes: todaySection ? todaySection.data : [],
      stats: todayStats,
      liveClass: todayStats.liveClass,
      nextClass: todayStats.nextClass,
    };
  }, [myHubs, now]);
};
