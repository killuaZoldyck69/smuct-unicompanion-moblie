export interface MemberLike {
  id: string;
  userId?: string;
  role: string;
  user?: {
    id?: string;
    name?: string | null;
    role?: string;
    googleDriveConnected?: boolean;
  } | null;
}

export interface MemberCountsSummary {
  total: number;
  teachers: number;
  students: number;
}

export interface MemberPermissionParams {
  myRole: string;
  myUserId?: string | null;
  targetMember: MemberLike | null | undefined;
  isArchived?: boolean;
  teacherCount?: number;
}

export interface MemberManagementPermissions {
  isSelf: boolean;
  isTargetTeacher: boolean;
  isTargetCR: boolean;
  canChangeRole: boolean;
  canRemoveOther: boolean;
  canLeaveSelf: boolean;
  noticeMessage: string | null;
}

/**
 * Sorts hub members into TEACHER -> CR -> STUDENT groups, alphabetically by name.
 */
export function sortHubMembers<T extends MemberLike>(
  members: readonly T[] | undefined,
): T[] {
  if (!Array.isArray(members) || members.length === 0) return [];

  const teachers: T[] = [];
  const classRepresentatives: T[] = [];
  const students: T[] = [];

  for (const m of members) {
    if (m.role === "TEACHER") {
      teachers.push(m);
    } else if (m.role === "CR") {
      classRepresentatives.push(m);
    } else {
      students.push(m);
    }
  }

  const byName = (a: T, b: T) =>
    (a.user?.name || "").localeCompare(b.user?.name || "");

  teachers.sort(byName);
  classRepresentatives.sort(byName);
  students.sort(byName);

  return [...teachers, ...classRepresentatives, ...students];
}

/**
 * Computes summary counts of total, instructor, and student (including CR) members.
 */
export function computeMemberCounts(
  members: readonly MemberLike[] | undefined,
): MemberCountsSummary {
  if (!Array.isArray(members) || members.length === 0) {
    return { total: 0, teachers: 0, students: 0 };
  }
  const total = members.length;
  const teachers = members.filter((m) => m.role === "TEACHER").length;
  return {
    total,
    teachers,
    students: total - teachers,
  };
}

/**
 * Counts how many active members currently have a linked Google Drive account.
 */
export function countDriveConnectedMembers(
  members: readonly MemberLike[] | undefined,
): number {
  if (!Array.isArray(members) || members.length === 0) return 0;
  return members.filter((m) => Boolean(m.user?.googleDriveConnected)).length;
}

/**
 * Derives UI action capabilities & explanatory notices matching SHARED_CONTRACT §18.
 */
export function getMemberManagementPermissions({
  myRole,
  myUserId,
  targetMember,
  isArchived = false,
  teacherCount = 1,
}: MemberPermissionParams): MemberManagementPermissions {
  if (!targetMember) {
    return {
      isSelf: false,
      isTargetTeacher: false,
      isTargetCR: false,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: false,
      noticeMessage: null,
    };
  }

  const targetUserId = targetMember.userId ?? targetMember.user?.id ?? "";
  const isSelf = Boolean(myUserId && targetUserId === myUserId);
  const isTargetTeacher =
    targetMember.role === "TEACHER" || targetMember.user?.role === "TEACHER";
  const isTargetCR = targetMember.role === "CR";

  if (isSelf) {
    if (myRole === "ADMIN") {
      return {
        isSelf: true,
        isTargetTeacher,
        isTargetCR,
        canChangeRole: false,
        canRemoveOther: false,
        canLeaveSelf: false,
        noticeMessage: null,
      };
    }

    if (isTargetTeacher && teacherCount <= 1) {
      return {
        isSelf: true,
        isTargetTeacher: true,
        isTargetCR: false,
        canChangeRole: false,
        canRemoveOther: false,
        canLeaveSelf: false,
        noticeMessage:
          "As the sole instructor in this course hub, delete or archive the hub instead of leaving.",
      };
    }

    return {
      isSelf: true,
      isTargetTeacher,
      isTargetCR,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: true,
      noticeMessage: null,
    };
  }

  const isManager = myRole === "TEACHER" || myRole === "CR";
  if (!isManager) {
    return {
      isSelf: false,
      isTargetTeacher,
      isTargetCR,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: false,
      noticeMessage: null,
    };
  }

  if (isArchived) {
    return {
      isSelf: false,
      isTargetTeacher,
      isTargetCR,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: false,
      noticeMessage:
        "This course hub is archived. Member role changes and removals are locked.",
    };
  }

  if (isTargetTeacher) {
    return {
      isSelf: false,
      isTargetTeacher: true,
      isTargetCR: false,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: false,
      noticeMessage:
        "Course instructors cannot be modified or removed by others; instructors only leave voluntarily.",
    };
  }

  if (myRole === "CR" && isTargetCR) {
    return {
      isSelf: false,
      isTargetTeacher: false,
      isTargetCR: true,
      canChangeRole: false,
      canRemoveOther: false,
      canLeaveSelf: false,
      noticeMessage:
        "Only course instructors can manage another Class Representative.",
    };
  }

  return {
    isSelf: false,
    isTargetTeacher: false,
    isTargetCR,
    canChangeRole: true,
    canRemoveOther: true,
    canLeaveSelf: false,
    noticeMessage: null,
  };
}
