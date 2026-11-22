import api from "./api";

export interface WeeklyClassScheduleItem {
  day: string;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface TermExamItem {
  type: string;
  date?: string;
  time?: string;
  room?: string;
}

export interface CreateHubInput {
  title?: string;
  courseCode: string;
  courseName: string;
  section?: string;
  semester?: number;
  semesterNumber?: number;
  credit?: number;
  batch: string;
  department?: string;
  description?: string;
  schedule?: any[];
  weeklyClassSchedule?: WeeklyClassScheduleItem[] | any;
  termOffer?: string;
  teacherId?: string;
  isReviewOpen?: boolean;
}

export interface UpdateHubInput {
  title?: string;
  courseCode?: string;
  courseName?: string;
  credit?: number;
  section?: string;
  semester?: number;
  semesterNumber?: number;
  batch?: string;
  department?: string;
  description?: string;
  schedule?: any[];
  weeklyClassSchedule?: any;
  termOffer?: string;
  termExams?: TermExamItem[];
  isReviewOpen?: boolean;
  meetUrl?: string | null;
  isClassLive?: boolean;
}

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
  attachedLinkUrl?: string;
  attachedLinkTitle?: string;
  attachments?: AttachmentItem[];
  links?: LinkItem[];
}

export interface CreateDiscussionInput {
  title: string;
  content: string;
}

export interface SubmitReviewInput {
  rating: number;
  comment?: string;
  isAnonymous?: boolean;
  answers?: any;
}

export interface EditReviewInput {
  rating?: number;
  comment?: string;
  answers?: any;
}


const HUB_SCHEDULE_TIMEOUT_MS = 45_000;

export const getMyHubs = async () => {
  const res = await api.get("/hubs/my");
  return res.data?.data || [];
};
export const getMyHubsAPI = getMyHubs;

export const getMyHubsSchedule = async (signal?: AbortSignal) => {
  const res = await api.get("/hubs/my", {
    params: { view: "schedule" },
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
    signal,
  });
  return res.data?.data || [];
};
export const getMyHubsScheduleAPI = getMyHubsSchedule;

export const getHubDetails = async (hubId: string) => {
  const res = await api.get(`/hubs/${hubId}`);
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
): Promise<TeachersPaginatedResponse> => {
  const queryParams: Record<string, any> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.department?.trim()) queryParams.department = params.department.trim();
  if (params?.search?.trim()) queryParams.search = params.search.trim();

  const res = await api.get("/hubs/teachers", { params: queryParams });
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

export const getAvailableTeachers = async (params?: TeacherQueryParams) => {
  const res = await api.get("/hubs/teachers", { params });
  return res.data?.data || [];
};
export const getAvailableTeachersAPI = getAvailableTeachers;

export const createHub = async (data: CreateHubInput) => {
  const res = await api.post("/hubs", data);
  return res.data?.data;
};
export const createHubAPI = createHub;

export const joinHub = async (joinCode: string) => {
  const res = await api.post("/hubs/join", { joinCode });
  return res.data?.data;
};
export const joinHubAPI = joinHub;

export const updateHub = async (hubId: string, data: UpdateHubInput) => {
  const res = await api.patch(`/hubs/${hubId}`, data);
  return res.data?.data;
};
export const updateHubAPI = updateHub;

export const toggleLiveClass = async (
  hubId: string,
  isClassLive: boolean,
  meetUrl?: string | null,
) => {
  const res = await api.patch(`/hubs/${hubId}/live-class`, {
    isClassLive,
    meetUrl,
  });
  return res.data?.data;
};
export const toggleLiveClassAPI = toggleLiveClass;

export const archiveHub = async (hubId: string, isArchived: boolean = true) => {
  const res = await api.patch(`/hubs/${hubId}/archive`, { isArchived });
  return res.data?.data;
};
export const archiveHubAPI = archiveHub;

export const deleteHub = async (hubId: string) => {
  const res = await api.delete(`/hubs/${hubId}`);
  return res.data?.data;
};
export const deleteHubAPI = deleteHub;

export const updateMemberRole = async (
  hubId: string,
  memberId: string,
  role: string,
) => {
  const res = await api.patch(`/hubs/${hubId}/members/${memberId}/role`, { role });
  return res.data?.data;
};
export const updateMemberRoleAPI = updateMemberRole;

export const removeMember = async (hubId: string, memberId: string) => {
  const res = await api.delete(`/hubs/${hubId}/members/${memberId}`);
  return res.data?.data;
};
export const removeMemberAPI = removeMember;

// Assessments
export const getAssessments = async (hubId: string) => {
  const res = await api.get(`/hubs/${hubId}/assessments`);
  return res.data?.data || [];
};
export const getAssessmentsAPI = getAssessments;

export const createAssessment = async (
  hubId: string,
  data: CreateAssessmentInput,
) => {
  const res = await api.post(`/hubs/${hubId}/assessments`, data);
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
  );
  return res.data?.data;
};
export const updateAssessmentAPI = updateAssessment;

export const deleteAssessment = async (
  hubId: string,
  assessmentId: string,
) => {
  const res = await api.delete(`/hubs/${hubId}/assessments/${assessmentId}`);
  return res.data?.data;
};
export const deleteAssessmentAPI = deleteAssessment;

export const getAssessmentSubmissions = async (assessmentId: string) => {
  const res = await api.get(`/hubs/assessments/${assessmentId}/submissions`);
  return res.data?.data || [];
};
export const getAssessmentSubmissionsAPI = getAssessmentSubmissions;

export const submitAssessment = async (
  assessmentId: string,
  payload: string | SubmitAssessmentInput,
) => {
  const body = typeof payload === "string" ? { submittedUrl: payload } : payload;
  const res = await api.post(`/hubs/assessments/${assessmentId}/submit`, body);
  return res.data?.data;
};
export const submitAssessmentAPI = submitAssessment;

export const unsubmitAssessment = async (hubId: string, assessmentId: string) => {
  const res = await api.patch(`/hubs/${hubId}/assessments/${assessmentId}/unsubmit`);
  return res.data?.data;
};
export const unsubmitAssessmentAPI = unsubmitAssessment;

export const gradeSubmission = async (
  submissionId: string,
  marks: number,
  feedback?: string,
) => {
  const res = await api.patch(`/hubs/assessments/submissions/${submissionId}/grade`, {
    marks,
    feedback,
  });
  return res.data?.data;
};
export const gradeSubmissionAPI = gradeSubmission;

export const bulkGrade = async (
  assessmentId: string,
  grades: { studentId: string; marks: number; feedback?: string }[],
) => {
  const res = await api.post(
    `/hubs/assessments/${assessmentId}/bulk-grade`,
    grades,
  );
  return res.data?.data;
};
export const bulkGradeAPI = bulkGrade;

// Resources
export const getResources = async (
  hubId: string,
  filters?: { isStudentNote?: boolean; category?: string },
) => {
  const params: Record<string, any> = {};
  if (filters?.isStudentNote !== undefined) params.isStudentNote = filters.isStudentNote;
  if (filters?.category && filters.category !== "ALL") params.category = filters.category;

  const res = await api.get(`/hubs/${hubId}/resources`, { params });
  return res.data?.data || [];
};
export const getResourcesAPI = getResources;

export const createResource = async (
  hubId: string,
  data: CreateResourceInput,
) => {
  const res = await api.post(`/hubs/${hubId}/resources`, data);
  return res.data?.data;
};
export const createResourceAPI = createResource;

export const deleteResource = async (hubId: string, resourceId: string) => {
  const res = await api.delete(`/hubs/${hubId}/resources/${resourceId}`);
  return res.data?.data;
};
export const deleteResourceAPI = deleteResource;

// Announcements & Discussions
export const getAnnouncements = async (hubId: string) => {
  const res = await api.get(`/hubs/${hubId}/announcements`);
  return res.data?.data || [];
};
export const getAnnouncementsAPI = getAnnouncements;

export const createAnnouncement = async (
  hubId: string,
  data: CreateAnnouncementInput,
) => {
  const res = await api.post(`/hubs/${hubId}/announcements`, data);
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
  );
  return res.data?.data;
};
export const deleteAnnouncementCommentAPI = deleteAnnouncementComment;

export const getDiscussions = async (hubId: string) => {
  const res = await api.get(`/hubs/${hubId}/discussions`);
  return res.data?.data || [];
};
export const getDiscussionsAPI = getDiscussions;

export const createDiscussion = async (
  hubId: string,
  data: CreateDiscussionInput,
) => {
  const res = await api.post(`/hubs/${hubId}/discussions`, data);
  return res.data?.data;
};
export const createDiscussionAPI = createDiscussion;

export const replyDiscussion = async (
  hubId: string,
  discussionId: string,
  content: string,
) => {
  const res = await api.post(
    `/hubs/${hubId}/discussions/${discussionId}/reply`,
    { content },
  );
  return res.data?.data;
};
export const replyDiscussionAPI = replyDiscussion;

// Reviews
export const getReviews = async (hubId: string) => {
  const res = await api.get(`/hubs/${hubId}/reviews`);
  return res.data?.data || { reviews: [], totalReviews: 0, averageRating: 0 };
};
export const getReviewsAPI = getReviews;

export const updateReviewSettings = async (
  hubId: string,
  data: { isReviewOpen: boolean; reviewQuestions: string[] },
) => {
  const res = await api.patch(`/hubs/${hubId}/review-settings`, data);
  return res.data?.data;
};
export const updateReviewSettingsAPI = updateReviewSettings;

export const submitReview = async (
  hubId: string,
  data: SubmitReviewInput,
) => {
  const res = await api.post(`/hubs/${hubId}/reviews`, data);
  return res.data?.data;
};
export const submitReviewAPI = submitReview;

export const editReview = async (
  hubId: string,
  data: EditReviewInput,
) => {
  const res = await api.patch(`/hubs/${hubId}/reviews`, data);
  return res.data?.data;
};
export const editReviewAPI = editReview;

export const deleteReview = async (hubId: string) => {
  const res = await api.delete(`/hubs/${hubId}/reviews`);
  return res.data?.data;
};
export const deleteReviewAPI = deleteReview;


// Class Routine Notices & Status Updates
export type ClassNoticeType =
  | "CANCELLED"
  | "ROOM_CHANGE"
  | "TIME_CHANGE"
  | "ONLINE_CLASS"
  | "URGENT_NOTICE";

export interface ClassNoticeItem {
  id: string;
  hubId: string;
  authorId: string;
  authorName?: string;
  authorRole?: string;
  author?: {
    id: string;
    name: string;
    image?: string | null;
    role?: string;
  };
  type: ClassNoticeType;
  message: string;
  targetDay: string;
  effectiveDate: string;
  newRoom?: string | null;
  newTime?: string | null;
  meetUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateClassNoticeInput {
  type: ClassNoticeType;
  message?: string;
  targetDay: string;
  effectiveDate: string;
  newRoom?: string;
  newTime?: string;
  meetUrl?: string;
}

export const createClassNotice = async (
  hubId: string,
  data: CreateClassNoticeInput,
) => {
  const res = await api.post(`/hubs/${hubId}/class-notices`, data, {
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
  });
  return res.data?.data;
};
export const createClassNoticeAPI = createClassNotice;

export const deleteClassNotice = async (
  hubId: string,
  noticeId: string,
) => {
  const res = await api.delete(`/hubs/${hubId}/class-notices/${noticeId}`, {
    timeout: HUB_SCHEDULE_TIMEOUT_MS,
  });
  return res.data;
};
export const deleteClassNoticeAPI = deleteClassNotice;

