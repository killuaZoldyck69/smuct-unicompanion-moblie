import api from "./api";
import {
  NoticeCategory,
  NoticeFilterCategory,
  NOTICE_REQUEST_TIMEOUT_MS,
  buildNoticesQueryParams,
  isValidNoticeUuid,
} from "@/features/notices/notice-logic";

export interface NoticeItem {
  id: string;
  referenceNo?: string | null;
  title: string;
  body: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo: string[];
  category: NoticeCategory | string;
  issueDate?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface NoticesPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
}

export interface PaginatedNoticesResponse {
  items: NoticeItem[];
  pagination: NoticesPagination;
}

export interface GetNoticesQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: NoticeFilterCategory | string;
  sortBy?: "createdAt" | "issueDate" | "title";
  sortOrder?: "asc" | "desc";
}

export interface CreateNoticeInput {
  referenceNo: string;
  title: string;
  body: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo?: string[];
  category?: NoticeCategory;
  idempotencyKey?: string;
}

export interface UpdateNoticeInput {
  referenceNo?: string;
  title?: string;
  body?: string;
  issuerName?: string;
  issuerDesignation?: string;
  copyTo?: string[];
  category?: NoticeCategory;
}

const ALLOWED_SORT_BY = new Set(["createdAt", "issueDate", "title"]);
const ALLOWED_SORT_ORDER = new Set(["asc", "desc"]);

function sanitizeQueryParams(params?: GetNoticesQueryParams) {
  const built = buildNoticesQueryParams({
    page: params?.page,
    limit: params?.limit,
    category: params?.category,
    search: params?.search,
  });

  return {
    ...built,
    ...(params?.sortBy && ALLOWED_SORT_BY.has(params.sortBy)
      ? { sortBy: params.sortBy }
      : {}),
    ...(params?.sortOrder && ALLOWED_SORT_ORDER.has(params.sortOrder)
      ? { sortOrder: params.sortOrder }
      : {}),
  };
}

function extractNoticeItemsOrThrow(payload: unknown): NoticeItem[] {
  if (!payload || typeof payload !== "object") {
    throw new Error("Malformed notices response");
  }
  const data = (payload as { data?: unknown }).data;
  if (Array.isArray(data)) {
    return data as NoticeItem[];
  }
  if (data && typeof data === "object" && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: NoticeItem[] }).items;
  }
  throw new Error("Malformed notices response");
}

/**
 * Paginated notice fetcher with server-side pagination metadata and cold-start timeout.
 */
export const getNoticesPaginated = async (
  params?: GetNoticesQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedNoticesResponse> => {
  const safeParams = sanitizeQueryParams(params);
  const res = await api.get("/notices", {
    params: safeParams,
    signal,
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
  const items = extractNoticeItemsOrThrow(res.data);

  const rawPagination = (res.data as { pagination?: NoticesPagination } | undefined)?.pagination;
  const pagination: NoticesPagination = rawPagination && typeof rawPagination === "object"
    ? rawPagination
    : {
        page: safeParams.page,
        limit: safeParams.limit,
        totalCount: items.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
        nextPage: null,
      };

  return { items, pagination };
};

/**
 * Notice array fetcher used by Home Recent Notices preview.
 */
export const getNotices = async (
  params?: GetNoticesQueryParams,
  signal?: AbortSignal,
): Promise<NoticeItem[]> => {
  const safeParams = sanitizeQueryParams(params);
  const res = await api.get("/notices", {
    params: safeParams,
    signal,
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
  return extractNoticeItemsOrThrow(res.data);
};

export const getNoticeById = async (
  id: string,
  signal?: AbortSignal,
): Promise<NoticeItem> => {
  if (!isValidNoticeUuid(id)) {
    throw new Error("Invalid notice ID");
  }
  const res = await api.get(`/notices/${id.trim()}`, {
    signal,
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
  const detail = (res.data as { data?: unknown } | undefined)?.data;
  if (!detail || typeof detail !== "object" || typeof (detail as { id?: unknown }).id !== "string") {
    throw new Error("Malformed notice detail response");
  }
  return detail as NoticeItem;
};

export const createNotice = async (
  data: CreateNoticeInput,
): Promise<NoticeItem> => {
  const res = await api.post("/notices", data, {
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
  return res.data?.data;
};

export const updateNotice = async (
  id: string,
  data: UpdateNoticeInput,
): Promise<NoticeItem> => {
  const res = await api.patch(`/notices/${id}`, data, {
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
  return res.data?.data;
};

export const deleteNotice = async (id: string): Promise<void> => {
  await api.delete(`/notices/${id}`, {
    timeout: NOTICE_REQUEST_TIMEOUT_MS,
  });
};
