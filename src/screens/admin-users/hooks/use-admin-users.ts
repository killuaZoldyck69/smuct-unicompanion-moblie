import { useState, useMemo, useEffect, useCallback } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import Toast from "react-native-toast-message";

import {
  getAdminUsers,
  restrictAdminUser,
  updateAdminStudentProfile,
  updateAdminTeacherProfile,
  updateStudentSpecialRole,
  updateTeacherPosition,
} from "@/services/admin-service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { THEME } from "../constants";
import { deduplicateUsersById } from "../utils";
import {
  TabType,
  RoleStatusTag,
  RoleAction,
  AdminUser,
  UpdateAdminTeacherProfilePayload,
  UpdateAdminStudentProfilePayload,
} from "../types";

export function useAdminUsers() {
  const queryClient = useQueryClient();
  const { role, isPending, isAuthenticated } = useCurrentUser();
  const { isOffline } = useNetworkStatus();

  const isAuthorizedAdmin = !isPending && isAuthenticated && role === "ADMIN";

  // Tab & Filter States
  const [activeTab, setActiveTab] = useState<TabType>("TEACHER");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [filterRoleTag, setFilterRoleTag] = useState<RoleStatusTag>("ALL");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  // Debounce search input by 350ms to minimize network traffic
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 350);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Server-side Infinite Query (enabled only once confirmed ADMIN)
  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: [
      "adminUsers",
      "infinite",
      {
        role: activeTab,
        department: selectedDepartment || "All",
        tag: activeTab === "STUDENT" ? filterRoleTag : "ALL",
        search: debouncedSearch,
      },
    ],
    queryFn: ({ pageParam = 1, signal }) =>
      getAdminUsers({
        page: pageParam,
        limit: 20,
        role: activeTab,
        department: selectedDepartment,
        tag: activeTab === "STUDENT" ? filterRoleTag : "ALL",
        search: debouncedSearch,
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta?.hasMore ? lastPage.meta.page + 1 : undefined,
    enabled: isAuthorizedAdmin,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    placeholderData: (previousData, previousQuery) => {
      const prevParams = previousQuery?.queryKey?.[2] as
        | { role?: TabType }
        | undefined;
      return prevParams?.role === activeTab ? previousData : undefined;
    },
  });

  // Flattened and deduplicated users list
  const users = useMemo(() => {
    const flattened = data?.pages.flatMap((page) => page.users) || [];
    return deduplicateUsersById(flattened);
  }, [data]);

  const invalidateSharedCaches = useCallback(() => {
    void Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] }),
      queryClient.invalidateQueries({ queryKey: ["teachersDirectory"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] }),
    ]);
  }, [queryClient]);

  const ensureOnline = useCallback((): boolean => {
    if (!isOffline) return true;
    Toast.show({
      type: "error",
      text1: "You're Offline",
      text2: "Reconnect to the internet to update user accounts.",
    });
    return false;
  }, [isOffline]);

  // Mutations
  const restrictUserMutation = useMutation({
    mutationFn: ({
      userId,
      isRestricted,
    }: {
      userId: string;
      isRestricted: boolean;
    }) => restrictAdminUser(userId, isRestricted),
    onSuccess: (_, variables) => {
      invalidateSharedCaches();
      Toast.show({
        type: "success",
        text1: variables.isRestricted
          ? "Account Restricted"
          : "Account Unrestricted",
        text2: variables.isRestricted
          ? "User has been restricted and logged out."
          : "User access has been restored.",
      });
      setSelectedUser((prev) =>
        prev && prev.id === variables.userId ? null : prev,
      );
    },
    onError: (err: unknown) =>
      Toast.show({
        type: "error",
        text1: "Action Failed",
        text2: extractApiErrorMessage(
          err,
          "Failed to update account restriction status.",
        ),
      }),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({
      userId,
      action,
    }: {
      userId: string;
      action: RoleAction;
    }) => updateStudentSpecialRole(userId, action),
    onSuccess: (_, variables) => {
      invalidateSharedCaches();
      const isCR = variables.action === "MAKE_CR";
      setSelectedUser((prev) => {
        if (!prev || prev.id !== variables.userId) return prev;
        return {
          ...prev,
          studentProfile: prev.studentProfile
            ? {
                ...prev.studentProfile,
                isCR,
              }
            : prev.studentProfile,
        };
      });
      Toast.show({
        type: "success",
        text1: isCR ? "Assigned as Class Representative" : "Role Removed",
        text2: isCR
          ? "Student designated as Class Representative."
          : "Class Representative status was cleared.",
      });
    },
    onError: (err: unknown) =>
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: extractApiErrorMessage(err, "Failed to update student role."),
      }),
  });

  const updateTeacherPositionMutation = useMutation({
    mutationFn: ({
      userId,
      designation,
      administrativeRole,
    }: {
      userId: string;
      designation?: string;
      administrativeRole?: string | null;
    }) => updateTeacherPosition(userId, { designation, administrativeRole }),
    onSuccess: (updatedTeacher, variables) => {
      invalidateSharedCaches();
      if (updatedTeacher) {
        setSelectedUser((prev) =>
          prev && prev.id === variables.userId
            ? {
                ...prev,
                teacherProfile: {
                  ...prev.teacherProfile,
                  ...updatedTeacher,
                },
              }
            : prev,
        );
      }
      Toast.show({
        type: "success",
        text1: "Faculty Position Updated",
        text2: variables.designation
          ? `Designation set to ${variables.designation}`
          : variables.administrativeRole
            ? `Leadership role set to ${variables.administrativeRole}`
            : "Leadership role cleared",
      });
    },
    onError: (err: unknown) =>
      Toast.show({
        type: "error",
        text1: "Update Failed",
        text2: extractApiErrorMessage(err, "Failed to update faculty position."),
      }),
  });

  const updateTeacherProfileMutation = useMutation({
    mutationFn: ({
      userId,
      data: payload,
    }: {
      userId: string;
      data: UpdateAdminTeacherProfilePayload;
    }) => updateAdminTeacherProfile(userId, payload),
    onSuccess: (updatedUser, variables) => {
      invalidateSharedCaches();
      if (updatedUser) {
        setSelectedUser((prev) => {
          if (!prev || prev.id !== variables.userId) return prev;
          return {
            ...prev,
            name: updatedUser.name ?? prev.name,
            phoneNumber:
              "phoneNumber" in updatedUser
                ? (updatedUser.phoneNumber ?? null)
                : prev.phoneNumber,
            bloodGroup:
              "bloodGroup" in updatedUser
                ? (updatedUser.bloodGroup ?? null)
                : prev.bloodGroup,
            teacherProfile: {
              ...prev.teacherProfile,
              ...(updatedUser.teacherProfile || {}),
            },
          };
        });
      }
      Toast.show({
        type: "success",
        text1: "Faculty Profile Updated",
        text2: "Changes saved successfully.",
      });
    },
  });

  const updateStudentProfileMutation = useMutation({
    mutationFn: ({
      userId,
      data: payload,
    }: {
      userId: string;
      data: UpdateAdminStudentProfilePayload;
    }) => updateAdminStudentProfile(userId, payload),
    onSuccess: (updatedUser, variables) => {
      invalidateSharedCaches();
      if (updatedUser) {
        setSelectedUser((prev) => {
          if (!prev || prev.id !== variables.userId) return prev;
          return {
            ...prev,
            name: updatedUser.name ?? prev.name,
            phoneNumber:
              "phoneNumber" in updatedUser
                ? (updatedUser.phoneNumber ?? null)
                : prev.phoneNumber,
            bloodGroup:
              "bloodGroup" in updatedUser
                ? (updatedUser.bloodGroup ?? null)
                : prev.bloodGroup,
            studentProfile: {
              ...prev.studentProfile,
              ...(updatedUser.studentProfile || {}),
            },
          };
        });
      }
      Toast.show({
        type: "success",
        text1: "Student Profile Updated",
        text2: "Changes saved successfully.",
      });
    },
  });

  const { mutateAsync: mutateRestrictUser } = restrictUserMutation;
  const { mutate: mutateUpdateRole } = updateRoleMutation;
  const { mutate: mutateTeacherPosition } = updateTeacherPositionMutation;
  const { mutateAsync: mutateTeacherProfile } = updateTeacherProfileMutation;
  const { mutateAsync: mutateStudentProfile } = updateStudentProfileMutation;

  // Handlers
  const handleToggleRestrict = useCallback(
    async (userId: string, currentlyRestricted?: boolean) => {
      if (!ensureOnline()) return;
      await mutateRestrictUser({
        userId,
        isRestricted: !currentlyRestricted,
      });
    },
    [ensureOnline, mutateRestrictUser],
  );

  const handleUpdateRole = useCallback(
    (userId: string, action: RoleAction) => {
      if (!ensureOnline()) return;
      mutateUpdateRole({ userId, action });
    },
    [ensureOnline, mutateUpdateRole],
  );

  const handleUpdateTeacherPosition = useCallback(
    (
      userId: string,
      positionPayload: { designation?: string; administrativeRole?: string | null },
    ) => {
      if (!ensureOnline()) return;
      mutateTeacherPosition({ userId, ...positionPayload });
    },
    [ensureOnline, mutateTeacherPosition],
  );

  const handleUpdateTeacherProfile = useCallback(
    async (userId: string, profilePayload: UpdateAdminTeacherProfilePayload) => {
      if (isOffline) {
        throw new Error(
          "You appear to be offline. Reconnect to the internet before saving changes.",
        );
      }
      return mutateTeacherProfile({
        userId,
        data: profilePayload,
      });
    },
    [isOffline, mutateTeacherProfile],
  );

  const handleUpdateStudentProfile = useCallback(
    async (userId: string, profilePayload: UpdateAdminStudentProfilePayload) => {
      if (isOffline) {
        throw new Error(
          "You appear to be offline. Reconnect to the internet before saving changes.",
        );
      }
      return mutateStudentProfile({
        userId,
        data: profilePayload,
      });
    },
    [isOffline, mutateStudentProfile],
  );

  const clearActiveFilters = useCallback(() => {
    setSelectedDepartment(null);
    setFilterRoleTag("ALL");
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedDepartment(null);
    setFilterRoleTag("ALL");
  }, []);

  const isStudentTab = activeTab === "STUDENT";
  const primaryThemeColor = isStudentTab
    ? THEME.studentPrimary
    : THEME.teacherPrimary;

  return {
    isPending,
    isAuthenticated,
    role,
    isOffline,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    selectedDepartment,
    setSelectedDepartment,
    filterRoleTag,
    setFilterRoleTag,
    isFilterModalOpen,
    setIsFilterModalOpen,
    selectedUser,
    setSelectedUser,
    users,
    isLoading,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    handleToggleRestrict,
    handleUpdateRole,
    handleUpdateTeacherPosition,
    handleUpdateTeacherProfile,
    handleUpdateStudentProfile,
    clearActiveFilters,
    resetFilters,
    isStudentTab,
    primaryThemeColor,
    isUpdatingRole: updateRoleMutation.isPending,
    isUpdatingTeacherPosition: updateTeacherPositionMutation.isPending,
    isUpdatingTeacherProfile: updateTeacherProfileMutation.isPending,
    isUpdatingStudentProfile: updateStudentProfileMutation.isPending,
    isRestrictingUser: restrictUserMutation.isPending,
  };
}
