import api from "./api";
import {
  EVENT_REQUEST_TIMEOUT_MS,
  EventCategory,
  EventFilterCategory,
  EventTabType,
  buildEventsQueryParams,
  isValidEventUuid,
} from "@/features/events/event-logic";

export interface CampusEventItem {
  id: string;
  title: string;
  category: EventCategory | string;
  description: string | null;
  eventDate: string;
  location: string;
  organizer: string | null;
  interestedCount: number;
  isInterested: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateCampusEventInput {
  title: string;
  category?: EventCategory | string;
  description?: string | null;
  eventDate: string | Date;
  location: string;
  organizer?: string | null;
  idempotencyKey?: string;
}

export interface UpdateCampusEventInput {
  title?: string;
  category?: EventCategory | string;
  description?: string | null;
  eventDate?: string | Date;
  location?: string;
  organizer?: string | null;
}

export interface EventTabCounts {
  all: number;
  upcoming: number;
  today: number;
  past: number;
}

export interface EventsPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
}

export interface PaginatedEventsResponse {
  items: CampusEventItem[];
  pagination: EventsPagination;
  counts: EventTabCounts;
  nextUpcomingEvent: CampusEventItem | null;
}

export interface GetEventsQueryParams {
  page?: number;
  limit?: number;
  tab?: EventTabType;
  category?: EventFilterCategory | string;
  search?: string;
  sortBy?: "eventDate" | "createdAt" | "title";
  sortOrder?: "asc" | "desc";
}

export interface ToggleEventInterestedResponse {
  isInterested: boolean;
  interestedCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function extractPaginatedEventsOrThrow(
  payload: unknown,
  fallbackPage: number,
  fallbackLimit: number,
): PaginatedEventsResponse {
  if (!isRecord(payload) || !Array.isArray(payload.items)) {
    throw new Error("Invalid campus events payload received from server.");
  }

  const rawPagination = isRecord(payload.pagination) ? payload.pagination : {};
  const rawCounts = isRecord(payload.counts) ? payload.counts : {};
  const items = payload.items as CampusEventItem[];
  const page =
    typeof rawPagination.page === "number" ? rawPagination.page : fallbackPage;
  const limit =
    typeof rawPagination.limit === "number"
      ? rawPagination.limit
      : fallbackLimit;
  const totalCount =
    typeof rawPagination.totalCount === "number"
      ? rawPagination.totalCount
      : items.length;
  const totalPages =
    typeof rawPagination.totalPages === "number"
      ? rawPagination.totalPages
      : Math.max(1, Math.ceil(totalCount / Math.max(1, limit)));
  const hasNextPage =
    typeof rawPagination.hasNextPage === "boolean"
      ? rawPagination.hasNextPage
      : page < totalPages;
  const hasPrevPage =
    typeof rawPagination.hasPrevPage === "boolean"
      ? rawPagination.hasPrevPage
      : page > 1;
  const nextPage =
    typeof rawPagination.nextPage === "number"
      ? rawPagination.nextPage
      : hasNextPage
        ? page + 1
        : null;

  return {
    items,
    pagination: {
      page,
      limit,
      totalCount,
      totalPages,
      hasNextPage,
      hasPrevPage,
      nextPage,
    },
    counts: {
      upcoming:
        typeof rawCounts.upcoming === "number" ? rawCounts.upcoming : 0,
      today: typeof rawCounts.today === "number" ? rawCounts.today : 0,
      past: typeof rawCounts.past === "number" ? rawCounts.past : 0,
      all: typeof rawCounts.all === "number" ? rawCounts.all : 0,
    },
    nextUpcomingEvent: isRecord(payload.nextUpcomingEvent)
      ? (payload.nextUpcomingEvent as unknown as CampusEventItem)
      : null,
  };
}

export const getCampusEventsPaginated = async (
  params?: GetEventsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedEventsResponse> => {
  const safeParams = buildEventsQueryParams(params);
  const res = await api.get("/events", {
    params: safeParams,
    signal,
    timeout: EVENT_REQUEST_TIMEOUT_MS,
  });
  return extractPaginatedEventsOrThrow(
    res.data?.data,
    safeParams.page,
    safeParams.limit,
  );
};

export const getEventById = async (
  id: string,
  signal?: AbortSignal,
): Promise<CampusEventItem> => {
  if (!isValidEventUuid(id)) {
    throw new Error("Invalid event ID format.");
  }
  const res = await api.get(`/events/${id.trim()}`, {
    signal,
    timeout: EVENT_REQUEST_TIMEOUT_MS,
  });
  const item = res.data?.data;
  if (!isRecord(item) || typeof item.id !== "string") {
    throw new Error("Invalid campus event payload received from server.");
  }
  return item as unknown as CampusEventItem;
};

export const toggleEventInterested = async (
  id: string,
): Promise<ToggleEventInterestedResponse> => {
  if (!isValidEventUuid(id)) {
    throw new Error("Invalid event ID format.");
  }
  const res = await api.post(
    `/events/${id.trim()}/interested`,
    undefined,
    { timeout: EVENT_REQUEST_TIMEOUT_MS },
  );
  const data = res.data?.data;
  if (
    !isRecord(data) ||
    typeof data.isInterested !== "boolean" ||
    typeof data.interestedCount !== "number"
  ) {
    throw new Error("Invalid RSVP response received from server.");
  }
  return {
    isInterested: data.isInterested,
    interestedCount: data.interestedCount,
  };
};

export const createEvent = async (
  data: CreateCampusEventInput,
): Promise<CampusEventItem> => {
  const res = await api.post("/events", data, {
    timeout: EVENT_REQUEST_TIMEOUT_MS,
  });
  return res.data?.data;
};

export const updateEvent = async (
  id: string,
  data: UpdateCampusEventInput,
): Promise<CampusEventItem> => {
  if (!isValidEventUuid(id)) {
    throw new Error("Invalid event ID format.");
  }
  const res = await api.patch(`/events/${id.trim()}`, data, {
    timeout: EVENT_REQUEST_TIMEOUT_MS,
  });
  return res.data?.data;
};

export const deleteEvent = async (id: string): Promise<void> => {
  if (!isValidEventUuid(id)) {
    throw new Error("Invalid event ID format.");
  }
  await api.delete(`/events/${id.trim()}`, {
    timeout: EVENT_REQUEST_TIMEOUT_MS,
  });
};
