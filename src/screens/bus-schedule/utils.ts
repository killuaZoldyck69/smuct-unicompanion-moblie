import {
  filterAndEnrichBusSchedules,
  findNextBusDeparture,
  formatOperatingDaysSummary,
  sanitizePhoneForDial,
  summarizeFleetOperatingDays,
} from "@/features/bus/bus-logic";
import type {
  BusDirectionFilter,
  BusScheduleCounts,
  BusScheduleItem,
  EnrichedBusScheduleItem,
} from "@/features/bus/types";

export {
  filterAndEnrichBusSchedules,
  findNextBusDeparture,
  formatOperatingDaysSummary,
  sanitizePhoneForDial,
  summarizeFleetOperatingDays,
};

export function filterAndCountBusSchedules(
  schedules: readonly BusScheduleItem[] | null | undefined,
  directionFilter: BusDirectionFilter,
  searchQuery: string,
  pinnedIds: ReadonlySet<string> = new Set<string>(),
  now: Date = new Date(),
): {
  filteredSchedules: BusScheduleItem[];
  enrichedSchedules: EnrichedBusScheduleItem[];
  counts: BusScheduleCounts;
} {
  const { items, counts } = filterAndEnrichBusSchedules(
    schedules ?? undefined,
    directionFilter,
    searchQuery,
    pinnedIds,
    now,
  );
  return {
    filteredSchedules: items.map((entry) => entry.item),
    enrichedSchedules: items,
    counts,
  };
}
