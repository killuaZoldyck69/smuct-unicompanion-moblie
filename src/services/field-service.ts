import api from "./api";
import {
  FIELD_LIMITS,
  assertValidFieldBookingUuid,
  buildBookingsQueryParams,
  buildMyBookingsQueryParams,
  buildScheduleQueryParams,
  sanitizeBookingCounts,
} from "@/features/field-booking/field-logic";

export type FieldBookingStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface FieldBookingSettings {
  id: string;
  isBookingOpen: boolean;
  closedNotice: string | null;
  updatedAt?: string;
}

export interface FieldBookingUser {
  id: string;
  name: string;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  phoneNumber?: string | null;
  studentProfile?: {
    studentId?: string;
    department?: string;
    program?: string;
    batch?: string;
    currentSemester?: number;
    section?: string;
  } | null;
  teacherProfile?: {
    teacherId?: string;
    designation?: string;
    department?: string;
    faculty?: string;
    officeRoom?: string | null;
  } | null;
}

export interface FieldBookingItem {
  id: string;
  purpose: string;
  bookingDate?: string;
  startTime: string;
  endTime: string;
  status: FieldBookingStatus;
  createdAt: string;
  updatedAt?: string;
  userId?: string;
  user?: FieldBookingUser | null;
}

export interface CreateFieldBookingInput {
  purpose: string;
  startTime: string;
  endTime: string;
}

export interface UpdateBookingStatusInput {
  status: "APPROVED" | "REJECTED";
}

export interface UpdateFieldSettingsInput {
  isBookingOpen?: boolean;
  closedNotice?: string | null;
}

export interface BookingCountsSummary {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  counts?: BookingCountsSummary;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface GetBookingsQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export type GetMyBookingsQueryParams = Pick<
  GetBookingsQueryParams,
  "page" | "limit" | "status"
>;

export interface GetScheduleQueryParams {
  startDate?: string;
  endDate?: string;
  limit?: number;
}

function assertBookingObject(value: unknown, context: string): FieldBookingItem {
  if (
    !value ||
    typeof value !== "object" ||
    typeof (value as { id?: unknown }).id !== "string"
  ) {
    throw new Error(`Unexpected ${context} response payload.`);
  }
  return value as FieldBookingItem;
}

function assertSettingsObject(value: unknown): FieldBookingSettings {
  if (
    !value ||
    typeof value !== "object" ||
    typeof (value as { isBookingOpen?: unknown }).isBookingOpen !== "boolean"
  ) {
    throw new Error("Unexpected field settings response payload.");
  }
  return value as FieldBookingSettings;
}

function parsePaginatedBookingsResponse(
  body: unknown,
  fallbackLimit: number,
  includeCounts: boolean,
): PaginatedResponse<FieldBookingItem> {
  if (!body || typeof body !== "object") {
    throw new Error("Unexpected bookings response payload.");
  }
  const record = body as { data?: unknown; meta?: Record<string, unknown> };
  if (!Array.isArray(record.data)) {
    throw new Error("Unexpected bookings list format.");
  }

  const data = record.data as FieldBookingItem[];
  const rawMeta = record.meta;
  const page =
    typeof rawMeta?.page === "number" && rawMeta.page >= 1
      ? Math.trunc(rawMeta.page)
      : 1;
  const limit =
    typeof rawMeta?.limit === "number" && rawMeta.limit >= 1
      ? Math.trunc(rawMeta.limit)
      : fallbackLimit;
  const total =
    typeof rawMeta?.total === "number" && rawMeta.total >= 0
      ? Math.trunc(rawMeta.total)
      : data.length;
  const totalPages =
    typeof rawMeta?.totalPages === "number" && rawMeta.totalPages >= 1
      ? Math.trunc(rawMeta.totalPages)
      : Math.max(1, Math.ceil(total / limit));
  const hasMore =
    typeof rawMeta?.hasMore === "boolean"
      ? rawMeta.hasMore
      : page < totalPages;

  const meta: PaginationMeta = {
    page,
    limit,
    total,
    totalPages,
    hasMore,
    ...(includeCounts && rawMeta?.counts
      ? { counts: sanitizeBookingCounts(rawMeta.counts) }
      : {}),
  };

  return { data, meta };
}

export const getFieldSettings = async (
  signal?: AbortSignal,
): Promise<FieldBookingSettings> => {
  const res = await api.get("/field/settings", {
    signal,
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return assertSettingsObject(res.data?.data);
};

export const updateFieldSettings = async (
  data: UpdateFieldSettingsInput,
): Promise<FieldBookingSettings> => {
  const payload: UpdateFieldSettingsInput = {
    ...(data.isBookingOpen !== undefined
      ? { isBookingOpen: data.isBookingOpen }
      : {}),
    ...(data.closedNotice !== undefined
      ? { closedNotice: data.closedNotice }
      : {}),
  };
  const res = await api.patch("/field/settings", payload, {
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return assertSettingsObject(res.data?.data);
};

export const getMyFieldBookings = async (
  params?: GetMyBookingsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<FieldBookingItem>> => {
  const normalized = buildMyBookingsQueryParams(params);
  const res = await api.get("/field/my-bookings", {
    params: normalized,
    signal,
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return parsePaginatedBookingsResponse(
    res.data,
    normalized.limit ?? FIELD_LIMITS.defaultLimit,
    false,
  );
};

export const getFieldSchedule = async (
  params?: GetScheduleQueryParams,
  signal?: AbortSignal,
): Promise<FieldBookingItem[]> => {
  const normalized = buildScheduleQueryParams(params);
  const res = await api.get("/field/schedule", {
    params: normalized,
    signal,
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  if (!Array.isArray(res.data?.data)) {
    throw new Error("Unexpected field schedule response payload.");
  }
  return res.data.data as FieldBookingItem[];
};

export const getAllFieldBookingsAdmin = async (
  params?: GetBookingsQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedResponse<FieldBookingItem>> => {
  const normalized = buildBookingsQueryParams(params);
  const res = await api.get("/field/bookings", {
    params: normalized,
    signal,
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return parsePaginatedBookingsResponse(
    res.data,
    normalized.limit ?? FIELD_LIMITS.defaultLimit,
    true,
  );
};

export const createFieldBooking = async (
  data: CreateFieldBookingInput,
): Promise<FieldBookingItem> => {
  const res = await api.post("/field/book", data, {
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return assertBookingObject(res.data?.data, "create booking");
};

export const updateFieldBookingStatus = async (
  id: string,
  data: UpdateBookingStatusInput,
): Promise<FieldBookingItem> => {
  const validId = assertValidFieldBookingUuid(id);
  const res = await api.patch(`/field/bookings/${validId}/status`, data, {
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
  return assertBookingObject(res.data?.data, "update booking status");
};

export const deleteFieldBooking = async (id: string): Promise<void> => {
  const validId = assertValidFieldBookingUuid(id);
  await api.delete(`/field/bookings/${validId}`, {
    timeout: FIELD_LIMITS.requestTimeoutMs,
  });
};
