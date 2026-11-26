import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import {
  getMyHubsAPI,
  getMyHubsList,
  getMyHubsCgpa,
  getMyHubsExams,
  getMyHubsSchedule,
  getHubDetailsAPI,
  getAvailableTeachersPaginatedAPI,
  createHubAPI,
  joinHubAPI,
  updateHubAPI,
  archiveHubAPI,
  deleteHubAPI,
  updateMemberRoleAPI,
  removeMemberAPI,
  getAssessmentsAPI,
  createAssessmentAPI,
  updateAssessmentAPI,
  deleteAssessmentAPI,
  getAssessmentSubmissionsAPI,
  submitAssessmentAPI,
  unsubmitAssessmentAPI,
  gradeSubmissionAPI,
  bulkGradeAPI,
  getResourcesAPI,
  createResourceAPI,
  getAnnouncementsAPI,
  createAnnouncementAPI,
  addAnnouncementCommentAPI,
  updateAnnouncementCommentAPI,
  deleteAnnouncementCommentAPI,
  getDiscussionsAPI,
  createDiscussionAPI,
  replyDiscussionAPI,
  getReviewsAPI,
  submitReviewAPI,
  editReviewAPI,
  deleteReviewAPI,
  updateReviewSettingsAPI,
  updateAnnouncementAPI,
  deleteAnnouncementAPI,
  deleteResourceAPI,
  toggleLiveClassAPI,
  createClassNotice,
  deleteClassNotice,
  type CreateClassNoticeInput,
} from "@/services/hub-service";
import {
  CreateHubInput,
  UpdateHubInput,
  CreateAssessmentInput,
  SubmitAssessmentInput,
  CreateResourceInput,
  CreateAnnouncementInput,
  CreateDiscussionInput,
  SubmitReviewInput,
  EditReviewInput,
} from "./types";

export const useMyHubs = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs"],
    queryFn: ({ signal }) => getMyHubsAPI(signal),
    enabled: isAuthenticated && enabled,
  });
};

export const useMyHubsList = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "list"],
    queryFn: ({ signal }) => getMyHubsList(signal),
    enabled: isAuthenticated && enabled,
  });
};

export const useMyHubsSchedule = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "schedule"],
    queryFn: ({ signal }) => getMyHubsSchedule(signal),
    enabled: isAuthenticated && enabled,
  });
};

export const useMyHubsExams = (enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["myHubs", "exams"],
    queryFn: ({ signal }) => getMyHubsExams(signal),
    enabled: isAuthenticated && enabled,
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
  });
};

export const useHubDetails = (hubId: string, enabled = true) => {
  const { isAuthenticated } = useCurrentUser();
  return useQuery({
    queryKey: ["hubDetails", hubId],
    queryFn: ({ signal }) => getHubDetailsAPI(hubId, signal),
    enabled: isAuthenticated && enabled && !!hubId,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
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
    queryFn: async ({ pageParam = 1, signal }) => {
      return await getAvailableTeachersPaginatedAPI(
        {
          page: pageParam as number,
          limit: 15,
          search: search || undefined,
          department: department || undefined,
        },
        signal,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (lastPage.meta?.hasMore) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    enabled: isEnabled,
    staleTime: 1000 * 60 * 3,
  });
};

export const useCreateHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateHubInput) => createHubAPI(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useJoinHub = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (joinCode: string) => joinHubAPI(joinCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useUpdateHub = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateHubInput) => updateHubAPI(hubId, data),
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
    mutationFn: (isArchived: boolean) => archiveHubAPI(hubId, isArchived),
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
    mutationFn: (hubId: string) => deleteHubAPI(hubId),
    onSuccess: (_, hubId) => {
      queryClient.removeQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useUpdateMemberRole = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: string }) =>
      updateMemberRoleAPI(hubId, memberId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

export const useRemoveMember = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (memberId: string) => removeMemberAPI(hubId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hubDetails", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
      queryClient.invalidateQueries({ queryKey: ["adminCourseHubs"] });
    },
  });
};

// --- Assessments Hooks ---
export const useAssessments = (hubId: string) => {
  return useQuery({
    queryKey: ["assessments", hubId],
    queryFn: () => getAssessmentsAPI(hubId),
    enabled: !!hubId,
  });
};

export const useCreateAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAssessmentInput) => createAssessmentAPI(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useUpdateAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assessmentId, payload }: { assessmentId: string; payload: any }) =>
      updateAssessmentAPI(hubId, assessmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useDeleteAssessment = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assessmentId: string) => deleteAssessmentAPI(hubId, assessmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useAssessmentSubmissions = (assessmentId: string) => {
  return useQuery({
    queryKey: ["submissions", assessmentId],
    queryFn: () => getAssessmentSubmissionsAPI(assessmentId),
    enabled: !!assessmentId,
  });
};

export const useSubmitAssessment = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: string | SubmitAssessmentInput) =>
      submitAssessmentAPI(assessmentId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["submissions", assessmentId] });
    },
  });
};

export const useUnsubmitAssessment = (hubId: string, assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unsubmitAssessmentAPI(hubId, assessmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessments", hubId] });
      queryClient.invalidateQueries({ queryKey: ["submissions", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["myHubs"] });
    },
  });
};

export const useGradeSubmission = (assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      submissionId,
      marks,
      feedback,
    }: {
      submissionId: string;
      marks: number;
      feedback?: string;
    }) => gradeSubmissionAPI(submissionId, marks, feedback),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
    },
  });
};

export const useBulkGrade = (assessmentId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (grades: { studentId: string; marks: number; feedback?: string }[]) =>
      bulkGradeAPI(assessmentId, grades),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["submissions", assessmentId] });
      queryClient.invalidateQueries({ queryKey: ["assessments"] });
    },
  });
};

// --- Resources Hooks ---
export const useResources = (
  hubId: string,
  filters?: { isStudentNote?: boolean; category?: string },
) => {
  return useQuery({
    queryKey: ["resources", hubId, filters?.isStudentNote, filters?.category],
    queryFn: () => getResourcesAPI(hubId, filters),
    enabled: !!hubId,
  });
};

export const useCreateResource = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateResourceInput) => createResourceAPI(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources", hubId] });
    },
  });
};

export const useDeleteResource = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (resourceId: string) => deleteResourceAPI(hubId, resourceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources", hubId] });
    },
  });
};

// --- Content Hooks ---
export const useAnnouncements = (hubId: string) => {
  return useQuery({
    queryKey: ["announcements", hubId],
    queryFn: () => getAnnouncementsAPI(hubId),
    enabled: !!hubId,
  });
};

export const useCreateAnnouncement = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAnnouncementInput) => createAnnouncementAPI(hubId, data),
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
    }) => updateAnnouncementAPI(hubId, announcementId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useDeleteAnnouncement = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (announcementId: string) =>
      deleteAnnouncementAPI(hubId, announcementId),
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
    }) => addAnnouncementCommentAPI(hubId, announcementId, content, parentId),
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
    }) =>
      updateAnnouncementCommentAPI(
        hubId,
        announcementId,
        commentId,
        content,
      ),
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
    }) =>
      deleteAnnouncementCommentAPI(hubId, announcementId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", hubId] });
    },
  });
};

export const useDiscussions = (hubId: string) => {
  return useQuery({
    queryKey: ["discussions", hubId],
    queryFn: () => getDiscussionsAPI(hubId),
    enabled: !!hubId,
  });
};

export const useCreateDiscussion = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateDiscussionInput) => createDiscussionAPI(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discussions", hubId] });
    },
  });
};

export const useReplyDiscussion = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ discussionId, content }: { discussionId: string; content: string }) =>
      replyDiscussionAPI(hubId, discussionId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["discussions", hubId] });
    },
  });
};

// --- Reviews Hooks ---
export const useReviews = (hubId: string) => {
  return useQuery({
    queryKey: ["reviews", hubId],
    queryFn: () => getReviewsAPI(hubId),
    enabled: !!hubId,
  });
};

export const useSubmitReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SubmitReviewInput) => submitReviewAPI(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};

export const useEditReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: EditReviewInput) => editReviewAPI(hubId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};

export const useDeleteReview = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteReviewAPI(hubId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", hubId] });
    },
  });
};


export const useUpdateReviewSettings = (hubId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { isReviewOpen: boolean; reviewQuestions: string[] }) =>
      updateReviewSettingsAPI(hubId, data),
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
      toggleLiveClassAPI(hubId, isLive, meetUrl),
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
