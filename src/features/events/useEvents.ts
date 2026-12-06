import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  InfiniteData,
  QueryKey,
} from "@tanstack/react-query";
import {
  getCampusEventsPaginated,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  toggleEventInterested,
  CreateCampusEventInput,
  UpdateCampusEventInput,
  PaginatedEventsResponse,
  CampusEventItem,
  ToggleEventInterestedResponse,
} from "@/services/event-service";
import {
  EVENT_PAGE_SIZE,
  EventTabType,
  buildEventsQueryParams,
  isValidEventUuid,
} from "./event-logic";

export interface UseInfiniteCampusEventsOptions {
  tab?: EventTabType;
  category?: string;
  search?: string;
  limit?: number;
}

export const useInfiniteCampusEvents = (
  options?: UseInfiniteCampusEventsOptions,
) => {
  const normalized = buildEventsQueryParams({
    tab: options?.tab ?? "upcoming",
    category: options?.category,
    search: options?.search,
    limit: options?.limit ?? EVENT_PAGE_SIZE,
  });

  return useInfiniteQuery<PaginatedEventsResponse>({
    queryKey: [
      "campusEvents",
      "infinite",
      {
        tab: normalized.tab,
        category: normalized.category ?? "",
        search: normalized.search ?? "",
      },
    ],
    queryFn: ({ pageParam = 1, signal }) =>
      getCampusEventsPaginated(
        {
          page: pageParam as number,
          limit: normalized.limit,
          tab: normalized.tab,
          category: normalized.category,
          search: normalized.search,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage?.pagination?.hasNextPage
        ? (lastPage.pagination.nextPage ?? undefined)
        : undefined,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

export const useCampusEventById = (id: string, enabled = true) => {
  const trimmedId = id.trim();
  return useQuery({
    queryKey: ["campusEvent", trimmedId],
    queryFn: ({ signal }) => getEventById(trimmedId, signal),
    enabled: enabled && isValidEventUuid(trimmedId),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useCreateCampusEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCampusEventInput) => createEvent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campusEvents"] });
    },
  });
};

export const useUpdateCampusEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdateCampusEventInput;
    }) => updateEvent(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["campusEvents"] });
      queryClient.invalidateQueries({ queryKey: ["campusEvent", id] });
    },
  });
};

export const useDeleteCampusEvent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["campusEvents"] });
      queryClient.removeQueries({ queryKey: ["campusEvent", id] });
    },
  });
};

interface ToggleInterestedContext {
  previousLists: Array<
    [QueryKey, InfiniteData<PaginatedEventsResponse> | undefined]
  >;
  previousDetail: CampusEventItem | undefined;
}

function patchEventInterestItem(
  item: CampusEventItem,
  nextInterested: boolean,
  nextCount: number,
): CampusEventItem {
  return {
    ...item,
    isInterested: nextInterested,
    interestedCount: nextCount,
  };
}

export const useToggleEventInterested = () => {
  const queryClient = useQueryClient();
  return useMutation<
    ToggleEventInterestedResponse,
    Error,
    string,
    ToggleInterestedContext
  >({
    mutationFn: (id: string) => toggleEventInterested(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["campusEvents"] });
      await queryClient.cancelQueries({ queryKey: ["campusEvent", id] });

      const previousLists = queryClient.getQueriesData<
        InfiniteData<PaginatedEventsResponse>
      >({
        queryKey: ["campusEvents", "infinite"],
      });
      const previousDetail = queryClient.getQueryData<CampusEventItem>([
        "campusEvent",
        id,
      ]);

      queryClient.setQueriesData<InfiniteData<PaginatedEventsResponse>>(
        { queryKey: ["campusEvents", "infinite"] },
        (oldData) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => {
                if (item.id !== id) return item;
                const nextIsInterested = !item.isInterested;
                const nextCount = Math.max(
                  0,
                  (item.interestedCount ?? 0) + (nextIsInterested ? 1 : -1),
                );
                return patchEventInterestItem(item, nextIsInterested, nextCount);
              }),
              nextUpcomingEvent:
                page.nextUpcomingEvent?.id === id
                  ? patchEventInterestItem(
                      page.nextUpcomingEvent,
                      !page.nextUpcomingEvent.isInterested,
                      Math.max(
                        0,
                        (page.nextUpcomingEvent.interestedCount ?? 0) +
                          (!page.nextUpcomingEvent.isInterested ? 1 : -1),
                      ),
                    )
                  : page.nextUpcomingEvent,
            })),
          };
        },
      );

      queryClient.setQueryData<CampusEventItem>(
        ["campusEvent", id],
        (oldEvent) => {
          if (!oldEvent) return oldEvent;
          const nextIsInterested = !oldEvent.isInterested;
          return patchEventInterestItem(
            oldEvent,
            nextIsInterested,
            Math.max(
              0,
              (oldEvent.interestedCount ?? 0) + (nextIsInterested ? 1 : -1),
            ),
          );
        },
      );

      return { previousLists, previousDetail };
    },
    onError: (_err, id, context) => {
      if (!context) return;
      for (const [queryKey, data] of context.previousLists) {
        queryClient.setQueryData(queryKey, data);
      }
      queryClient.setQueryData(["campusEvent", id], context.previousDetail);
    },
    onSuccess: (serverResult, id) => {
      queryClient.setQueriesData<InfiniteData<PaginatedEventsResponse>>(
        { queryKey: ["campusEvents", "infinite"] },
        (oldData) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === id
                  ? patchEventInterestItem(
                      item,
                      serverResult.isInterested,
                      serverResult.interestedCount,
                    )
                  : item,
              ),
              nextUpcomingEvent:
                page.nextUpcomingEvent?.id === id
                  ? patchEventInterestItem(
                      page.nextUpcomingEvent,
                      serverResult.isInterested,
                      serverResult.interestedCount,
                    )
                  : page.nextUpcomingEvent,
            })),
          };
        },
      );
      queryClient.setQueryData<CampusEventItem>(
        ["campusEvent", id],
        (oldEvent) =>
          oldEvent
            ? patchEventInterestItem(
                oldEvent,
                serverResult.isInterested,
                serverResult.interestedCount,
              )
            : oldEvent,
      );
    },
    onSettled: (_, __, id) => {
      queryClient.invalidateQueries({ queryKey: ["campusEvents"] });
      queryClient.invalidateQueries({ queryKey: ["campusEvent", id] });
    },
  });
};
