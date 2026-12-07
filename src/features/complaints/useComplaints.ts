import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createComplaint,
  deleteComplaint,
  getAdminComplaintStats,
  getAllComplaintsAdminPaginated,
  getComplaintById,
  getMyComplaintsPaginated,
  getMyComplaintStats,
  updateComplaint,
  updateComplaintStatus,
  type AdminGetComplaintsParams,
  type CreateComplaintInput,
  type GetMyComplaintsParams,
  type UpdateComplaintInput,
  type UpdateComplaintStatusInput,
} from "@/services/complaint-service";
import {
  COMPLAINT_LIMITS,
  isValidComplaintUuid,
} from "./complaint-logic";

export const complaintKeys = {
  all: ["complaints"] as const,
  myLists: () => ["complaints", "my"] as const,
  myList: (status?: string, limit: number = COMPLAINT_LIMITS.pageSize) =>
    ["complaints", "my", "infinite", status ?? "ALL", limit] as const,
  myStats: () => ["complaints", "my", "stats"] as const,
  adminLists: () => ["complaints", "admin"] as const,
  adminList: (filters?: {
    status?: string;
    category?: string;
    search?: string;
    limit?: number;
  }) =>
    [
      "complaints",
      "admin",
      "infinite",
      filters?.status ?? "ALL",
      filters?.category ?? "ALL",
      filters?.search?.trim() ?? "",
      filters?.limit ?? COMPLAINT_LIMITS.pageSize,
    ] as const,
  adminStats: () => ["complaints", "admin", "stats"] as const,
  detail: (id: string) => ["complaints", "detail", id] as const,
};

export const COMPLAINT_CACHE_CONFIG = {
  staleTime: COMPLAINT_LIMITS.staleTimeMs,
  refetchOnWindowFocus: false,
  refetchOnReconnect: true,
} as const;

export const useMyComplaintsInfinite = (
  params?: Omit<GetMyComplaintsParams, "page">,
  options?: { enabled?: boolean },
) => {
  const status = params?.status?.trim().toUpperCase() || "ALL";
  const limit = params?.limit ?? COMPLAINT_LIMITS.pageSize;

  return useInfiniteQuery({
    queryKey: complaintKeys.myList(status, limit),
    queryFn: ({ pageParam = 1, signal }) =>
      getMyComplaintsPaginated(
        {
          status: status !== "ALL" ? status : undefined,
          page: pageParam as number,
          limit,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.length > 0 &&
      lastPage.pagination.hasMore &&
      lastPage.pagination.page < COMPLAINT_LIMITS.maxPage
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: options?.enabled ?? true,
    ...COMPLAINT_CACHE_CONFIG,
  });
};

export const useMyComplaintStats = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: complaintKeys.myStats(),
    queryFn: ({ signal }) => getMyComplaintStats(signal),
    enabled: options?.enabled ?? true,
    ...COMPLAINT_CACHE_CONFIG,
  });
};

export const useAdminComplaintStats = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: complaintKeys.adminStats(),
    queryFn: ({ signal }) => getAdminComplaintStats(signal),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
};

export const useAllComplaintsAdminInfinite = (
  params?: Omit<AdminGetComplaintsParams, "page">,
  options?: { enabled?: boolean },
) => {
  const status = params?.status?.trim().toUpperCase() || "ALL";
  const category = params?.category?.trim() || "ALL";
  const search = params?.search?.trim() || "";
  const limit = params?.limit ?? COMPLAINT_LIMITS.pageSize;

  return useInfiniteQuery({
    queryKey: complaintKeys.adminList({ status, category, search, limit }),
    queryFn: ({ pageParam = 1, signal }) =>
      getAllComplaintsAdminPaginated(
        {
          status: status !== "ALL" ? status : undefined,
          category: category !== "ALL" ? category : undefined,
          search: search || undefined,
          page: pageParam as number,
          limit,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.data.length > 0 &&
      lastPage.pagination.hasMore &&
      lastPage.pagination.page < COMPLAINT_LIMITS.maxPage
        ? lastPage.pagination.page + 1
        : undefined,
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
};

export const useComplaintById = (id: string) => {
  return useQuery({
    queryKey: complaintKeys.detail(id),
    queryFn: ({ signal }) => getComplaintById(id, signal),
    enabled: isValidComplaintUuid(id),
    ...COMPLAINT_CACHE_CONFIG,
  });
};

export const useCreateComplaint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateComplaintInput) => createComplaint(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: complaintKeys.all });
    },
  });
};

export const useUpdateComplaint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateComplaintInput }) =>
      updateComplaint(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: complaintKeys.all });
      queryClient.invalidateQueries({
        queryKey: complaintKeys.detail(variables.id),
      });
    },
  });
};

/**
 * Hook to update complaint status. Supports passing { id, data } directly
 * into mutate/mutateAsync, preventing React Hook rule violations.
 */
export function useUpdateComplaintStatus(fixedId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      payload:
        | { id?: string; data: UpdateComplaintStatusInput }
        | UpdateComplaintStatusInput,
    ) => {
      const hasNestedData =
        typeof payload === "object" && payload !== null && "data" in payload;
      const targetId = hasNestedData
        ? (payload as { id?: string }).id || fixedId
        : fixedId;
      const data = hasNestedData
        ? (payload as { data: UpdateComplaintStatusInput }).data
        : (payload as UpdateComplaintStatusInput);
      if (!targetId) {
        throw new Error("Complaint ID is required to update status");
      }
      return updateComplaintStatus(targetId, data);
    },
    onSuccess: (_, variables) => {
      const hasNestedData =
        typeof variables === "object" &&
        variables !== null &&
        "data" in variables;
      const targetId = hasNestedData
        ? (variables as { id?: string }).id || fixedId
        : fixedId;
      queryClient.invalidateQueries({ queryKey: complaintKeys.all });
      if (targetId) {
        queryClient.invalidateQueries({
          queryKey: complaintKeys.detail(targetId),
        });
      }
    },
  });
}

export const useDeleteComplaint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteComplaint(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: complaintKeys.all });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
      if (id) {
        queryClient.invalidateQueries({ queryKey: complaintKeys.detail(id) });
      }
    },
  });
};
