import api from "./api";
import type {
  CgpaHubMembership,
  ClassNoticeSummary,
  ClassNoticeType,
  CreateClassNoticeInput,
  CreateHubInput,
  ExamHubMembership,
  HubListMembership,
  TermExamItem,
  UpdateHubInput,
  WeeklyClassScheduleItem,
} from "@/features/hubs/types";

export type {
  CgpaHubMembership,
  ClassNoticeSummary,
  ClassNoticeType,
  CreateClassNoticeInput,
  CreateHubInput,
  ExamHubMembership,
  HubListMembership,
  TermExamItem,
  UpdateHubInput,
  WeeklyClassScheduleItem,
};

export interface AttachmentItem {
  name: string;
  url: string;
  size?: number;
  type?: string;
  publicId?: string;
}

export interface LinkItem {
  title: string;
  url: string;
}

export interface CreateAssessmentInput {
  title: string;
  description?: string;
  type: "ASSIGNMENT" | "QUIZ" | "PRESENTATION" | string;
  submissionType?: "ONLINE" | "HAND" | string;
  deadline: string | Date;
  startDate?: string | Date;
  totalMarks: number;
  allowLateSubmission?: boolean;
  status?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export type UpdateAssessmentInput = Partial<CreateAssessmentInput>;

export interface SubmitAssessmentInput {
  submittedUrl?: string;
  content?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
  status?: string;
  isLate?: boolean;
}

export interface CreateResourceInput {
  title: string;
  description?: string;
  fileUrl?: string;
  driveUrl?: string;
  fileType?: string;
  fileSize?: number;
  category?: string;
  isStudentNote?: boolean;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export interface CreateAnnouncementInput {
  title?: string;
  content: string;
  attachedLinkUrl?: string | null;
  attachedLinkTitle?: string | null;
  attachments?: AttachmentItem[] | null;
  links?: LinkItem[] | null;
}

export interface SubmitReviewInput {
  rating: number;
  comment?: string | null;
  isAnonymous?: boolean;
  answers?: Record<string, string> | null;
}

export interface EditReviewInput {
  rating?: number;
  comment?: string | null;
  answers?: Record<string, string> | null;
}


const HUB_SCHEDULE_TIMEOUT_MS = 45_000;
const HUB_API_TIMEOUT_MS = HUB_SCHEDULE_TIMEOUT_MS;

export const getMyHubs = async (signal?: AbortSignal) => {
  const res = await api.get("/hubs/my", {
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  return res.data?.data || [];
};
export const getMyHubsAPI = getMyHubs;

export const getMyHubsList = async (
  signal?: AbortSignal,
): Promise<HubListMembership[]> => {
  const res = await api.get("/hubs/my", {
    params: { view: "list" },
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const getMyHubsSchedule = async (signal?: AbortSignal) => {
  const res = await api.get("/hubs/my", {
    params: { view: "schedule" },
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
    signal,
  });
  return res.data?.data || [];
};

export const getMyHubsExams = async (
  signal?: AbortSignal,
): Promise<ExamHubMembership[]> => {
  const res = await api.get("/hubs/my", {
    params: { view: "exams" },
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
    signal,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const getMyHubsCgpa = async (
  signal?: AbortSignal,
): Promise<CgpaHubMembership[]> => {
  const res = await api.get("/hubs/my", {
    params: { view: "cgpa" },
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
    signal,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
};

export const getHubDetails = async (hubId: string, signal?: AbortSignal) => {
  const res = await api.get(`/hubs/${hubId}`, {
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  return res.data?.data;
};
export const getHubDetailsAPI = getHubDetails;

export interface TeacherQueryParams {
  search?: string;
  department?: string;
  page?: number;
  limit?: number;
}

export interface TeacherPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface TeachersPaginatedResponse {
  data: any[];
  meta: TeacherPaginationMeta;
}

export const getAvailableTeachersPaginated = async (
  params?: TeacherQueryParams,
  signal?: AbortSignal,
): Promise<TeachersPaginatedResponse> => {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.department?.trim()) queryParams.department = params.department.trim();
  if (params?.search?.trim()) queryParams.search = params.search.trim();

  const res = await api.get("/hubs/teachers", {
    params: queryParams,
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  const rawData = res.data?.data;
  const items = Array.isArray(rawData) ? rawData : [];
  const meta: TeacherPaginationMeta = res.data?.meta || {
    page: params?.page || 1,
    limit: params?.limit || items.length,
    total: items.length,
    totalPages: 1,
    hasMore: false,
  };

  return {
    data: items,
    meta,
  };
};
export const getAvailableTeachersPaginatedAPI = getAvailableTeachersPaginated;

export const createHub = async (data: CreateHubInput) => {
  const res = await api.post("/hubs", data, { timeout: HUB_API_TIMEOUT_MS });
  return res.data?.data;
};
export const createHubAPI = createHub;

export const joinHub = async (joinCode: string) => {
  const res = await api.post(
    "/hubs/join",
    { joinCode },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const joinHubAPI = joinHub;

export const updateHub = async (hubId: string, data: UpdateHubInput) => {
  const res = await api.patch(`/hubs/${hubId}`, data, {
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const updateHubAPI = updateHub;

export const toggleLiveClass = async (
  hubId: string,
  isClassLive: boolean,
  meetUrl?: string | null,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/live-class`,
    { isClassLive, meetUrl },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const toggleLiveClassAPI = toggleLiveClass;

export const archiveHub = async (hubId: string, isArchived: boolean = true) => {
  const res = await api.patch(
    `/hubs/${hubId}/archive`,
    { isArchived },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const archiveHubAPI = archiveHub;

export const deleteHub = async (hubId: string) => {
  const res = await api.delete(`/hubs/${hubId}`, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const deleteHubAPI = deleteHub;

export const updateMemberRole = async (
  hubId: string,
  memberId: string,
  role: string,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/members/${memberId}/role`,
    { role },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const updateMemberRoleAPI = updateMemberRole;

export const removeMember = async (hubId: string, memberId: string) => {
  const res = await api.delete(`/hubs/${hubId}/members/${memberId}`, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const removeMemberAPI = removeMember;

// Assessments
export const getAssessments = async (hubId: string, signal?: AbortSignal) => {
  const res = await api.get(`/hubs/${hubId}/assessments`, {
    signal,
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data || [];
};
export const getAssessmentsAPI = getAssessments;

export const createAssessment = async (
  hubId: string,
  data: CreateAssessmentInput,
) => {
  const res = await api.post(`/hubs/${hubId}/assessments`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const createAssessmentAPI = createAssessment;

export const updateAssessment = async (
  hubId: string,
  assessmentId: string,
  data: UpdateAssessmentInput,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/assessments/${assessmentId}`,
    data,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const updateAssessmentAPI = updateAssessment;

export const deleteAssessment = async (
  hubId: string,
  assessmentId: string,
) => {
  const res = await api.delete(`/hubs/${hubId}/assessments/${assessmentId}`, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const deleteAssessmentAPI = deleteAssessment;

export const getAssessmentSubmissions = async (
  hubId: string,
  assessmentId: string,
  signal?: AbortSignal,
) => {
  const res = await api.get(
    `/hubs/${hubId}/assessments/${assessmentId}/submissions`,
    { signal, timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data || [];
};
export const getAssessmentSubmissionsAPI = getAssessmentSubmissions;

export const submitAssessment = async (
  hubId: string,
  assessmentId: string,
  payload: string | SubmitAssessmentInput,
) => {
  const body = typeof payload === "string" ? { submittedUrl: payload } : payload;
  const res = await api.post(
    `/hubs/${hubId}/assessments/${assessmentId}/submit`,
    body,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const submitAssessmentAPI = submitAssessment;

export const unsubmitAssessment = async (
  hubId: string,
  assessmentId: string,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/assessments/${assessmentId}/unsubmit`,
    undefined,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const unsubmitAssessmentAPI = unsubmitAssessment;

export const gradeSubmission = async (
  hubId: string,
  submissionId: string,
  marks: number,
  feedback?: string,
  extras?: { studentId?: string; assessmentId?: string },
) => {
  const res = await api.patch(
    `/hubs/${hubId}/assessments/submissions/${submissionId}/grade`,
    {
      marks,
      feedback,
      ...(extras?.studentId ? { studentId: extras.studentId } : {}),
      ...(extras?.assessmentId ? { assessmentId: extras.assessmentId } : {}),
    },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const gradeSubmissionAPI = gradeSubmission;

export const bulkGrade = async (
  hubId: string,
  assessmentId: string,
  grades: { studentId: string; marks: number; feedback?: string }[],
) => {
  const res = await api.post(
    `/hubs/${hubId}/assessments/${assessmentId}/bulk-grade`,
    grades,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const bulkGradeAPI = bulkGrade;

// Resources
export const getResources = async (
  hubId: string,
  filters?: { isStudentNote?: boolean; category?: string },
  signal?: AbortSignal,
) => {
  const params: Record<string, any> = {};
  if (filters?.isStudentNote !== undefined) params.isStudentNote = filters.isStudentNote;
  if (filters?.category && filters.category !== "ALL") params.category = filters.category;

  const res = await api.get(`/hubs/${hubId}/resources`, {
    params,
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  return res.data?.data || [];
};
export const getResourcesAPI = getResources;

export const createResource = async (
  hubId: string,
  data: CreateResourceInput,
) => {
  const res = await api.post(`/hubs/${hubId}/resources`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const createResourceAPI = createResource;

export const deleteResource = async (hubId: string, resourceId: string) => {
  const res = await api.delete(`/hubs/${hubId}/resources/${resourceId}`, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const deleteResourceAPI = deleteResource;

// Announcements
export const getAnnouncements = async (
  hubId: string,
  signal?: AbortSignal,
) => {
  const res = await api.get(`/hubs/${hubId}/announcements`, {
    timeout: HUB_API_TIMEOUT_MS,
    signal,
  });
  return res.data?.data || [];
};
export const getAnnouncementsAPI = getAnnouncements;

export const createAnnouncement = async (
  hubId: string,
  data: CreateAnnouncementInput,
) => {
  const res = await api.post(`/hubs/${hubId}/announcements`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const createAnnouncementAPI = createAnnouncement;

export const updateAnnouncement = async (
  hubId: string,
  announcementId: string,
  data: Partial<CreateAnnouncementInput>,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/announcements/${announcementId}`,
    data,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const updateAnnouncementAPI = updateAnnouncement;

export const deleteAnnouncement = async (
  hubId: string,
  announcementId: string,
) => {
  const res = await api.delete(
    `/hubs/${hubId}/announcements/${announcementId}`,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const deleteAnnouncementAPI = deleteAnnouncement;

export const addAnnouncementComment = async (
  hubId: string,
  announcementId: string,
  content: string,
  parentId?: string | null,
) => {
  const res = await api.post(
    `/hubs/${hubId}/announcements/${announcementId}/comments`,
    { content, parentId: parentId || undefined },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const addAnnouncementCommentAPI = addAnnouncementComment;

export const updateAnnouncementComment = async (
  hubId: string,
  announcementId: string,
  commentId: string,
  content: string,
) => {
  const res = await api.patch(
    `/hubs/${hubId}/announcements/${announcementId}/comments/${commentId}`,
    { content },
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const updateAnnouncementCommentAPI = updateAnnouncementComment;

export const deleteAnnouncementComment = async (
  hubId: string,
  announcementId: string,
  commentId: string,
) => {
  const res = await api.delete(
    `/hubs/${hubId}/announcements/${announcementId}/comments/${commentId}`,
    { timeout: HUB_API_TIMEOUT_MS },
  );
  return res.data?.data;
};
export const deleteAnnouncementCommentAPI = deleteAnnouncementComment;

// Reviews
export const getReviews = async (hubId: string, signal?: AbortSignal) => {
  const res = await api.get(`/hubs/${hubId}/reviews`, {
    signal,
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data || { reviews: [], totalReviews: 0, averageRating: 0 };
};
export const getReviewsAPI = getReviews;

export const updateReviewSettings = async (
  hubId: string,
  data: { isReviewOpen: boolean; reviewQuestions: string[] },
) => {
  const res = await api.patch(`/hubs/${hubId}/review-settings`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const updateReviewSettingsAPI = updateReviewSettings;

export const submitReview = async (
  hubId: string,
  data: SubmitReviewInput,
) => {
  const res = await api.post(`/hubs/${hubId}/reviews`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const submitReviewAPI = submitReview;

export const editReview = async (
  hubId: string,
  data: EditReviewInput,
) => {
  const res = await api.patch(`/hubs/${hubId}/reviews`, data, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const editReviewAPI = editReview;

export const deleteReview = async (hubId: string) => {
  const res = await api.delete(`/hubs/${hubId}/reviews`, {
    timeout: HUB_API_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const deleteReviewAPI = deleteReview;


export const createClassNotice = async (
  hubId: string,
  data: CreateClassNoticeInput,
) => {
  const res = await api.post(`/hubs/${hubId}/class-notices`, data, {
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
  });
  return res.data?.data;
};

export const deleteClassNotice = async (
  hubId: string,
  noticeId: string,
) => {
  const res = await api.delete(`/hubs/${hubId}/class-notices/${noticeId}`, {
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
  });
  return res.data;
};

