import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getNotices,
  getNoticesPaginated,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
  GetNoticesQueryParams,
  PaginatedNoticesResponse,
} from "@/services/notice-service";
import { isValidNoticeUuid } from "./notice-logic";
import { CreateNoticeInput, UpdateNoticeInput } from "./types";

/**
 * Standard query for campus notices (used across home preview widget).
 */
export const useNotices = (params?: GetNoticesQueryParams) => {
  return useQuery({
    queryKey: ["notices", params],
    queryFn: ({ signal }) => getNotices(params, signal),
    staleTime: 1000 * 60,
  });
};

/**
 * Infinite query for paginated campus notices with server-side search and filtering.
 */
export const useInfiniteNotices = (
  params?: Omit<GetNoticesQueryParams, "page">,
) => {
  return useInfiniteQuery<PaginatedNoticesResponse>({
    queryKey: ["notices", "infinite", params],
    queryFn: ({ pageParam = 1, signal }) =>
      getNoticesPaginated({ ...params, page: pageParam as number }, signal),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage
        ? lastPage.pagination.page + 1
        : undefined,
    initialPageParam: 1,
    staleTime: 1000 * 60,
  });
};

export const useNoticeById = (id: string) => {
  return useQuery({
    queryKey: ["notice", id],
    queryFn: ({ signal }) => getNoticeById(id, signal),
    enabled: isValidNoticeUuid(id),
    staleTime: 1000 * 60,
  });
};

export const useCreateNotice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateNoticeInput) => createNotice(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
  });
};

export const useUpdateNotice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateNoticeInput }) =>
      updateNotice(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      queryClient.invalidateQueries({ queryKey: ["notice", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
  });
};

export const useDeleteNotice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteNotice(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["notices"] });
      queryClient.invalidateQueries({ queryKey: ["notice", id] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
  });
};
