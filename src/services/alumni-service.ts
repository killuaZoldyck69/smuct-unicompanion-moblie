import api from "./api";
import {
  ALUMNI_REQUEST_TIMEOUT_MS,
  buildAlumniQueryParams,
  isValidAlumniUuid,
} from "@/features/alumni/alumni-logic";

export interface AlumniItem {
  id: string;
  studentId?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  department: string;
  batch: string;
  graduationYear: number;
  degree?: string | null;
  currentCompany?: string | null;
  currentPosition?: string | null;
  skills: string[];
  linkedInUrl?: string | null;
  personalWebsiteUrl?: string | null;
  image?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateAlumniInput {
  studentId?: string | null;
  name: string;
  department: string;
  batch: string;
  graduationYear: number;
  degree?: string | null;
  currentCompany?: string | null;
  currentPosition?: string | null;
  skills?: string[];
  linkedInUrl?: string | null;
  personalWebsiteUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  image?: string | null;
}

export interface AlumniQueryParams {
  page?: number;
  limit?: number;
  department?: string | null;
  search?: string | null;
}

export interface AlumniPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface AlumniPaginatedResponse {
  data: AlumniItem[];
  meta: AlumniPaginationMeta;
}

export interface AlumniDepartmentItem {
  department: string;
  count: number;
}

export interface BulkCreateAlumniSkippedRecord {
  name: string;
  studentId?: string | null;
  email?: string | null;
  reason: string;
}

export interface BulkCreateAlumniResult {
  totalReceived: number;
  insertedCount: number;
  skippedCount: number;
  skippedRecords: BulkCreateAlumniSkippedRecord[];
}

export const getAlumniPaginated = async (
  params?: AlumniQueryParams,
  signal?: AbortSignal,
): Promise<AlumniPaginatedResponse> => {
  const queryParams = buildAlumniQueryParams(params);
  const res = await api.get("/alumni", {
    params: queryParams,
    signal,
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });

  const rawData = res.data?.data;
  if (!Array.isArray(rawData)) {
    throw new Error("Invalid alumni directory response.");
  }
  const items: AlumniItem[] = rawData;
  const meta: AlumniPaginationMeta = res.data?.meta ?? {
    page: queryParams.page,
    limit: queryParams.limit,
    total: items.length,
    totalPages: items.length > 0 ? 1 : 0,
    hasMore: false,
  };

  return { data: items, meta };
};

export const getAlumniDepartments = async (
  signal?: AbortSignal,
): Promise<AlumniDepartmentItem[]> => {
  const res = await api.get("/alumni/departments", {
    signal,
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const getAlumniById = async (
  id: string,
  signal?: AbortSignal,
): Promise<AlumniItem> => {
  if (!isValidAlumniUuid(id)) {
    throw new Error("Invalid alumni ID");
  }
  const res = await api.get(`/alumni/${id.trim()}`, {
    signal,
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
  const profile = res.data?.data;
  if (!profile || typeof profile.id !== "string") {
    throw new Error("Invalid alumni profile response.");
  }
  return profile;
};

export const createAlumni = async (
  data: CreateAlumniInput,
): Promise<AlumniItem> => {
  const res = await api.post("/alumni", data, {
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
  const profile = res.data?.data;
  if (!profile || typeof profile.id !== "string") {
    throw new Error("Invalid alumni save response.");
  }
  return profile;
};

export const updateAlumni = async (
  id: string,
  data: Partial<CreateAlumniInput>,
): Promise<AlumniItem> => {
  if (!isValidAlumniUuid(id)) {
    throw new Error("Invalid alumni ID");
  }
  const res = await api.patch(`/alumni/${id.trim()}`, data, {
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
  const profile = res.data?.data;
  if (!profile || typeof profile.id !== "string") {
    throw new Error("Invalid alumni save response.");
  }
  return profile;
};

export const deleteAlumni = async (id: string): Promise<void> => {
  if (!isValidAlumniUuid(id)) {
    throw new Error("Invalid alumni ID");
  }
  await api.delete(`/alumni/${id.trim()}`, {
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
};

export const bulkCreateAlumni = async (
  data: CreateAlumniInput[],
): Promise<BulkCreateAlumniResult> => {
  const res = await api.post("/alumni/bulk", data, {
    timeout: ALUMNI_REQUEST_TIMEOUT_MS,
  });
  const result = res.data?.data ?? res.data;
  if (
    !result ||
    typeof result !== "object" ||
    typeof result.insertedCount !== "number" ||
    typeof result.skippedCount !== "number"
  ) {
    throw new Error("Invalid bulk import response.");
  }
  return result;
};
