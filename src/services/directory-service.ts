import api from "./api";
import {
  DEFAULT_DIRECTORY_PAGE_LIMIT,
  MAX_DIRECTORY_PAGE_LIMIT,
  normalizeSelectedDepartments,
} from "@/features/directory/directory-logic";

export interface ConsultationSlotData {
  day?: string;
  days?: string;
  startTime?: string;
  endTime?: string;
  time?: string;
}

export interface TeacherProfileData {
  id: string;
  userId: string;
  teacherId: string;
  designation: string;
  administrativeRole?: string | null;
  department: string;
  faculty: string;
  officeRoom?: string | null;
  advisoryBatch?: number | null;
  dayOff?: string | null;
  consultationSlots?: ConsultationSlotData[] | null;
  expertiseFields?: string[] | null;
  academicQualifications?: unknown;
  linkedInUrl?: string | null;
  personalWebsiteUrl?: string | null;
}

export interface TeacherDirectoryItem {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phoneNumber?: string | null;
  bloodGroup?: string | null;
  role?: string | null;
  teacherProfile?: TeacherProfileData | null;
}

export interface TeacherPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface TeacherDirectoryQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  department?: string;
  departments?: string[];
}

export interface TeachersDirectoryResponse {
  data: TeacherDirectoryItem[];
  meta: TeacherPaginationMeta;
}

/**
 * Fetch teachers with search, multi-department filtering, and pagination.
 */
export const getTeachersDirectory = async (
  params?: TeacherDirectoryQueryParams,
): Promise<TeachersDirectoryResponse> => {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) {
    queryParams.limit = Math.max(
      1,
      Math.min(MAX_DIRECTORY_PAGE_LIMIT, params.limit),
    );
  }
  if (params?.search?.trim()) queryParams.search = params.search.trim();

  const normalizedDepartments = normalizeSelectedDepartments([
    ...(params?.departments ?? []),
    ...(params?.department ? [params.department] : []),
  ]);
  if (normalizedDepartments.length > 0) {
    queryParams.department = normalizedDepartments.join(",");
  }

  const res = await api.get("/directory/teachers", { params: queryParams });
  const rawData = res.data?.data;
  const items: TeacherDirectoryItem[] = Array.isArray(rawData) ? rawData : [];

  const meta: TeacherPaginationMeta = res.data?.meta || {
    page: params?.page || 1,
    limit: params?.limit || DEFAULT_DIRECTORY_PAGE_LIMIT,
    total: items.length,
    totalPages: 1,
    hasMore: false,
  };

  return {
    data: items,
    meta,
  };
};

/**
 * Fetch unique active departments across teachers.
 */
export const getTeacherDepartments = async (): Promise<string[]> => {
  const res = await api.get("/directory/teachers/departments");
  return Array.isArray(res.data?.data) ? res.data.data : [];
};
