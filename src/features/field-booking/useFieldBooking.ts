import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  createFieldBooking,
  deleteFieldBooking,
  getAllFieldBookingsAdmin,
  getFieldSchedule,
  getFieldSettings,
  getMyFieldBookings,
  updateFieldBookingStatus,
  updateFieldSettings,
  type CreateFieldBookingInput,
  type GetBookingsQueryParams,
  type GetMyBookingsQueryParams,
  type GetScheduleQueryParams,
  type UpdateBookingStatusInput,
  type UpdateFieldSettingsInput,
} from "@/services/field-service";
import {
  FIELD_LIMITS,
  buildBookingsQueryParams,
  buildMyBookingsQueryParams,
  buildScheduleQueryParams,
} from "./field-logic";

function shouldRetryFieldQuery(failureCount: number, error: unknown): boolean {
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    return false;
  }
  return failureCount < 2;
}

function useFieldRoleFlags() {
  const { isAuthenticated, role, user } = useCurrentUser();
  const isAdmin =
    isAuthenticated && (role === "ADMIN" || user?.role === "ADMIN");
  const isMember =
    !isAdmin &&
    isAuthenticated &&
    (role === "STUDENT" ||
      role === "TEACHER" ||
      user?.role === "STUDENT" ||
      user?.role === "TEACHER");
  return { isAuthenticated, isAdmin, isMember };
}

export const fieldKeys = {
  all: ["fieldBooking"] as const,
  settings: () => [...fieldKeys.all, "settings"] as const,
  schedule: (params?: GetScheduleQueryParams) =>
    [...fieldKeys.all, "schedule", buildScheduleQueryParams(params)] as const,
  myBookings: (params?: Omit<GetMyBookingsQueryParams, "page">) =>
    [
      ...fieldKeys.all,
      "myBookings",
      buildMyBookingsQueryParams(params),
    ] as const,
  adminBookings: (params?: Omit<GetBookingsQueryParams, "page">) =>
    [
      ...fieldKeys.all,
      "adminBookings",
      buildBookingsQueryParams(params),
    ] as const,
  counts: () => [...fieldKeys.all, "counts"] as const,
};

export const useFieldSettings = (options?: { enabled?: boolean }) => {
  const { isAuthenticated } = useFieldRoleFlags();
  return useQuery({
    queryKey: fieldKeys.settings(),
    queryFn: ({ signal }) => getFieldSettings(signal),
    staleTime: FIELD_LIMITS.staleTimeMs,
    gcTime: FIELD_LIMITS.gcTimeMs,
    refetchOnReconnect: true,
    retry: shouldRetryFieldQuery,
    enabled: isAuthenticated && (options?.enabled ?? true),
  });
};

export const useFieldSchedule = (
  params?: GetScheduleQueryParams,
  options?: { enabled?: boolean },
) => {
  const { isAuthenticated } = useFieldRoleFlags();
  return useQuery({
    queryKey: fieldKeys.schedule(params),
    queryFn: ({ signal }) => getFieldSchedule(params, signal),
    staleTime: FIELD_LIMITS.staleTimeMs,
    gcTime: FIELD_LIMITS.gcTimeMs,
    refetchOnReconnect: true,
    retry: shouldRetryFieldQuery,
    enabled: isAuthenticated && (options?.enabled ?? true),
  });
};

export const useInfiniteMyFieldBookings = (
  params?: Omit<GetMyBookingsQueryParams, "page">,
  options?: { enabled?: boolean },
) => {
  const { isMember } = useFieldRoleFlags();
  return useInfiniteQuery({
    queryKey: fieldKeys.myBookings(params),
    queryFn: ({ pageParam = 1, signal }) =>
      getMyFieldBookings({ ...params, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (
        lastPage.data.length > 0 &&
        lastPage.meta.hasMore &&
        lastPage.meta.page < lastPage.meta.totalPages &&
        lastPage.meta.page < FIELD_LIMITS.maxPage
      ) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    staleTime: FIELD_LIMITS.staleTimeMs,
    gcTime: FIELD_LIMITS.gcTimeMs,
    refetchOnReconnect: true,
    retry: shouldRetryFieldQuery,
    enabled: isMember && (options?.enabled ?? true),
  });
};

export const useInfiniteAllFieldBookingsAdmin = (
  params?: Omit<GetBookingsQueryParams, "page">,
  options?: { enabled?: boolean },
) => {
  const { isAdmin } = useFieldRoleFlags();
  return useInfiniteQuery({
    queryKey: fieldKeys.adminBookings(params),
    queryFn: ({ pageParam = 1, signal }) =>
      getAllFieldBookingsAdmin({ ...params, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (
        lastPage.data.length > 0 &&
        lastPage.meta.hasMore &&
        lastPage.meta.page < lastPage.meta.totalPages &&
        lastPage.meta.page < FIELD_LIMITS.maxPage
      ) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    staleTime: FIELD_LIMITS.staleTimeMs,
    gcTime: FIELD_LIMITS.gcTimeMs,
    refetchOnReconnect: true,
    retry: shouldRetryFieldQuery,
    enabled: isAdmin && (options?.enabled ?? true),
  });
};

export const useFieldBookingCounts = (options?: { enabled?: boolean }) => {
  const { isAdmin } = useFieldRoleFlags();
  return useQuery({
    queryKey: fieldKeys.counts(),
    queryFn: async ({ signal }) => {
      const res = await getAllFieldBookingsAdmin({ limit: 1 }, signal);
      return (
        res.meta.counts ?? {
          all: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
        }
      );
    },
    staleTime: FIELD_LIMITS.staleTimeMs,
    gcTime: FIELD_LIMITS.gcTimeMs,
    refetchOnReconnect: true,
    retry: shouldRetryFieldQuery,
    enabled: isAdmin && (options?.enabled ?? true),
  });
};

export const useCreateFieldBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateFieldBookingInput) => createFieldBooking(data),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: fieldKeys.all });
    },
  });
};

export const useUpdateFieldSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateFieldSettingsInput) => updateFieldSettings(data),
    onSuccess: (updated) => {
      queryClient.setQueryData(fieldKeys.settings(), updated);
      return queryClient.invalidateQueries({ queryKey: fieldKeys.settings() });
    },
  });
};

export const useUpdateFieldBookingStatus = (fixedId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      variables:
        | UpdateBookingStatusInput
        | { id: string; data: UpdateBookingStatusInput },
    ) => {
      const targetId =
        "id" in variables ? variables.id : fixedId;
      if (!targetId) {
        throw new Error("Booking ID is required to update status");
      }
      const data = "data" in variables ? variables.data : variables;
      return updateFieldBookingStatus(targetId, data);
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: fieldKeys.all });
    },
  });
};

export const useDeleteFieldBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFieldBooking(id),
    onSuccess: () => {
      return queryClient.invalidateQueries({ queryKey: fieldKeys.all });
    },
  });
};
