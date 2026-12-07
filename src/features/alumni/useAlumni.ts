import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getAlumniPaginated,
  getAlumniDepartments,
  getAlumniById,
  createAlumni,
  updateAlumni,
  deleteAlumni,
  bulkCreateAlumni,
  CreateAlumniInput,
} from "@/services/alumni-service";
import {
  ALUMNI_GC_TIME_MS,
  ALUMNI_MAX_PAGE,
  ALUMNI_PAGE_SIZE,
  ALUMNI_STALE_TIME_MS,
  isValidAlumniUuid,
} from "./alumni-logic";

export const ALUMNI_CACHE_CONFIG = {
  staleTime: ALUMNI_STALE_TIME_MS,
  gcTime: ALUMNI_GC_TIME_MS,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: true,
} as const;

export interface UseAlumniInfiniteFilters {
  department?: string | null;
  search?: string | null;
  enabled?: boolean;
}

export const useAlumniInfinite = (filters?: UseAlumniInfiniteFilters) => {
  const department = filters?.department || null;
  const search = filters?.search?.trim() || "";
  const enabled = filters?.enabled ?? true;

  return useInfiniteQuery({
    queryKey: ["alumniDirectory", "infinite", department, search],
    queryFn: ({ pageParam = 1, signal }) =>
      getAlumniPaginated(
        {
          page: pageParam as number,
          limit: ALUMNI_PAGE_SIZE,
          department,
          search: search || undefined,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.length > 0 &&
      lastPage.meta?.hasMore &&
      lastPage.meta.page < ALUMNI_MAX_PAGE
        ? lastPage.meta.page + 1
        : undefined,
    enabled,
    ...ALUMNI_CACHE_CONFIG,
  });
};

export const useAlumniDepartments = (enabled = true) => {
  return useQuery({
    queryKey: ["alumniDirectory", "departments"],
    queryFn: ({ signal }) => getAlumniDepartments(signal),
    enabled,
    ...ALUMNI_CACHE_CONFIG,
  });
};

export const useAlumniById = (id: string) => {
  return useQuery({
    queryKey: ["alumni", id],
    queryFn: ({ signal }) => getAlumniById(id, signal),
    enabled: isValidAlumniUuid(id),
    ...ALUMNI_CACHE_CONFIG,
  });
};

export const useCreateAlumni = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAlumniInput) => createAlumni(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alumniDirectory"] });
    },
  });
};

type UpdateAlumniWithIdArgs = { id: string; data: Partial<CreateAlumniInput> };
type UpdateAlumniArgs = UpdateAlumniWithIdArgs | Partial<CreateAlumniInput>;

function isUpdateWithIdArgs(
  args: UpdateAlumniArgs,
): args is UpdateAlumniWithIdArgs {
  return (
    typeof args === "object" &&
    args !== null &&
    "id" in args &&
    typeof args.id === "string" &&
    "data" in args &&
    typeof args.data === "object" &&
    args.data !== null
  );
}

export const useUpdateAlumni = (optionalId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: UpdateAlumniArgs) => {
      if (isUpdateWithIdArgs(args)) {
        return updateAlumni(args.id, args.data);
      }
      if (optionalId) {
        return updateAlumni(optionalId, args);
      }
      throw new Error("Alumni ID is required for update.");
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["alumniDirectory"] });
      const targetId = isUpdateWithIdArgs(variables) ? variables.id : optionalId;
      if (targetId) {
        queryClient.invalidateQueries({ queryKey: ["alumni", targetId] });
      }
    },
  });
};

export const useDeleteAlumni = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAlumni(id),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["alumniDirectory"] });
      queryClient.removeQueries({ queryKey: ["alumni", deletedId] });
    },
  });
};

export const useBulkCreateAlumni = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAlumniInput[]) => bulkCreateAlumni(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alumniDirectory"] });
    },
  });
};
