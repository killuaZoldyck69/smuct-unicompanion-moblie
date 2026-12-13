export type BusDirection = "TO_CAMPUS" | "FROM_CAMPUS";

export type BusDirectionFilter = "ALL" | BusDirection;

export type BusOperatingDay =
  | "SUN"
  | "MON"
  | "TUE"
  | "WED"
  | "THU"
  | "FRI"
  | "SAT";

export interface BusScheduleItem {
  id: string;
  route: string;
  direction: BusDirection;
  busNumber: string;
  departureTime: string;
  departureMinutes: number;
  stops: string[];
  operatingDays: BusOperatingDay[];
  driverName: string | null;
  driverPhone: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBusScheduleInput {
  route: string;
  direction?: BusDirection;
  busNumber: string;
  departureTime: string;
  stops?: string[];
  operatingDays?: BusOperatingDay[];
  driverName?: string | null;
  driverPhone?: string | null;
  notes?: string | null;
  isActive?: boolean;
}

export type UpdateBusScheduleInput = Partial<CreateBusScheduleInput>;

export interface BusScheduleQueryParams {
  direction?: BusDirectionFilter;
  includeInactive?: boolean;
}

export interface BusScheduleCounts {
  total: number;
  toCampus: number;
  fromCampus: number;
  totalStops: number;
  pinnedCount: number;
}

export type BusDepartureState =
  | "UPCOMING"
  | "DEPARTED"
  | "NOT_TODAY"
  | "PAUSED";

export interface BusDepartureStatus {
  state: BusDepartureState;
  minutesUntil: number | null;
  label: string;
  isNextSoon: boolean;
}

export interface NextBusDepartureInfo {
  route: BusScheduleItem;
  minutesUntil: number;
  label: string;
  isToday: boolean;
  dayLabel: string;
}

export interface EnrichedBusScheduleItem {
  item: BusScheduleItem;
  isPinned: boolean;
  departureStatus: BusDepartureStatus;
  matchedStopIndices: number[];
  matchedStopNames: string[];
}
