import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import { useCurrentUser } from "@/hooks/use-current-user";
import {
  createBusSchedule,
  deleteBusSchedule,
  getBusScheduleById,
  getBusSchedules,
  updateBusSchedule,
} from "@/services/bus-service";
import {
  getPinnedBusRouteIds,
  savePinnedBusRouteIds,
} from "./bus-favorites-storage";
import { BUS_MAX_PINNED_ROUTES, isValidBusUuid } from "./bus-logic";
import type {
  BusScheduleItem,
  BusScheduleQueryParams,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "./types";

export const busKeys = {
  all: ["busSchedules"] as const,
  list: (params?: BusScheduleQueryParams) =>
    [
      "busSchedules",
      params?.direction ?? "ALL",
      Boolean(params?.includeInactive),
    ] as const,
  detail: (id: string) => ["busSchedules", "detail", id] as const,
};

const BUS_CACHE = {
  staleTime: 1000 * 60 * 2,
  gcTime: 1000 * 60 * 15,
} as const;

export const useBusSchedules = (
  params?: BusScheduleQueryParams,
  enabled = true,
) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery<BusScheduleItem[], Error>({
    queryKey: busKeys.list(params),
    queryFn: ({ signal }) => getBusSchedules(params, signal),
    enabled: enabled && isAuthenticated,
    ...BUS_CACHE,
  });
};

export const useBusScheduleDetail = (
  id: string | null | undefined,
  enabled = true,
) => {
  const { isAuthenticated } = useCurrentUser();
  const validId = isValidBusUuid(id) ? id.trim() : "";
  return useQuery<BusScheduleItem, Error>({
    queryKey: busKeys.detail(validId),
    queryFn: ({ signal }) => getBusScheduleById(validId, signal),
    enabled: enabled && isAuthenticated && validId.length > 0,
    ...BUS_CACHE,
  });
};

export const useCreateBusSchedule = () => {
  const qc = useQueryClient();
  return useMutation<BusScheduleItem, Error, CreateBusScheduleInput>({
    mutationFn: (data) => createBusSchedule(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

export const useUpdateBusSchedule = () => {
  const qc = useQueryClient();
  return useMutation<
    BusScheduleItem,
    Error,
    { id: string; data: UpdateBusScheduleInput }
  >({
    mutationFn: ({ id, data }) => updateBusSchedule(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

export const useDeleteBusSchedule = () => {
  const qc = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (id) => deleteBusSchedule(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

export function usePinnedBusRoutes() {
  const { user } = useCurrentUser();
  const userId = user?.id ?? null;
  const [pinnedIdsList, setPinnedIdsList] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    getPinnedBusRouteIds(userId).then((loaded) => {
      if (!cancelled) {
        setPinnedIdsList(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const pinnedIds = useMemo(() => new Set(pinnedIdsList), [pinnedIdsList]);

  const isPinned = useCallback(
    (routeId: string) => pinnedIds.has(routeId),
    [pinnedIds],
  );

  const togglePin = useCallback(
    (routeId: string) => {
      if (!isValidBusUuid(routeId)) {
        return;
      }
      const trimmedId = routeId.trim();
      setPinnedIdsList((prev) => {
        const wasPinned = prev.includes(trimmedId);
        const next = wasPinned
          ? prev.filter((id) => id !== trimmedId)
          : [trimmedId, ...prev.filter((id) => id !== trimmedId)].slice(
              0,
              BUS_MAX_PINNED_ROUTES,
            );
        void savePinnedBusRouteIds(next, userId);
        Toast.show({
          type: "info",
          text1: wasPinned ? "Route unpinned" : "Route pinned to top",
        });
        return next;
      });
    },
    [userId],
  );

  return {
    pinnedIds,
    isPinned,
    togglePin,
  };
}
