import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  HUB_MAX_ADMIN_PAGE,
  isValidHubUuid,
  shouldRetryHubQuery,
} from "./hub-core-logic";
import {
  addAnnouncementComment,
  archiveHub,
  bulkGrade,
  createAnnouncement,
  createAssessment,
  createClassNotice,
  createHub,
  createResource,
  deleteAnnouncement,
  deleteAnnouncementComment,
  deleteAssessment,
  deleteClassNotice,
  deleteHub,
  deleteResource,
  deleteReview,
  editReview,
  getAnnouncementsPaginated,
  getAssessments,
  getAssessmentSubmissions,
  getAvailableTeachersPaginated,
  getHubDetails,
  getMyHubs,
  getMyHubsCgpa,
  getMyHubsExams,
  getMyHubsList,
  getMyHubsSchedule,
  getResources,
  getReviews,
  gradeSubmission,
  joinHub,
  removeMember,
  submitAssessment,
  submitReview,
  toggleLiveClass,
  unsubmitAssessment,
  updateAnnouncement,
  updateAnnouncementComment,
  updateAssessment,
  updateHub,
  updateMemberRole,
  updateReviewSettings,
} from "@/services/hub-service";
import type {
  CreateAnnouncementInput,
  CreateAssessmentInput,
  CreateClassNoticeInput,
  CreateHubInput,
  CreateResourceInput,
  EditReviewInput,
  SubmitAssessmentInput,
  SubmitReviewInput,
  UnsubmitAssessmentInput,
  UpdateAssessmentInput,
  UpdateHubInput,
} from "./types";

export const useMyHubs = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs"],
    queryFn: ({ signal }) => getMyHubs(signal),
    enabled: isAuthenticated && enabled,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useMyHubsList = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "list"],
    queryFn: ({ signal }) => getMyHubsList(signal),
    enabled: isAuthenticated && enabled,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useMyHubsSchedule = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "schedule"],
    queryFn: ({ signal }) => getMyHubsSchedule(signal),
    enabled: isAuthenticated && enabled,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useMyHubsExams = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "exams"],
    queryFn: ({ signal }) => getMyHubsExams(signal),
    enabled: isAuthenticated && enabled,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useMyHubsCgpa = (enabled = false) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "cgpa"],
    queryFn: ({ signal }) => getMyHubsCgpa(signal),
    enabled: isAuthenticated && enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnReconnect: true,
  });
};

export const useHubDetails = (hubId: string, enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["hubDetails", hubId],
    queryFn: ({ signal }) => getHubDetails(hubId, signal),
    enabled: isAuthenticated && enabled && isValidHubUuid(hubId),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useAvailableTeachersInfinite = (filters?: {
  search?: string;
  department?: string;
  enabled?: boolean;
}) => {
  const { isAuthenticated } = useCurrentUser();
  const search = filters?.search?.trim() || "";
  const department = filters?.department?.trim() || "";
  const isEnabled = isAuthenticated && (filters?.enabled ?? true);

  return useInfiniteQuery({
    queryKey: ["availableTeachers", "infinite", search, department],
    queryFn: async ({ pageParam = 1, signal }) =>
      getAvailableTeachersPaginated(
        {
          page: pageParam,
          limit: 15,
          search: search || undefined,
          department: department || undefined,
        },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta?.hasMore && lastPage.meta.page < HUB_MAX_ADMIN_PAGE) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    enabled: isEnabled,
    staleTime: 1000 * 60 * 3,
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useCreateHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateHubInput) => createHub(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
  });
};

export const useJoinHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (joinCode: string) => joinHub(joinCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useUpdateHub = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateHubInput) => updateHub(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useArchiveHub = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (isArchived: boolean) => archiveHub(hubId, isArchived),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useDeleteHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hubId: string) => deleteHub(hubId),
    onSuccess: (_, hubId) => {
      queryClient.removeQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.removeQueries({ queryKey: ["announcements", hubId] });
      queryClient.removeQueries({ queryKey: ["assessments", hubId] });
      queryClient.removeQueries({ queryKey: ["submissions", hubId] });
      queryClient.removeQueries({ queryKey: ["resources", hubId] });
      queryClient.removeQueries({ queryKey: ["reviews", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
  });
};

export const useUpdateMemberRole = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: string }) =>
      updateMemberRole(hubId, memberId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export type RemoveMemberMutationInput =
  | string
  | { memberId: string; isSelf?: boolean };

export const useRemoveMember = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RemoveMemberMutationInput) => {
      const memberId = typeof input === "string" ? input : input.memberId;
      return removeMember(hubId, memberId);
    },
    onSuccess: (_, input) => {
      const isSelf = typeof input === "object" && Boolean(input.isSelf);
      if (isSelf) {
        queryClient.removeQueries({ queryKey: ["hubDetails", hubId] });
        queryClient.removeQueries({ queryKey: ["announcements", hubId] });
        queryClient.removeQueries({ queryKey: ["assessments", hubId] });
        queryClient.removeQueries({ queryKey: ["submissions", hubId] });
        queryClient.removeQueries({ queryKey: ["resources", hubId] });
        queryClient.removeQueries({ queryKey: ["reviews", hubId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      }
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useAssessments = (hubId: string) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["assessments", hubId],
    queryFn: ({ signal }) => getAssessments(hubId, signal),
    enabled: isAuthenticated && isValidHubUuid(hubId),
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useCreateAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAssessmentInput) => createAssessment(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useUpdateAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      assessmentId,
      payload,
    }: {
      assessmentId: string;
      payload: UpdateAssessmentInput;
    }) => updateAssessment(hubId, assessmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useDeleteAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assessmentId: string) => deleteAssessment(hubId, assessmentId),
    onSuccess: (_data, assessmentId) => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.removeQueries({
        queryKey: ["submissions", hubId, assessmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useAssessmentSubmissions = (
  hubId: string,
  assessmentId: string,
) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["submissions", hubId, assessmentId],
    queryFn: ({ signal }) =>
      getAssessmentSubmissions(hubId, assessmentId, signal),
    enabled:
      isAuthenticated &&
      isValidHubUuid(hubId) &&
      isValidHubUuid(assessmentId),
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useSubmitAssessment = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: string | SubmitAssessmentInput) =>
      submitAssessment(hubId, assessmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({
        queryKey: ["submissions", hubId, assessmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useUnsubmitAssessment = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload?: UnsubmitAssessmentInput) =>
      unsubmitAssessment(hubId, assessmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({
        queryKey: ["submissions", hubId, assessmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useGradeSubmission = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      submissionId,
      marks,
      feedback,
      studentId,
    }: {
      submissionId: string;
      marks: number;
      feedback?: string;
      studentId?: string;
    }) =>
      gradeSubmission(hubId, submissionId, marks, feedback, {
        studentId,
        assessmentId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", hubId, assessmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
    },
  });
};

export const useBulkGrade = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (grades: { studentId: string; marks: number; feedback?: string }[]) =>
      bulkGrade(hubId, assessmentId, grades),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["submissions", hubId, assessmentId],
      });
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
    },
  });
};

export const useResources = (
  hubId: string,
  filters?: { isStudentNote?: boolean; category?: string },
) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["resources", hubId, filters?.isStudentNote, filters?.category],
    queryFn: ({ signal }) => getResources(hubId, filters, signal),
    enabled: isAuthenticated && isValidHubUuid(hubId),
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useCreateResource = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateResourceInput) => createResource(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources", hubId] });
    },
  });
};

export const useDeleteResource = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resourceId: string) => deleteResource(hubId, resourceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources", hubId] });
    },
  });
};

export const useAnnouncementsInfinite = (hubId: string, limit: number = 20) => {
  const { isAuthenticated } = useCurrentUser();
  return useInfiniteQuery({
    queryKey: ["announcements", hubId, limit],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getAnnouncementsPaginated(hubId, { page: pageParam, limit }, signal),
    getNextPageParam: (lastPage) =>
      lastPage.meta.page < lastPage.meta.totalPages
        ? lastPage.meta.page + 1
        : undefined,
    enabled: isAuthenticated && isValidHubUuid(hubId),
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useCreateAnnouncement = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAnnouncementInput) => createAnnouncement(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useUpdateAnnouncement = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      announcementId,
      data,
    }: {
      announcementId: string;
      data: Partial<CreateAnnouncementInput>;
    }) => updateAnnouncement(hubId, announcementId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useDeleteAnnouncement = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (announcementId: string) =>
      deleteAnnouncement(hubId, announcementId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useAddAnnouncementComment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      announcementId,
      content,
      parentId,
    }: {
      announcementId: string;
      content: string;
      parentId?: string | null;
    }) => addAnnouncementComment(hubId, announcementId, content, parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useUpdateAnnouncementComment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      announcementId,
      commentId,
      content,
    }: {
      announcementId: string;
      commentId: string;
      content: string;
    }) => updateAnnouncementComment(hubId, announcementId, commentId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useDeleteAnnouncementComment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      announcementId,
      commentId,
    }: {
      announcementId: string;
      commentId: string;
    }) => deleteAnnouncementComment(hubId, announcementId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useReviews = (hubId: string) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["reviews", hubId],
    queryFn: ({ signal }) => getReviews(hubId, signal),
    enabled: isAuthenticated && isValidHubUuid(hubId),
    retry: shouldRetryHubQuery,
    refetchOnReconnect: true,
  });
};

export const useSubmitReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SubmitReviewInput) => submitReview(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};

export const useEditReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EditReviewInput) => editReview(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};

export const useDeleteReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteReview(hubId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};

export const useUpdateReviewSettings = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { isReviewOpen: boolean; reviewQuestions: string[] }) =>
      updateReviewSettings(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
    },
  });
};

export const useToggleLiveClass = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ isLive, meetUrl }: { isLive: boolean; meetUrl?: string }) =>
      toggleLiveClass(hubId, isLive, meetUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useCreateClassNotice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      hubId,
      data,
    }: {
      hubId: string;
      data: CreateClassNoticeInput;
    }) => createClassNotice(hubId, data),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({
        queryKey: ["hubDetails", variables.hubId],
      });
    },
  });
};

export const useDeleteClassNotice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ hubId, noticeId }: { hubId: string; noticeId: string }) =>
      deleteClassNotice(hubId, noticeId),
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({
        queryKey: ["hubDetails", variables.hubId],
      });
    },
  });
};
