import api from "./api";
import type {
  AdminUser,
  RoleAction,
  RoleStatusTag,
  TabType,
  UpdateAdminStudentProfilePayload,
  UpdateAdminTeacherProfilePayload,
} from "@/screens/admin-users/types";

export interface GetAdminUsersParams {
  page?: number;
  limit?: number;
  role?: TabType | "ADMIN";
  department?: string | null;
  tag?: RoleStatusTag;
  search?: string;
  signal?: AbortSignal;
}

export interface AdminUsersMeta {
  page: number;
  limit?: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface AdminUsersPageResponse {
  users: AdminUser[];
  meta: AdminUsersMeta;
}

export const getAdminUsers = async (
  params: GetAdminUsersParams,
): Promise<AdminUsersPageResponse> => {
  const queryParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };
  if (params.role) {
    queryParams.role = params.role;
  }
  if (params.department && params.department !== "All") {
    queryParams.department = params.department;
  }
  if (params.role === "STUDENT" && params.tag && params.tag !== "ALL") {
    queryParams.tag = params.tag;
  }
  if (params.search?.trim()) {
    queryParams.search = params.search.trim();
  }

  const response = await api.get("/users", {
    params: queryParams,
    signal: params.signal,
  });
  return {
    users: (response.data?.data ?? []) as AdminUser[],
    meta: (response.data?.meta ?? {
      page: params.page ?? 1,
      total: 0,
      totalPages: 1,
      hasMore: false,
    }) as AdminUsersMeta,
  };
};

export const restrictAdminUser = async (
  userId: string,
  isRestricted: boolean,
): Promise<Pick<AdminUser, "id" | "name" | "email" | "role" | "isRestricted"> | undefined> => {
  const response = await api.patch(`/users/${userId}/restrict`, { isRestricted });
  return response.data?.data as
    | Pick<AdminUser, "id" | "name" | "email" | "role" | "isRestricted">
    | undefined;
};

export const updateStudentSpecialRole = async (
  userId: string,
  action: RoleAction,
): Promise<{ isCR?: boolean } | undefined> => {
  const response = await api.patch(`/users/${userId}/role`, { action });
  return response.data?.data as { isCR?: boolean } | undefined;
};

export const updateTeacherPosition = async (
  userId: string,
  payload: { designation?: string; administrativeRole?: string | null },
): Promise<{ designation?: string | null; administrativeRole?: string | null } | undefined> => {
  const response = await api.patch(`/users/${userId}/teacher-position`, payload);
  return response.data?.data as
    | { designation?: string | null; administrativeRole?: string | null }
    | undefined;
};

export const updateAdminTeacherProfile = async (
  userId: string,
  payload: UpdateAdminTeacherProfilePayload,
): Promise<Partial<AdminUser> | undefined> => {
  const response = await api.patch(`/users/${userId}/teacher-profile`, payload);
  return response.data?.data as Partial<AdminUser> | undefined;
};

export const updateAdminStudentProfile = async (
  userId: string,
  payload: UpdateAdminStudentProfilePayload,
): Promise<Partial<AdminUser> | undefined> => {
  const response = await api.patch(`/users/${userId}/student-profile`, payload);
  return response.data?.data as Partial<AdminUser> | undefined;
};
