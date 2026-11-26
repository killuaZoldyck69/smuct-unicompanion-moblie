import { api } from "@/services/api";

const HUB_ADMIN_TIMEOUT_MS = 45_000;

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
  _count?: {
    members?: number;
    assessments?: number;
    announcements?: number;
  };
}

export interface AdminCourseHubsResponse {
  hubs: AdminCourseHubItem[];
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
    queryParams.append("search", params.search.trim());
  }
  if (
    params.department &&
    params.department.trim() &&
    params.department.toUpperCase() !== "ALL"
  ) {
    queryParams.append("department", params.department.trim());
  }
  if (params.status && params.status !== "ALL") {
    queryParams.append("status", params.status);
  }
  if (params.page) {
    queryParams.append("page", String(params.page));
  }
  if (params.limit) {
    queryParams.append("limit", String(params.limit));
  }

  const queryString = queryParams.toString();
  const url = queryString
    ? `/admin/course-hubs?${queryString}`
    : "/admin/course-hubs";

  const response = await api.get(url, {
    signal,
    timeout: HUB_ADMIN_TIMEOUT_MS,
  });
  return response.data?.data;
};

