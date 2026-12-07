import api from "./api";
import {
  buildAdminComplaintsQueryParams,
  buildMyComplaintsQueryParams,
  COMPLAINT_LIMITS,
  isValidComplaintUuid,
  type ComplaintCategory,
  type ComplaintStatusValue,
} from "@/features/complaints/complaint-logic";

export type ComplaintStatus = ComplaintStatusValue;

export interface ComplaintUser {
  id: string;
  name: string;
  image?: string | null;
  role?: string;
  studentProfile?: {
    studentId?: string;
    department?: string;
    batch?: string;
    program?: string;
  } | null;
  teacherProfile?: {
    teacherId?: string;
    department?: string;
    designation?: string;
  } | null;
}

export interface ComplaintItem {
  id: string;
  userId?: string | null;
  title: string;
  description: string;
  category: string;
  status: ComplaintStatus;
  isAnonymous: boolean;
  adminRemarks?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: ComplaintUser | null;
}

export interface ComplaintStats {
  all: number;
  pending: number;
  accepted: number;
  resolved: number;
  rejected: number;
}

export interface AdminComplaintStats extends ComplaintStats {
  byCategory?: Record<string, number>;
}

export interface ComplaintPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

export interface ComplaintPaginatedResponse {
  data: ComplaintItem[];
  pagination: ComplaintPaginationMeta;
}

export interface CreateComplaintInput {
  title: string;
  description: string;
  category: ComplaintCategory | string;
  isAnonymous?: boolean;
}

export interface UpdateComplaintInput {
  title?: string;
  description?: string;
  category?: ComplaintCategory | string;
  isAnonymous?: boolean;
}

export interface UpdateComplaintStatusInput {
  status: ComplaintStatus;
  adminRemarks?: string | null;
}

export interface GetMyComplaintsParams {
  status?: string;
  page?: number;
  limit?: number;
}

export interface AdminGetComplaintsParams {
  status?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

function assertValidComplaintList(
  payload: unknown,
  fallbackPage: number,
  fallbackLimit: number,
): ComplaintPaginatedResponse {
  const record =
    payload && typeof payload === "object"
      ? (payload as { data?: unknown; pagination?: unknown })
      : null;

  if (!record || !Array.isArray(record.data)) {
    throw new Error("Invalid complaints response format.");
  }

  for (const item of record.data) {
    const itemId =
      item && typeof item === "object" ? (item as { id?: unknown }).id : null;
    if (typeof itemId !== "string" || itemId.trim().length === 0) {
      throw new Error("Malformed complaint record received from server.");
    }
  }

  const rawMeta =
    record.pagination && typeof record.pagination === "object"
      ? (record.pagination as Partial<ComplaintPaginationMeta>)
      : {};

  const items = record.data as ComplaintItem[];
  const page =
    typeof rawMeta.page === "number" && Number.isFinite(rawMeta.page)
      ? rawMeta.page
      : fallbackPage;
  const limit =
    typeof rawMeta.limit === "number" && Number.isFinite(rawMeta.limit)
      ? rawMeta.limit
      : fallbackLimit;
  const total =
    typeof rawMeta.total === "number" && Number.isFinite(rawMeta.total)
      ? rawMeta.total
      : items.length;
  const totalPages =
    typeof rawMeta.totalPages === "number" && Number.isFinite(rawMeta.totalPages)
      ? rawMeta.totalPages
      : limit > 0
        ? Math.ceil(total / limit)
        : 1;
  const hasMore =
    typeof rawMeta.hasMore === "boolean"
      ? rawMeta.hasMore
      : page < totalPages && items.length >= limit;

  return {
    data: items,
    pagination: { total, page, limit, totalPages, hasMore },
  };
}

function assertValidComplaintItem(payload: unknown): ComplaintItem {
  const item =
    payload && typeof payload === "object"
      ? (payload as { data?: unknown }).data
      : null;
  const itemId =
    item && typeof item === "object" ? (item as { id?: unknown }).id : null;
  if (typeof itemId !== "string" || itemId.trim().length === 0) {
    throw new Error("Invalid complaint response payload.");
  }
  return item as ComplaintItem;
}

function toSafeCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

function assertValidStats(payload: unknown): ComplaintStats {
  const stats =
    payload && typeof payload === "object"
      ? (payload as { data?: unknown }).data
      : null;
  if (!stats || typeof stats !== "object") {
    throw new Error("Invalid complaint stats response.");
  }
  const s = stats as Partial<ComplaintStats>;
  return {
    all: toSafeCount(s.all),
    pending: toSafeCount(s.pending),
    accepted: toSafeCount(s.accepted),
    resolved: toSafeCount(s.resolved),
    rejected: toSafeCount(s.rejected),
  };
}

export const getMyComplaintsPaginated = async (
  params?: GetMyComplaintsParams,
  signal?: AbortSignal,
): Promise<ComplaintPaginatedResponse> => {
  const queryParams = buildMyComplaintsQueryParams(params);
  const res = await api.get("/complaints/my", {
    params: queryParams,
    signal,
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintList(
    res.data,
    queryParams.page,
    queryParams.limit,
  );
};

export const getMyComplaintStats = async (
  signal?: AbortSignal,
): Promise<ComplaintStats> => {
  const res = await api.get("/complaints/my/stats", {
    signal,
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidStats(res.data);
};

export const getAllComplaintsAdminPaginated = async (
  params?: AdminGetComplaintsParams,
  signal?: AbortSignal,
): Promise<ComplaintPaginatedResponse> => {
  const queryParams = buildAdminComplaintsQueryParams(params);
  const res = await api.get("/complaints", {
    params: queryParams,
    signal,
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintList(
    res.data,
    queryParams.page,
    queryParams.limit,
  );
};

export const getAdminComplaintStats = async (
  signal?: AbortSignal,
): Promise<AdminComplaintStats> => {
  const res = await api.get("/complaints/admin/stats", {
    signal,
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  const base = assertValidStats(res.data);
  const rawByCategory = (res.data as { data?: { byCategory?: unknown } })?.data
    ?.byCategory;
  const byCategory: Record<string, number> | undefined =
    rawByCategory && typeof rawByCategory === "object"
      ? (Object.fromEntries(
          Object.entries(rawByCategory as Record<string, unknown>).filter(
            ([, val]) =>
              typeof val === "number" && Number.isFinite(val) && val >= 0,
          ),
        ) as Record<string, number>)
      : undefined;

  return {
    ...base,
    ...(byCategory ? { byCategory } : {}),
  };
};

export const getComplaintById = async (
  id: string,
  signal?: AbortSignal,
): Promise<ComplaintItem> => {
  if (!isValidComplaintUuid(id)) {
    throw new Error("Invalid complaint ID.");
  }
  const res = await api.get(`/complaints/${id.trim()}`, {
    signal,
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintItem(res.data);
};

export const createComplaint = async (
  data: CreateComplaintInput,
): Promise<ComplaintItem> => {
  const res = await api.post("/complaints", data, {
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintItem(res.data);
};

export const updateComplaint = async (
  id: string,
  data: UpdateComplaintInput,
): Promise<ComplaintItem> => {
  if (!isValidComplaintUuid(id)) {
    throw new Error("Invalid complaint ID.");
  }
  const res = await api.patch(`/complaints/${id.trim()}`, data, {
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintItem(res.data);
};

export const updateComplaintStatus = async (
  id: string,
  data: UpdateComplaintStatusInput,
): Promise<ComplaintItem> => {
  if (!isValidComplaintUuid(id)) {
    throw new Error("Invalid complaint ID.");
  }
  const res = await api.patch(`/complaints/${id.trim()}/status`, data, {
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  return assertValidComplaintItem(res.data);
};

export const deleteComplaint = async (id: string): Promise<void> => {
  if (!isValidComplaintUuid(id)) {
    throw new Error("Invalid complaint ID.");
  }
  const res = await api.delete(`/complaints/${id.trim()}`, {
    timeout: COMPLAINT_LIMITS.requestTimeoutMs,
  });
  if (!res.data?.success) {
    throw new Error("Failed to delete complaint.");
  }
};
