import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  getTeachersDirectory,
  getTeacherDepartments,
  TeachersDirectoryResponse,
} from "@/services/directory-service";
import {
  DEFAULT_DIRECTORY_PAGE_LIMIT,
  MAX_DIRECTORY_PAGE_LIMIT,
  normalizeSelectedDepartments,
} from "./directory-logic";

export interface UseInfiniteTeachersOptions {
  search?: string;
  departments?: string[];
  department?: string;
  limit?: number;
}

/**
 * Infinite query for Teachers Directory.
 * Supports server-side debounced search, multi-department filtering, and pagination.
 */
export const useInfiniteTeachersDirectory = (
  options?: UseInfiniteTeachersOptions,
) => {
  const search = options?.search?.trim() || "";
  const departments = normalizeSelectedDepartments([
    ...(options?.departments ?? []),
    ...(options?.department ? [options.department] : []),
  ]);
  const limit = Math.max(
    1,
    Math.min(
      MAX_DIRECTORY_PAGE_LIMIT,
      options?.limit || DEFAULT_DIRECTORY_PAGE_LIMIT,
    ),
  );

  return useInfiniteQuery<TeachersDirectoryResponse>({
    queryKey: ["teachersDirectory", "infinite", { search, departments, limit }],
    queryFn: async ({ pageParam = 1 }) => {
      return getTeachersDirectory({
        page: pageParam as number,
        limit,
        search: search || undefined,
        departments: departments.length > 0 ? departments : undefined,
      });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta?.hasMore) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 15,
  });
};

/**
 * Query for active distinct teacher departments.
 */
export const useTeacherDepartments = () => {
  return useQuery<string[]>({
    queryKey: ["teachersDirectory", "departments"],
    queryFn: getTeacherDepartments,
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  });
};
