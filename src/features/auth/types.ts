export type UserRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
  phoneNumber?: string | null;
  bloodGroup?: string | null;
  emailVerified?: boolean;
  isRestricted?: boolean | null;
  ugcTermsAcceptedAt?: string | Date | null;
  studentProfile?: { isCR?: boolean } | null;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface OnboardStudentInput {
  studentId: string;
  faculty: string;
  department: string;
  program: string;
  batch: string;
  currentSemester: number;
  section: string;
  phoneNumber?: string | null;
  bloodGroup?: string | null;
}
