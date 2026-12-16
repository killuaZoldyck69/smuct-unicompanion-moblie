import { api } from "@/services/api";
import type { HubListAssessmentSummary } from "@/features/hubs/types";

const HUB_ADMIN_TIMEOUT_MS = 45_000;
const MAX_ADMIN_HUBS_PAGE = 200;
const MAX_ADMIN_HUBS_LIMIT = 50;

export interface AdminCourseHubsParams {
  search?: string;
  department?: string;
  status?: "ALL" | "ACTIVE" | "ARCHIVED";
  page?: number;
  limit?: number;
}

export interface AdminCourseHubTeacher {
  id: string;
  name?: string | null;
  image?: string | null;
  teacherProfile?: {
    department?: string | null;
    designation?: string | null;
  } | null;
}

export interface AdminCourseHubMemberSummary {
  id?: string;
  role: string;
  user?: AdminCourseHubTeacher | null;
}

export interface AdminCourseHubItem {
  id: string;
  courseCode?: string | null;
  courseName?: string | null;
  department?: string | null;
  batch?: string | null;
  section?: string | null;
  semesterNumber?: number | null;
  termOffer?: string | null;
  credit?: number | null;
  isArchived?: boolean;
  isClassLive?: boolean;
  createdAt?: string;
  members?: AdminCourseHubMemberSummary[];
  assessments?: HubListAssessmentSummary[];
  _count?: {
    members?: number;
    assessments?: number;
    resources?: number;
  };
}

export interface AdminCourseHubEntry {
  id: string;
  role: "ADMIN";
  hub: AdminCourseHubItem;
}

export interface AdminCourseHubsResponse {
  hubs: AdminCourseHubEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  meta: {
    totalActive: number;
    totalArchived: number;
    availableDepartments: string[];
  };
}

export const fetchAdminCourseHubs = async (
  params: AdminCourseHubsParams = {},
  signal?: AbortSignal,
): Promise<AdminCourseHubsResponse> => {
  const queryParams = new URLSearchParams();

  if (params.search && params.search.trim()) {
    queryParams.append("search", params.search.trim().slice(0, 100));
  }
  if (
    params.department &&
    params.department.trim() &&
    params.department.toUpperCase() !== "ALL"
  ) {
    queryParams.append("department", params.department.trim().slice(0, 100));
  }
  if (params.status && params.status !== "ALL") {
    queryParams.append("status", params.status);
  }
  if (params.page !== undefined) {
    const safePage = Math.min(
      MAX_ADMIN_HUBS_PAGE,
      Math.max(1, Math.floor(Number(params.page) || 1)),
    );
    queryParams.append("page", String(safePage));
  }
  if (params.limit !== undefined) {
    const safeLimit = Math.min(
      MAX_ADMIN_HUBS_LIMIT,
      Math.max(1, Math.floor(Number(params.limit) || 15)),
    );
    queryParams.append("limit", String(safeLimit));
  }

  const queryString = queryParams.toString();
  const url = queryString
    ? `/admin/course-hubs?${queryString}`
    : "/admin/course-hubs";

  const response = await api.get(url, {
    signal,
    timeout: HUB_ADMIN_TIMEOUT_MS,
  });
  const payload = response.data?.data as Partial<AdminCourseHubsResponse> | undefined;
  return {
    hubs: Array.isArray(payload?.hubs) ? payload.hubs : [],
    pagination: payload?.pagination ?? {
      page: params.page ?? 1,
      limit: params.limit ?? 15,
      total: 0,
      totalPages: 1,
      hasMore: false,
    },
    meta: payload?.meta ?? {
      totalActive: 0,
      totalArchived: 0,
      availableDepartments: [],
    },
  };
};

