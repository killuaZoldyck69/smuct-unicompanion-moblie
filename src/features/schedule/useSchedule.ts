import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getBusSchedulesAPI,
  createBusRouteAPI,
  deleteBusRouteAPI,
  getAcademicCalendars,
  getCurrentAcademicCalendar,
  getUpcomingAcademicEvents,
  getAdminCalendars,
  getCalendarById,
  createAcademicCalendar,
  updateAcademicCalendar,
  updateCalendarStatus,
  duplicateAcademicCalendar,
  deleteAcademicCalendar,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  importCalendarCsv,
  getTeachersDirectoryAPI,
  CreateAcademicCalendarInput,
  UpdateAcademicCalendarInput,
  CreateEventInput,
  UpdateEventInput,
  CalendarStatus,
  AcademicCalendarItem,
  AcademicCalendarListResponse,
  AcademicEventItem,
} from "@/services/schedule-service";
import { CreateBusRouteInput } from "./types";

const calendarKeys = {
  all: ["academicCalendars"] as const,
  root: ["academicCalendar"] as const,
  current: ["academicCalendar", "current"] as const,
  detail: (id: string) => ["academicCalendar", id] as const,
  adminRoot: ["adminCalendars"] as const,
  admin: (status?: CalendarStatus, limit = 20) =>
    ["adminCalendars", status ?? "all", limit] as const,
  upcoming: ["academicEvents", "upcoming"] as const,
};

const CALENDAR_CACHE = {
  staleTime: 1000 * 60 * 5,
  gcTime: 1000 * 60 * 30,
} as const;

const busKeys = {
  all: ["busSchedules"] as const,
};

// Bus Schedule

export const useBusSchedules = () =>
  useQuery({ queryKey: busKeys.all, queryFn: getBusSchedulesAPI });

export const useCreateBusRoute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBusRouteInput) => createBusRouteAPI(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

export const useDeleteBusRoute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteBusRouteAPI(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: busKeys.all }),
  });
};

// Student Calendar

export const useAcademicCalendars = (enabled = true) =>
  useQuery<AcademicCalendarItem[], Error>({
    queryKey: calendarKeys.all,
    queryFn: ({ signal }) => getAcademicCalendars(1, 25, signal),
    enabled,
    ...CALENDAR_CACHE,
  });

export const useCurrentAcademicCalendar = (enabled = true) =>
  useQuery<AcademicCalendarItem | null, Error>({
    queryKey: calendarKeys.current,
    queryFn: ({ signal }) => getCurrentAcademicCalendar(signal),
    enabled,
    ...CALENDAR_CACHE,
  });

export const useUpcomingAcademicEvents = () =>
  useQuery<AcademicEventItem[], Error>({
    queryKey: calendarKeys.upcoming,
    queryFn: ({ signal }) => getUpcomingAcademicEvents(undefined, signal),
    ...CALENDAR_CACHE,
  });

const invalidateCalendarQueries = (qc: ReturnType<typeof useQueryClient>, calendarId?: string) => {
  qc.invalidateQueries({ queryKey: calendarKeys.all });
  qc.invalidateQueries({ queryKey: calendarKeys.root });
  qc.invalidateQueries({ queryKey: calendarKeys.adminRoot });
  qc.invalidateQueries({ queryKey: calendarKeys.upcoming });
  if (calendarId) {
    qc.invalidateQueries({ queryKey: calendarKeys.detail(calendarId) });
  }
};

// Admin Calendar

export const useAdminCalendars = (
  status?: CalendarStatus,
  limit = 20,
  enabled = true,
) =>
  useInfiniteQuery<AcademicCalendarListResponse, Error>({
    queryKey: calendarKeys.admin(status, limit),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getAdminCalendars(status, pageParam as number, limit, signal),
    getNextPageParam: (lastPage) => {
      const cur = lastPage.pagination?.page ?? 1;
      const total = lastPage.pagination?.totalPages ?? 1;
      return cur < total ? cur + 1 : undefined;
    },
    enabled,
    ...CALENDAR_CACHE,
  });

export const useCalendarDetails = (id?: string) =>
  useQuery({
    queryKey: calendarKeys.detail(id ?? ""),
    queryFn: ({ signal }) => (id ? getCalendarById(id, signal) : null),
    enabled: !!id,
  });

export const useCreateCalendar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAcademicCalendarInput) => createAcademicCalendar(data),
    onSuccess: () => {
      invalidateCalendarQueries(qc);
    },
  });
};

export const useUpdateCalendar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAcademicCalendarInput }) =>
      updateAcademicCalendar(id, data),
    onSuccess: (_, { id }) => {
      invalidateCalendarQueries(qc, id);
    },
  });
};

export const useUpdateCalendarStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CalendarStatus }) =>
      updateCalendarStatus(id, status),
    onSuccess: (_, { id }) => {
      invalidateCalendarQueries(qc, id);
    },
  });
};

export const useDuplicateCalendar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => duplicateAcademicCalendar(id),
    onSuccess: () => {
      invalidateCalendarQueries(qc);
    },
  });
};

export const useDeleteCalendar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAcademicCalendar(id),
    onSuccess: () => {
      invalidateCalendarQueries(qc);
    },
  });
};

export const useCreateCalendarEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ calendarId, data }: { calendarId: string; data: CreateEventInput }) =>
      createCalendarEvent(calendarId, data),
    onSuccess: (_, { calendarId }) => {
      invalidateCalendarQueries(qc, calendarId);
    },
  });
};

export const useUpdateCalendarEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      calendarId,
      eventId,
      data,
    }: {
      calendarId: string;
      eventId: string;
      data: UpdateEventInput;
    }) => updateCalendarEvent(calendarId, eventId, data),
    onSuccess: (_, { calendarId }) => {
      invalidateCalendarQueries(qc, calendarId);
    },
  });
};

export const useDeleteCalendarEvent = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ calendarId, eventId }: { calendarId: string; eventId: string }) =>
      deleteCalendarEvent(calendarId, eventId),
    onSuccess: (_, { calendarId }) => {
      invalidateCalendarQueries(qc, calendarId);
    },
  });
};

export const useImportCalendarCsv = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ calendarId, csvContent }: { calendarId: string; csvContent: string }) =>
      importCalendarCsv(calendarId, csvContent),
    onSuccess: (_, { calendarId }) => {
      invalidateCalendarQueries(qc, calendarId);
    },
  });
};

// Teacher Directory

export const useTeachersDirectory = () =>
  useQuery({ queryKey: ["teachersDirectory"], queryFn: getTeachersDirectoryAPI });
