export interface BloodAuthor {
  id: string;
  name: string;
  image?: string | null;
  phoneNumber?: string | null;
  canContact?: boolean;
  bloodGroup?: string | null;
  role?: string;
  studentProfile?: {
    batch?: string | null;
    department?: string | null;
    currentSemester?: string | number | null;
    section?: string | null;
  } | null;
  teacherProfile?: {
    department?: string | null;
    designation?: string | null;
    officeRoom?: string | null;
  } | null;
}

export interface BloodResponseItem {
  id: string;
  message?: string | null;
  createdAt: string;
  responder: BloodAuthor;
}

export interface BloodCounts {
  total: number;
  active: number;
  urgent: number;
  fulfilled: number;
  myPosts: number;
}

export interface BloodFeedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
  counts: BloodCounts;
}

export interface BloodFeedResponse {
  posts: BloodPostItem[];
  meta?: BloodFeedMeta;
}

export interface GetBloodFeedParams {
  page?: number;
  limit?: number;
  search?: string;
  bloodGroup?: string;
  urgency?: string;
  isFulfilled?: boolean | string;
  myPosts?: boolean | string;
}

export interface BloodPostItem {
  id: string;
  patientName: string;
  patientCondition: string;
  details?: string | null;
  bloodGroup: string;
  bagsNeeded?: number;
  location: string;
  hospitalName?: string | null;
  hospitalAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  urgency: string;
  contactPhone: string;
  isFulfilled: boolean;
  isHiddenByModeration?: boolean;
  createdAt: string;
  authorId: string;
  author?: BloodAuthor | null;
  _count?: {
    responses: number;
  };
  responses?: BloodResponseItem[];
}

export interface CreateBloodPostInput {
  patientName: string;
  patientCondition: string;
  details?: string;
  bloodGroup: string;
  bagsNeeded?: number;
  location: string;
  hospitalName?: string;
  hospitalAddress?: string;
  latitude?: number;
  longitude?: number;
  urgency: string;
  contactPhone: string;
}

export interface RespondBloodPostInput {
  message?: string;
}

export interface ReportBloodPostInput {
  reason:
    | "SPAM"
    | "HARASSMENT"
    | "HATE_SPEECH"
    | "INAPPROPRIATE"
    | "ACADEMIC_MISCONDUCT"
    | "OTHER";
  details?: string;
}

export interface ReportBloodPostResult {
  reportId: string;
  autoHidden: boolean;
}
