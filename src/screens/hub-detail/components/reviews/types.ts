import { colors } from "@/theme/colors";
export { fontFamily, titleFontFamily } from "@/theme/typography";

export const BENTO = {
  canvas: colors.slate50,
  card: colors.white,
  navy: colors.navyInk,
  slate: colors.slate500,
  lightSlate: colors.slate400,
  border: colors.inkAlpha08,
  emerald: colors.semantic.emerald.solid,
  gold: colors.semantic.amber.solid,
  indigo: colors.semantic.indigo.solid,
  rose: colors.semantic.rose.solid,
  shadow: {
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 2,
  },
};

export const RATING_LABELS: Record<number, string> = {
  1: "Needs Improvement",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent Course",
};

export interface ReviewItem {
  id: string;
  rating: number;
  comment?: string | null;
  isAnonymous: boolean;
  answers?: Record<string, string> | null;
  createdAt: string;
  updatedAt?: string;
  studentId?: string;
  student?: {
    id?: string;
    name: string;
    email?: string;
    image?: string | null;
    studentProfile?: { studentId?: string | null } | null;
  };
}

export type RatingDistribution = Record<number, number>;

export interface ReviewsDataResponse {
  reviews: ReviewItem[];
  totalReviews: number;
  averageRating: number;
  ratingDistribution: RatingDistribution;
  isReviewOpen: boolean;
  reviewQuestions: string[];
  hasSubmitted: boolean;
  myReview: ReviewItem | null;
}

export interface ReviewTabProps {
  hubId: string;
  isTeacher?: boolean;
  isAdmin?: boolean;
  isArchived?: boolean;
  myRole?: string;
  readOnly?: boolean;
  canManage: boolean;
  canSubmit: boolean;
  currentUserId?: string;
}
