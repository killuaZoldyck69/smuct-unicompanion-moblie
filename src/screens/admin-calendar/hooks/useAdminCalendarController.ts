import { useEffect, useMemo, useRef, useState } from "react";
import { BackHandler } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  AcademicCalendarItem,
  AcademicEventItem,
  CalendarStatus,
  CreateAcademicCalendarInput,
  CreateEventInput,
  UpdateEventInput,
  exportCalendarCsv,
  getCalendarApiErrorMessage,
} from "@/services/calendar-service";
import {
  useAdminCalendars,
  useCalendarDetails,
  useCreateCalendar,
  useCreateCalendarEvent,
  useDeleteCalendar,
  useDeleteCalendarEvent,
  useDuplicateCalendar,
  useImportCalendarCsv,
  useUpdateCalendar,
  useUpdateCalendarEvent,
  useUpdateCalendarStatus,
} from "@/features/schedule/useSchedule";
import { groupEventsChronologically } from "../utils/grouping";
import { shareOrDownloadCsv } from "../utils/csv-file-io";
import { ConfirmModalVariant } from "../components/AdminConfirmModal";
import { CalendarMetaInput } from "../components/CsvImportModal";

export interface AdminConfirmState {
  visible: boolean;
  variant: ConfirmModalVariant;
  title: string;
  message: string;
  targetBadge?: string;
  targetBadgeIcon?: React.ComponentProps<typeof Feather>["name"];
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
}

export function useAdminCalendarController() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { role, isPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const [currentView, setCurrentView] = useState<"LIST" | "DETAIL">("LIST");
  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>(null);
  const [selectedStatusTab, setSelectedStatusTab] = useState<"ALL" | CalendarStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("ALL");

  const [isMethodChoiceOpen, setIsMethodChoiceOpen] = useState(false);
  const [isManualCreateOpen, setIsManualCreateOpen] = useState(false);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isEditAudienceOpen, setIsEditAudienceOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<AdminConfirmState | null>(null);

  const [isNodeInspectorOpen, setIsNodeInspectorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicEventItem | null>(null);
  const [defaultWeekNumber, setDefaultWeekNumber] = useState<number | null | undefined>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const pageSize = 20;

  const isAdmin = !isPending && role === "ADMIN";
  const {
    data: adminPages,
    isLoading: isLoadingCalendars,
    isError: isErrorCalendars,
    isFetchingNextPage: isFetchingNextCalendars,
    hasNextPage: hasMoreCalendars,
    fetchNextPage: fetchNextCalendarsPage,
    isRefetching: isRefetchingCalendars,
    refetch: refetchCalendars,
  } = useAdminCalendars(
    selectedStatusTab === "ALL" ? undefined : selectedStatusTab,
    pageSize,
    isAdmin,
  );

  const calendars = useMemo(() => {
    const pages = adminPages?.pages ?? [];
    const seen = new Set<string>();
    const merged: AcademicCalendarItem[] = [];
    for (const pageData of pages) {
      for (const item of pageData.data ?? []) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
    }
    return merged;
  }, [adminPages]);

  const firstPagination = adminPages?.pages[0]?.pagination;
  const statusCounts = firstPagination?.counts;
  const allTermsCount = statusCounts?.all ?? firstPagination?.total ?? calendars.length;
  const activeTermsCount = useMemo(
    () => statusCounts?.published ?? calendars.filter((c) => c.status === "PUBLISHED").length,
    [statusCounts?.published, calendars],
  );
  const draftTermsCount = useMemo(
    () => statusCounts?.draft ?? calendars.filter((c) => c.status === "DRAFT").length,
    [statusCounts?.draft, calendars],
  );
  const archivedTermsCount = useMemo(
    () => statusCounts?.archived ?? calendars.filter((c) => c.status === "ARCHIVED").length,
    [statusCounts?.archived, calendars],
  );

  const statusTabs: Array<{ key: "ALL" | CalendarStatus; label: string }> = [
    { key: "ALL", label: `ALL (${allTermsCount})` },
    { key: "PUBLISHED", label: `Active (${activeTermsCount})` },
    { key: "DRAFT", label: `Draft (${draftTermsCount})` },
    { key: "ARCHIVED", label: `Archived (${archivedTermsCount})` },
  ];

  const filteredCalendars = useMemo(() => {
    let list = calendars;
    if (selectedStatusTab !== "ALL") {
      list = list.filter((c) => c.status === selectedStatusTab);
    }
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.title?.toLowerCase().includes(q) ||
          c.semester?.toLowerCase().includes(q) ||
          c.academicYear?.toString().includes(q) ||
          c.targetPrograms?.some((p) => p.toLowerCase().includes(q)) ||
          c.targetFaculties?.some((f) => f.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [calendars, selectedStatusTab, searchQuery]);

  useEffect(() => {
    const onHardwareBackPress = () => {
      if (currentView === "DETAIL") {
        setCurrentView("LIST");
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener("hardwareBackPress", onHardwareBackPress);
    return () => backSub.remove();
  }, [currentView]);

  const defaultTabBarStyle = useMemo(
    () => ({
      position: "absolute" as const,
      bottom: insets.bottom > 0 ? insets.bottom + 16 : 24,
      marginHorizontal: 20,
      height: 68,
      backgroundColor: "#131b2e",
      borderRadius: 24,
      borderTopWidth: 0,
      elevation: 10,
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 24,
      paddingBottom: 0,
      paddingTop: 0,
    }),
    [insets.bottom],
  );

  useEffect(() => {
    if (!navigation || typeof navigation.setOptions !== "function") return;
    navigation.setOptions({
      tabBarStyle: currentView === "DETAIL" ? { display: "none" } : defaultTabBarStyle,
    });
    return () => {
      navigation.setOptions({ tabBarStyle: defaultTabBarStyle });
    };
  }, [currentView, navigation, defaultTabBarStyle]);

  useEffect(() => {
    if (currentView === "DETAIL" && !selectedCalendarId && calendars.length > 0) {
      const active = calendars.find((c) => c.status === "PUBLISHED") || calendars[0];
      setSelectedCalendarId(active.id);
    }
  }, [currentView, calendars, selectedCalendarId]);

  const {
    data: selectedCalendar,
    isLoading: isLoadingCalendarDetail,
    isError: isErrorCalendarDetail,
    refetch: refetchCalendarDetail,
  } = useCalendarDetails(selectedCalendarId || undefined);

  const createCalendarMutation = useCreateCalendar();
  const updateCalendarMutation = useUpdateCalendar();
  const updateStatusMutation = useUpdateCalendarStatus();
  const duplicateCalendarMutation = useDuplicateCalendar();
  const deleteCalendarMutation = useDeleteCalendar();
  const createEventMutation = useCreateCalendarEvent();
  const updateEventMutation = useUpdateCalendarEvent();
  const deleteEventMutation = useDeleteCalendarEvent();
  const importCsvMutation = useImportCalendarCsv();
  const isExportingRef = useRef(false);

  const allEvents = useMemo(
    () => selectedCalendar?.events ?? [],
    [selectedCalendar?.events],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: allEvents.length,
      CLASS: 0,
      EXAM: 0,
      HOLIDAY: 0,
      DEADLINE: 0,
      REGISTRATION: 0,
      MAKEUP_CLASS: 0,
      RESULT: 0,
      ACADEMIC: 0,
      OTHER: 0,
    };
    allEvents.forEach((ev) => {
      counts[ev.category] = (counts[ev.category] ?? 0) + 1;
    });
    return counts;
  }, [allEvents]);

  const filteredEvents = useMemo(
    () =>
      selectedCategoryFilter !== "ALL"
        ? allEvents.filter((ev) => ev.category === selectedCategoryFilter)
        : allEvents,
    [allEvents, selectedCategoryFilter],
  );

  const weekGroups = useMemo(
    () => groupEventsChronologically(filteredEvents),
    [filteredEvents],
  );

  const guardOnlineMutation = (actionLabel: string): boolean => {
    if (!isOffline) return true;
    Toast.show({
      type: "error",
      text1: "Offline Mode",
      text2: `Connect to the internet to ${actionLabel}.`,
    });
    return false;
  };

  const handleOpenDetail = (id: string) => {
    setSelectedCalendarId(id);
    setCurrentView("DETAIL");
  };

  const handleLoadMoreCalendars = () => {
    if (isOffline || !hasMoreCalendars || isFetchingNextCalendars || isLoadingCalendars) {
      return;
    }
    void fetchNextCalendarsPage();
  };

  const isRefreshingCalendars = isRefetchingCalendars && !isFetchingNextCalendars;

  const handleRefreshCalendars = () => {
    if (!isOffline) {
      void refetchCalendars();
    }
  };

  const handleStatusChange = async (
    targetCalendarId: string,
    status: CalendarStatus,
  ) => {
    if (updateStatusMutation.isPending) return;
    if (!guardOnlineMutation("update calendar status")) return;
    try {
      await updateStatusMutation.mutateAsync({ id: targetCalendarId, status });
      Toast.show({
        type: "success",
        text1: "Status Updated",
        text2: `Academic calendar is now ${status}.`,
      });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Status Update Failed",
        text2: getCalendarApiErrorMessage(err, "Could not update calendar status."),
      });
    }
  };

  const handleArchiveCalendar = () => {
    if (!selectedCalendar) return;
    const isArchived = selectedCalendar.status === "ARCHIVED";
    const badgeText =
      `${selectedCalendar.semester} ${selectedCalendar.academicYear || ""}`.trim() ||
      selectedCalendar.title;

    setConfirmModal({
      visible: true,
      variant: isArchived ? "revert" : "archive",
      title: isArchived ? "Restore Academic Calendar" : "Archive Academic Calendar",
      targetBadge: badgeText,
      targetBadgeIcon: isArchived ? "rotate-ccw" : "archive",
      message: isArchived
        ? `Restoring "${selectedCalendar.title}" will move it back to Draft status so it can be managed and published.`
        : `Archiving "${selectedCalendar.title}" will hide it from active student and faculty dashboards while keeping historical archives. You can unarchive it anytime.`,
      confirmLabel: isArchived ? "Restore to Draft" : "Archive Calendar",
      onConfirm: async () => {
        setConfirmModal(null);
        await handleStatusChange(
          selectedCalendar.id,
          isArchived ? "DRAFT" : "ARCHIVED",
        );
      },
    });
  };

  const handleDuplicateCalendar = async (id: string) => {
    if (duplicateCalendarMutation.isPending) return;
    if (!guardOnlineMutation("clone a calendar")) return;
    try {
      const cloned = await duplicateCalendarMutation.mutateAsync(id);
      Toast.show({
        type: "success",
        text1: "Calendar Cloned",
        text2: "Duplicated into a fresh Draft.",
      });
      setIsDuplicateModalOpen(false);
      if (cloned?.id) {
        handleOpenDetail(cloned.id);
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Clone Failed",
        text2: getCalendarApiErrorMessage(err, "Failed to clone academic calendar."),
      });
    }
  };

  const handleDeleteCalendar = async (id: string) => {
    if (deleteCalendarMutation.isPending) return;
    if (!guardOnlineMutation("delete a calendar")) return;
    try {
      await deleteCalendarMutation.mutateAsync(id);
      Toast.show({
        type: "info",
        text1: "Calendar Deleted",
        text2: "Academic calendar removed.",
      });
      if (selectedCalendarId === id) {
        setCurrentView("LIST");
        setSelectedCalendarId(null);
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: getCalendarApiErrorMessage(err, "Failed to delete calendar."),
      });
    }
  };

  const handleCreateManualCalendar = async (payload: CreateAcademicCalendarInput) => {
    if (!guardOnlineMutation("create a calendar")) {
      throw new Error(
        "You are currently offline. Please reconnect to create a calendar.",
      );
    }
    const created = await createCalendarMutation.mutateAsync(payload);
    Toast.show({ type: "success", text1: "Draft Calendar Created" });
    if (created?.id) {
      handleOpenDetail(created.id);
    }
    return created?.id;
  };

  const handleExportCsv = async (
    targetCalendarId?: string,
    targetSemester?: string,
    targetAcademicYear?: number,
  ) => {
    if (isExportingRef.current) return;
    if (!guardOnlineMutation("export CSV schedules")) return;
    const exportId = targetCalendarId || selectedCalendarId;
    if (!exportId) return;

    const exportSemester =
      targetSemester || selectedCalendar?.semester || "academic_calendar";
    const exportYear = targetAcademicYear || selectedCalendar?.academicYear;

    isExportingRef.current = true;
    try {
      const csvData = await exportCalendarCsv(exportId);
      const safeName = `${exportSemester}${exportYear ? `_${exportYear}` : ""}`
        .trim()
        .replace(/\s+/g, "_");

      const outcome = await shareOrDownloadCsv({
        filename: `${safeName}.csv`,
        content: csvData,
        dialogTitle: `Export ${exportSemester}`,
      });
      if (outcome === "saved") {
        Toast.show({ type: "success", text1: "CSV Saved Locally" });
      } else if (outcome === "downloaded") {
        Toast.show({ type: "success", text1: "CSV Export Downloaded" });
      }
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Export Failed",
        text2: getCalendarApiErrorMessage(err, "Failed to export schedule CSV."),
      });
    } finally {
      isExportingRef.current = false;
    }
  };

  const handleSaveEvent = async (payload: CreateEventInput | UpdateEventInput) => {
    if (!guardOnlineMutation("save event changes")) {
      throw new Error("You are currently offline. Please reconnect to save changes.");
    }
    if (!selectedCalendarId) return;

    try {
      if (editingEvent) {
        await updateEventMutation.mutateAsync({
          calendarId: selectedCalendarId,
          eventId: editingEvent.id,
          data: payload,
        });
        Toast.show({ type: "success", text1: "Node Updated Successfully" });
      } else {
        await createEventMutation.mutateAsync({
          calendarId: selectedCalendarId,
          data: payload as CreateEventInput,
        });
        Toast.show({ type: "success", text1: "Node Added to Timeline" });
      }
      setIsNodeInspectorOpen(false);
    } catch (err: unknown) {
      const msg = getCalendarApiErrorMessage(err, "Failed to save event node.");
      Toast.show({ type: "error", text1: "Save Failed", text2: msg });
      throw new Error(msg);
    }
  };

  const handleDeleteEvent = async (
    eventId: string,
    title: string,
  ): Promise<boolean> => {
    if (deleteEventMutation.isPending) return false;
    if (!guardOnlineMutation("delete an event")) return false;
    if (!selectedCalendarId) return false;
    try {
      await deleteEventMutation.mutateAsync({ calendarId: selectedCalendarId, eventId });
      Toast.show({ type: "info", text1: `"${title}" removed` });
      return true;
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Delete Failed",
        text2: getCalendarApiErrorMessage(err, "Failed to delete event."),
      });
      return false;
    }
  };

  const promptDeleteEvent = (eventId: string, title: string) => {
    setConfirmModal({
      visible: true,
      variant: "delete",
      title: "Delete Event Node",
      targetBadge: title,
      targetBadgeIcon: "calendar",
      message: `Are you sure you want to permanently remove "${title}" from the academic schedule?`,
      confirmLabel: "Delete Event",
      onConfirm: async () => {
        setConfirmModal(null);
        await handleDeleteEvent(eventId, title);
      },
    });
  };

  const handleOpenAddEvent = (weekNum?: number | null) => {
    setEditingEvent(null);
    setDefaultWeekNumber(weekNum);
    setIsNodeInspectorOpen(true);
  };

  const handleOpenEditEvent = (event: AcademicEventItem) => {
    setEditingEvent(event);
    setDefaultWeekNumber(event.weekNumber);
    setIsNodeInspectorOpen(true);
  };

  const handleSaveAudience = async (payload: {
    title?: string;
    semester?: string;
    academicYear?: number;
    targetFaculties: string[];
    targetPrograms: string[];
    semesterDuration: string;
    targetBatch: string;
  }) => {
    if (!guardOnlineMutation("update calendar audience")) {
      throw new Error("You are currently offline. Please reconnect to update audience.");
    }
    if (!selectedCalendarId) return;
    try {
      await updateCalendarMutation.mutateAsync({ id: selectedCalendarId, data: payload });
      Toast.show({ type: "success", text1: "Calendar Settings Updated" });
      setIsEditAudienceOpen(false);
    } catch (err: unknown) {
      const msg = getCalendarApiErrorMessage(err, "Failed to update calendar audience.");
      Toast.show({ type: "error", text1: "Update Failed", text2: msg });
      throw new Error(msg);
    }
  };

  const handleCommitCsvImport = async (
    csvContent: string,
    meta?: CalendarMetaInput,
  ) => {
    if (!guardOnlineMutation("import a CSV schedule")) {
      throw new Error("You are currently offline. Please reconnect to import CSV schedules.");
    }
    let createdCalendarId: string | null = null;
    try {
      if (selectedCalendarId) {
        await importCsvMutation.mutateAsync({
          calendarId: selectedCalendarId,
          csvContent,
        });
        Toast.show({ type: "success", text1: "Schedule Imported Successfully" });
      } else {
        const currentYear = new Date().getFullYear();
        const sem = meta?.semester || "Summer";
        const year = meta?.academicYear || currentYear;
        const duration = meta?.semesterDuration || "6 Months";
        const defaultTitle = `${sem} Semester ${year}${duration === "4 Months" ? " (4-Month)" : ""}`;
        const title = meta?.title?.trim() || defaultTitle;

        const newCal = await createCalendarMutation.mutateAsync({
          title,
          semester: sem,
          academicYear: year,
          semesterDuration: duration,
          targetFaculties: meta?.targetFaculties || [],
          targetPrograms: meta?.targetPrograms || [],
          targetBatch: meta?.targetBatch || undefined,
          status: "DRAFT",
        });
        createdCalendarId = newCal.id;

        await importCsvMutation.mutateAsync({
          calendarId: newCal.id,
          csvContent,
        });
        Toast.show({
          type: "success",
          text1: "Calendar Created",
          text2: `"${title}" draft schedule populated from CSV.`,
        });
        handleOpenDetail(newCal.id);
      }
    } catch (err: unknown) {
      if (createdCalendarId) {
        await deleteCalendarMutation.mutateAsync(createdCalendarId).catch(() => {});
      }
      const msg = getCalendarApiErrorMessage(err, "Failed to import schedule from CSV.");
      Toast.show({ type: "error", text1: "Import Failed", text2: msg });
      throw new Error(msg);
    }
  };

  return {
    role,
    isPending,
    isOffline,
    currentView,
    setCurrentView,
    selectedCalendarId,
    setSelectedCalendarId,
    selectedStatusTab,
    setSelectedStatusTab,
    searchQuery,
    setSearchQuery,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    isMethodChoiceOpen,
    setIsMethodChoiceOpen,
    isManualCreateOpen,
    setIsManualCreateOpen,
    isDuplicateModalOpen,
    setIsDuplicateModalOpen,
    isCsvModalOpen,
    setIsCsvModalOpen,
    isEditAudienceOpen,
    setIsEditAudienceOpen,
    confirmModal,
    setConfirmModal,
    isNodeInspectorOpen,
    setIsNodeInspectorOpen,
    editingEvent,
    defaultWeekNumber,
    isPreviewOpen,
    setIsPreviewOpen,
    calendars,
    hasMoreCalendars: Boolean(hasMoreCalendars),
    isFetchingNextCalendars,
    isRefreshingCalendars,
    handleLoadMoreCalendars,
    handleRefreshCalendars,
    statusTabs,
    filteredCalendars,
    isLoadingCalendars,
    isErrorCalendars,
    refetchCalendars,
    selectedCalendar,
    isLoadingCalendarDetail,
    isErrorCalendarDetail,
    refetchCalendarDetail,
    isCloning: duplicateCalendarMutation.isPending,
    categoryCounts,
    filteredEvents,
    weekGroups,
    handleOpenDetail,
    handleStatusChange,
    handleArchiveCalendar,
    handleDuplicateCalendar,
    handleDeleteCalendar,
    handleCreateManualCalendar,
    handleExportCsv,
    handleSaveEvent,
    handleDeleteEvent,
    promptDeleteEvent,
    handleOpenAddEvent,
    handleOpenEditEvent,
    handleSaveAudience,
    handleCommitCsvImport,
  };
}
