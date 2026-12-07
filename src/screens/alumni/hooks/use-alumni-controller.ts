import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import Toast from "react-native-toast-message";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  deduplicateAlumniById,
  extractAlumniApiErrorMessage,
} from "@/features/alumni/alumni-logic";
import {
  useAlumniInfinite,
  useCreateAlumni,
  useUpdateAlumni,
  useDeleteAlumni,
  useBulkCreateAlumni,
} from "@/features/alumni/useAlumni";
import { AlumniItem, CreateAlumniInput } from "../types";

export function useAlumniController() {
  const {
    user: currentUser,
    isPending: isUserPending,
    isAuthenticated,
  } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin =
    !isUserPending && isAuthenticated && currentUser?.role === "ADMIN";

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null,
  );
  const [selectedAlumni, setSelectedAlumni] = useState<AlumniItem | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isAddChoiceModalOpen, setIsAddChoiceModalOpen] = useState(false);
  const [formModalState, setFormModalState] = useState<{
    visible: boolean;
    alumni: AlumniItem | null;
  }>({ visible: false, alumni: null });
  const [deleteModalState, setDeleteModalState] = useState<{
    visible: boolean;
    alumni: AlumniItem | null;
  }>({ visible: false, alumni: null });
  const [isCsvModalVisible, setIsCsvModalVisible] = useState(false);

  const mutatingRef = useRef(false);
  const selectedAlumniRef = useRef<AlumniItem | null>(null);
  const modalHandoffTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const postCloseToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  selectedAlumniRef.current = selectedAlumni;

  const clearModalHandoffTimer = useCallback(() => {
    if (modalHandoffTimerRef.current !== null) {
      clearTimeout(modalHandoffTimerRef.current);
      modalHandoffTimerRef.current = null;
    }
  }, []);

  const clearPostCloseToastTimer = useCallback(() => {
    if (postCloseToastTimerRef.current !== null) {
      clearTimeout(postCloseToastTimerRef.current);
      postCloseToastTimerRef.current = null;
    }
  }, []);

  const showPostCloseToast = useCallback(
    (params: Parameters<typeof Toast.show>[0]) => {
      clearPostCloseToastTimer();
      postCloseToastTimerRef.current = setTimeout(() => {
        postCloseToastTimerRef.current = null;
        Toast.show(params);
      }, 160);
    },
    [clearPostCloseToastTimer],
  );

  useEffect(() => {
    return () => {
      clearModalHandoffTimer();
      clearPostCloseToastTimer();
    };
  }, [clearModalHandoffTimer, clearPostCloseToastTimer]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const {
    data,
    isLoading,
    isError,
    refetch: refetchAlumni,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useAlumniInfinite({
    department: selectedDepartment,
    search: debouncedSearch,
    enabled: isAuthenticated,
  });

  const createAlumniMutation = useCreateAlumni();
  const updateAlumniMutation = useUpdateAlumni();
  const deleteAlumniMutation = useDeleteAlumni();
  const bulkCreateAlumniMutation = useBulkCreateAlumni();

  const createAlumniMutate = createAlumniMutation.mutate;
  const updateAlumniMutate = updateAlumniMutation.mutate;
  const deleteAlumniMutate = deleteAlumniMutation.mutate;
  const bulkCreateAlumniMutate = bulkCreateAlumniMutation.mutate;

  const alumniList: AlumniItem[] = useMemo(() => {
    const flattened = data?.pages.flatMap((page) => page.data) ?? [];
    return deduplicateAlumniById(flattened);
  }, [data]);

  const totalCount = data?.pages[0]?.meta?.total ?? alumniList.length;
  const showCachedRefreshError = isError && alumniList.length > 0;

  const activeSelectedAlumni = useMemo(() => {
    if (!selectedAlumni) return null;
    return alumniList.find((item) => item.id === selectedAlumni.id) ?? selectedAlumni;
  }, [selectedAlumni, alumniList]);

  const handleRefresh = useCallback(async () => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Showing cached alumni profiles.",
      });
      return;
    }
    setIsRefreshing(true);
    try {
      await refetchAlumni();
    } finally {
      setIsRefreshing(false);
    }
  }, [isOffline, refetchAlumni]);

  const handleSelectAlumni = useCallback((item: AlumniItem) => {
    setSelectedAlumni(item);
  }, []);

  const handleCloseProfileModal = useCallback(() => {
    clearModalHandoffTimer();
    setSelectedAlumni(null);
  }, [clearModalHandoffTimer]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedDepartment(null);
  }, []);

  const handleClearDepartment = useCallback(() => {
    setSelectedDepartment(null);
  }, []);

  const handleOpenFilterModal = useCallback(() => {
    setIsFilterModalOpen(true);
  }, []);

  const handleCloseFilterModal = useCallback(() => {
    setIsFilterModalOpen(false);
  }, []);

  const handleOpenAddChoice = useCallback(() => {
    setIsAddChoiceModalOpen(true);
  }, []);

  const handleCloseAddChoice = useCallback(() => {
    setIsAddChoiceModalOpen(false);
  }, []);

  const handleRetryRefresh = useCallback(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const handleEndReached = useCallback(() => {
    if (
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError &&
      !isOffline
    ) {
      fetchNextPage();
    }
  }, [
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isOffline,
    fetchNextPage,
  ]);

  const handleRetryNextPage = useCallback(() => {
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Reconnect to load more alumni.",
      });
      return;
    }
    if (!isFetchingNextPage) {
      fetchNextPage();
    }
  }, [isOffline, isFetchingNextPage, fetchNextPage]);

  const handleSelectCsvFromChoice = useCallback(() => {
    clearModalHandoffTimer();
    setIsAddChoiceModalOpen(false);
    modalHandoffTimerRef.current = setTimeout(() => {
      modalHandoffTimerRef.current = null;
      setIsCsvModalVisible(true);
    }, 120);
  }, [clearModalHandoffTimer]);

  const handleSelectManualFromChoice = useCallback(() => {
    clearModalHandoffTimer();
    setIsAddChoiceModalOpen(false);
    modalHandoffTimerRef.current = setTimeout(() => {
      modalHandoffTimerRef.current = null;
      setFormModalState({ visible: true, alumni: null });
    }, 120);
  }, [clearModalHandoffTimer]);

  const handleCloseFormModal = useCallback(() => {
    if (createAlumniMutation.isPending || updateAlumniMutation.isPending) {
      return;
    }
    setFormModalState((prev) => ({ ...prev, visible: false }));
  }, [createAlumniMutation.isPending, updateAlumniMutation.isPending]);

  const handleCloseDeleteModal = useCallback(() => {
    if (deleteAlumniMutation.isPending) {
      return;
    }
    setDeleteModalState((prev) => ({ ...prev, visible: false }));
  }, [deleteAlumniMutation.isPending]);

  const handleCloseCsvModal = useCallback(() => {
    if (bulkCreateAlumniMutation.isPending) {
      return;
    }
    setIsCsvModalVisible(false);
  }, [bulkCreateAlumniMutation.isPending]);

  const openTargetAfterProfile = useCallback(
    (openTarget: () => void) => {
      clearModalHandoffTimer();
      if (selectedAlumniRef.current) {
        setSelectedAlumni(null);
        modalHandoffTimerRef.current = setTimeout(() => {
          modalHandoffTimerRef.current = null;
          openTarget();
        }, 120);
        return;
      }
      openTarget();
    },
    [clearModalHandoffTimer],
  );

  const handleOpenEdit = useCallback(
    (item: AlumniItem) => {
      openTargetAfterProfile(() => {
        setFormModalState({ visible: true, alumni: item });
      });
    },
    [openTargetAfterProfile],
  );

  const handleOpenDelete = useCallback(
    (item: AlumniItem) => {
      openTargetAfterProfile(() => {
        setDeleteModalState({ visible: true, alumni: item });
      });
    },
    [openTargetAfterProfile],
  );

  const guardAdminOnlineMutation = useCallback(
    (actionLabel: string): boolean => {
      if (!isAdmin) return false;
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "No Internet Connection",
          text2: `Reconnect before ${actionLabel}.`,
        });
        return false;
      }
      if (mutatingRef.current) return false;
      return true;
    },
    [isAdmin, isOffline],
  );

  const handleSaveAlumni = useCallback(
    (payload: CreateAlumniInput) => {
      if (!formModalState.visible) return;
      const editingItem = formModalState.alumni;
      if (
        !guardAdminOnlineMutation(
          editingItem ? "updating an alumnus" : "adding an alumnus",
        )
      ) {
        return;
      }

      mutatingRef.current = true;
      if (editingItem) {
        updateAlumniMutate(
          { id: editingItem.id, data: payload },
          {
            onSuccess: () => {
              setFormModalState((prev) => ({ ...prev, visible: false }));
              showPostCloseToast({
                type: "success",
                text1: "Profile Updated",
                text2: `${payload.name}'s profile was updated successfully.`,
              });
            },
            onError: (err: unknown) => {
              Toast.show({
                type: "error",
                text1: "Update Failed",
                text2: extractAlumniApiErrorMessage(
                  err,
                  "Could not update alumni profile.",
                ),
              });
            },
            onSettled: () => {
              mutatingRef.current = false;
            },
          },
        );
      } else {
        createAlumniMutate(payload, {
          onSuccess: () => {
            setFormModalState((prev) => ({ ...prev, visible: false }));
            showPostCloseToast({
              type: "success",
              text1: "Alumnus Added",
              text2: `${payload.name} has been added to the alumni network.`,
            });
          },
          onError: (err: unknown) => {
            Toast.show({
              type: "error",
              text1: "Failed to Add",
              text2: extractAlumniApiErrorMessage(
                err,
                "Could not create alumni profile.",
              ),
            });
          },
          onSettled: () => {
            mutatingRef.current = false;
          },
        });
      }
    },
    [
      formModalState.visible,
      formModalState.alumni,
      guardAdminOnlineMutation,
      updateAlumniMutate,
      createAlumniMutate,
      showPostCloseToast,
    ],
  );

  const handleConfirmDelete = useCallback(() => {
    const target = deleteModalState.alumni;
    if (
      !deleteModalState.visible ||
      !target ||
      !guardAdminOnlineMutation("removing an alumnus")
    ) {
      return;
    }

    mutatingRef.current = true;
    deleteAlumniMutate(target.id, {
      onSuccess: () => {
        setDeleteModalState((prev) => ({ ...prev, visible: false }));
        showPostCloseToast({
          type: "info",
          text1: "Alumnus Removed",
          text2: `${target.name} was removed from the directory.`,
        });
      },
      onError: (err: unknown) => {
        Toast.show({
          type: "error",
          text1: "Delete Failed",
          text2: extractAlumniApiErrorMessage(
            err,
            "Could not delete alumni profile.",
          ),
        });
      },
      onSettled: () => {
        mutatingRef.current = false;
      },
    });
  }, [
    deleteModalState.visible,
    deleteModalState.alumni,
    guardAdminOnlineMutation,
    deleteAlumniMutate,
    showPostCloseToast,
  ]);

  const handleImportCsv = useCallback(
    (records: CreateAlumniInput[]) => {
      if (
        !isCsvModalVisible ||
        !guardAdminOnlineMutation("importing alumni records")
      ) {
        return;
      }

      mutatingRef.current = true;
      bulkCreateAlumniMutate(records, {
        onSuccess: (importData) => {
          const inserted = importData.insertedCount;
          const skipped = importData.skippedCount;

          setIsCsvModalVisible(false);
          if (inserted === 0 && skipped > 0) {
            showPostCloseToast({
              type: "info",
              text1: "Import Completed",
              text2: `All ${skipped} profile(s) were duplicates and were skipped.`,
            });
          } else {
            showPostCloseToast({
              type: "success",
              text1: "Bulk Import Completed",
              text2:
                skipped > 0
                  ? `Successfully imported ${inserted} alumni profiles (${skipped} duplicate(s) skipped).`
                  : `Successfully imported ${inserted} alumni profiles.`,
            });
          }
        },
        onError: (err: unknown) => {
          Toast.show({
            type: "error",
            text1: "Import Failed",
            text2: extractAlumniApiErrorMessage(
              err,
              "Failed to bulk import alumni profiles.",
            ),
          });
        },
        onSettled: () => {
          mutatingRef.current = false;
        },
      });
    },
    [
      isCsvModalVisible,
      guardAdminOnlineMutation,
      bulkCreateAlumniMutate,
      showPostCloseToast,
    ],
  );

  return {
    isAdmin,
    isOffline,
    searchQuery,
    setSearchQuery,
    selectedDepartment,
    setSelectedDepartment,
    activeSelectedAlumni,
    isRefreshing,
    isFilterModalOpen,
    isAddChoiceModalOpen,
    formModalState,
    deleteModalState,
    isCsvModalVisible,
    alumniList,
    totalCount,
    isLoading,
    isError,
    showCachedRefreshError,
    refetchAlumni,
    isFetchingNextPage,
    isFetchNextPageError,
    isSavingAlumni:
      createAlumniMutation.isPending || updateAlumniMutation.isPending,
    isDeletingAlumni: deleteAlumniMutation.isPending,
    isImportingCsv: bulkCreateAlumniMutation.isPending,
    handleRefresh,
    handleRetryRefresh,
    handleSelectAlumni,
    handleCloseProfileModal,
    handleResetFilters,
    handleClearDepartment,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleOpenAddChoice,
    handleCloseAddChoice,
    handleEndReached,
    handleRetryNextPage,
    handleSelectCsvFromChoice,
    handleSelectManualFromChoice,
    handleCloseFormModal,
    handleCloseDeleteModal,
    handleCloseCsvModal,
    handleOpenEdit,
    handleOpenDelete,
    handleSaveAlumni,
    handleConfirmDelete,
    handleImportCsv,
  };
}
