import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import {
  BUS_MAX_PINNED_ROUTES,
  PendingPinOp,
  isValidBusUuid,
  mergeHydratedPinnedBusIds,
  shouldRetryBusQuery,
} from "./bus-logic";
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
  const { user, isPending, isAuthenticated } = useCurrentUser();
  const direction = params?.direction;
  const includeInactiveRequested = Boolean(params?.includeInactive);
  const effectiveParams: BusScheduleQueryParams | undefined = useMemo(() => {
    if (direction === undefined && !includeInactiveRequested) {
      return undefined;
    }
    return {
      ...(direction !== undefined ? { direction } : {}),
      includeInactive:
        user?.role === "ADMIN" ? includeInactiveRequested : false,
    };
  }, [direction, includeInactiveRequested, user?.role]);

  return useQuery<BusScheduleItem[], Error>({
    queryKey: busKeys.list(effectiveParams),
    queryFn: ({ signal }) => getBusSchedules(effectiveParams, signal),
    enabled: enabled && !isPending && isAuthenticated,
    retry: shouldRetryBusQuery,
    refetchOnReconnect: true,
    ...BUS_CACHE,
  });
};

export const useBusScheduleDetail = (
  id: string | null | undefined,
  enabled = true,
) => {
  const { isPending, isAuthenticated } = useCurrentUser();
  const validId = isValidBusUuid(id) ? id.trim() : "";
  return useQuery<BusScheduleItem, Error>({
    queryKey: busKeys.detail(validId),
    queryFn: ({ signal }) => getBusScheduleById(validId, signal),
    enabled: enabled && !isPending && isAuthenticated && validId.length > 0,
    retry: shouldRetryBusQuery,
    refetchOnReconnect: true,
    ...BUS_CACHE,
  });
};

export const useCreateBusSchedule = () => {
  const qc = useQueryClient();
  return useMutation<BusScheduleItem, Error, CreateBusScheduleInput>({
    mutationFn: createBusSchedule,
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
    mutationFn: deleteBusSchedule,
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

export function usePinnedBusRoutes() {
  const { user } = useCurrentUser();
  const userId = user?.id ?? null;
  const [pinnedIdsList, setPinnedIdsList] = useState<string[]>([]);
  const pinnedIdsRef = useRef<string[]>([]);
  const hydratedRef = useRef(false);
  const pendingPinOpsRef = useRef<PendingPinOp[]>([]);

  useEffect(() => {
    let cancelled = false;
    hydratedRef.current = false;
    pendingPinOpsRef.current = [];
    pinnedIdsRef.current = [];
    setPinnedIdsList([]);

    getPinnedBusRouteIds(userId).then((loaded) => {
      if (cancelled) {
        return;
      }
      hydratedRef.current = true;
      const pending = pendingPinOpsRef.current;
      pendingPinOpsRef.current = [];

      const merged = mergeHydratedPinnedBusIds(loaded, pending);
      pinnedIdsRef.current = merged;
      setPinnedIdsList(merged);
      if (pending.length > 0) {
        void savePinnedBusRouteIds(merged, userId);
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
      const prev = pinnedIdsRef.current;
      const wasPinned = prev.includes(trimmedId);
      const nextPinned = !wasPinned;
      const next = wasPinned
        ? prev.filter((id) => id !== trimmedId)
        : [trimmedId, ...prev.filter((id) => id !== trimmedId)].slice(
            0,
            BUS_MAX_PINNED_ROUTES,
          );

      pinnedIdsRef.current = next;
      setPinnedIdsList(next);

      if (hydratedRef.current) {
        void savePinnedBusRouteIds(next, userId);
      } else {
        pendingPinOpsRef.current.push({ id: trimmedId, pinned: nextPinned });
      }

      Toast.show({
        type: "info",
        text1: wasPinned ? "Route unpinned" : "Route pinned to top",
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
