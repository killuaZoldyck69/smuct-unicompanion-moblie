import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  createBloodPost,
  deleteBloodPost,
  getBloodFeedPaginated,
  getBloodPostById,
  reportBloodPost,
  resolveBloodPost,
  respondBloodPost,
} from "@/services/blood-service";
import {
  BLOOD_LIMITS,
  buildBloodFeedQueryParams,
  isValidBloodUuid,
} from "./blood-logic";
import type {
  BloodFeedResponse,
  BloodPostItem,
  CreateBloodPostInput,
  GetBloodFeedParams,
  ReportBloodPostInput,
  RespondBloodPostInput,
} from "./types";

export const bloodKeys = {
  all: ["bloodPosts"] as const,
  feed: (params?: GetBloodFeedParams) =>
    ["bloodPosts", "feed", buildBloodFeedQueryParams(params)] as const,
  detail: (id: string) => ["bloodPosts", "detail", id] as const,
};

export function removeBloodPostFromFeedCaches(
  queryClient: QueryClient,
  postId: string,
): void {
  queryClient.setQueriesData<InfiniteData<BloodFeedResponse>>(
    { queryKey: ["bloodPosts", "feed"] },
    (existing) => {
      if (!existing || !Array.isArray(existing.pages)) return existing;
      const hasMatch = existing.pages.some(
        (page) =>
          Array.isArray(page.posts) &&
          page.posts.some((post) => post.id === postId),
      );
      if (!hasMatch) return existing;
      return {
        ...existing,
        pages: existing.pages.map((page) => {
          if (
            !Array.isArray(page.posts) ||
            !page.posts.some((post) => post.id === postId)
          ) {
            return page;
          }
          return {
            ...page,
            posts: page.posts.filter((post) => post.id !== postId),
          };
        }),
      };
    },
  );
}

export const useInfiniteBloodFeed = (
  params?: Omit<GetBloodFeedParams, "page">,
  options?: { enabled?: boolean },
) => {
  const normalizedParams = buildBloodFeedQueryParams(params);
  return useInfiniteQuery<BloodFeedResponse, Error>({
    queryKey: ["bloodPosts", "feed", normalizedParams],
    queryFn: ({ pageParam = 1, signal }) =>
      getBloodFeedPaginated(
        {
          ...params,
          page: pageParam as number,
        },
        signal,
      ),
    enabled: options?.enabled ?? true,
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = lastPage?.meta?.page ?? 1;
      const totalPages = lastPage?.meta?.totalPages ?? 1;
      const hasMore = lastPage?.meta?.hasMore ?? page < totalPages;
      if (hasMore && page < totalPages && page < BLOOD_LIMITS.maxPage) {
        return page + 1;
      }
      return undefined;
    },
    staleTime: BLOOD_LIMITS.staleTimeMs,
    gcTime: 1000 * 60 * 15,
    refetchOnReconnect: true,
    placeholderData: keepPreviousData,
  });
};

export const useBloodPostById = (id?: string) => {
  const safeId = typeof id === "string" ? id.trim() : "";
  return useQuery<BloodPostItem, Error>({
    queryKey: bloodKeys.detail(safeId),
    queryFn: ({ signal }) => getBloodPostById(safeId, signal),
    enabled: isValidBloodUuid(safeId),
    staleTime: BLOOD_LIMITS.staleTimeMs,
    gcTime: 1000 * 60 * 15,
    refetchOnReconnect: true,
  });
};

export const useCreateBloodPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBloodPostInput) => createBloodPost(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bloodKeys.all });
    },
  });
};

export const useRespondBloodPost = (postId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RespondBloodPostInput) =>
      respondBloodPost(postId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bloodKeys.all });
      queryClient.invalidateQueries({ queryKey: bloodKeys.detail(postId) });
    },
  });
};

export const useResolveBloodPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => resolveBloodPost(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: bloodKeys.all });
      queryClient.invalidateQueries({ queryKey: bloodKeys.detail(id) });
    },
  });
};

export const useDeleteBloodPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBloodPost(id),
    onSuccess: (_, id) => {
      removeBloodPostFromFeedCaches(queryClient, id);
      queryClient.removeQueries({ queryKey: bloodKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: bloodKeys.all });
    },
  });
};

export const useReportBloodPost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      postId,
      input,
    }: {
      postId: string;
      input: ReportBloodPostInput;
    }) => reportBloodPost(postId, input),
    onSuccess: (_res, variables) => {
      removeBloodPostFromFeedCaches(queryClient, variables.postId);
      queryClient.removeQueries({
        queryKey: bloodKeys.detail(variables.postId),
      });
      queryClient.invalidateQueries({ queryKey: bloodKeys.all });
      queryClient.invalidateQueries({ queryKey: ["adminForumReports"] });
    },
  });
};
