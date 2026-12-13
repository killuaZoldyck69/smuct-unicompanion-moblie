import api from "./api";
import {
  BUS_REQUEST_TIMEOUT_MS,
  buildBusQueryParams,
  isValidBusUuid,
} from "@/features/bus/bus-logic";
import type {
  BusDirection,
  BusDirectionFilter,
  BusOperatingDay,
  BusScheduleItem,
  BusScheduleQueryParams,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
} from "@/features/bus/types";

export type {
  BusDirection,
  BusDirectionFilter,
  BusOperatingDay,
  BusScheduleItem,
  BusScheduleQueryParams,
  CreateBusScheduleInput,
  UpdateBusScheduleInput,
};

export async function getBusSchedules(
  params?: BusScheduleQueryParams,
  signal?: AbortSignal,
): Promise<BusScheduleItem[]> {
  const queryParams = buildBusQueryParams(params);
  const res = await api.get<{ data?: BusScheduleItem[] }>("/buses", {
    params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
    signal,
    timeout: BUS_REQUEST_TIMEOUT_MS,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function getBusScheduleById(
  id: string,
  signal?: AbortSignal,
): Promise<BusScheduleItem> {
  if (!isValidBusUuid(id)) {
    throw new Error("Invalid bus schedule ID");
  }
  const res = await api.get<{ data?: BusScheduleItem }>(
    `/buses/${encodeURIComponent(id.trim())}`,
    {
      signal,
      timeout: BUS_REQUEST_TIMEOUT_MS,
    },
  );
  if (!res.data?.data) {
    throw new Error("Bus schedule not found");
  }
  return res.data.data;
}

export async function createBusSchedule(
  data: CreateBusScheduleInput,
): Promise<BusScheduleItem> {
  const res = await api.post<{ data?: BusScheduleItem }>("/buses", data, {
    timeout: BUS_REQUEST_TIMEOUT_MS,
  });
  if (!res.data?.data) {
    throw new Error("Failed to create bus schedule");
  }
  return res.data.data;
}

export async function updateBusSchedule(
  id: string,
  data: UpdateBusScheduleInput,
): Promise<BusScheduleItem> {
  if (!isValidBusUuid(id)) {
    throw new Error("Invalid bus schedule ID");
  }
  const res = await api.patch<{ data?: BusScheduleItem }>(
    `/buses/${encodeURIComponent(id.trim())}`,
    data,
    {
      timeout: BUS_REQUEST_TIMEOUT_MS,
    },
  );
  if (!res.data?.data) {
    throw new Error("Failed to update bus schedule");
  }
  return res.data.data;
}

export async function deleteBusSchedule(id: string): Promise<void> {
  if (!isValidBusUuid(id)) {
    throw new Error("Invalid bus schedule ID");
  }
  await api.delete(`/buses/${encodeURIComponent(id.trim())}`, {
    timeout: BUS_REQUEST_TIMEOUT_MS,
  });
}
