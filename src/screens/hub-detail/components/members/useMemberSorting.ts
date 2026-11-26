import { useMemo } from "react";
import { CourseHubMember, MemberCounts } from "@/types/member.types";
import { computeMemberCounts, sortHubMembers } from "./member-logic";

export function useMemberSorting(members: CourseHubMember[] | undefined) {
  const sortedMembers = useMemo<CourseHubMember[]>(
    () => sortHubMembers(members),
    [members],
  );

  const counts = useMemo<MemberCounts>(
    () => computeMemberCounts(members),
    [members],
  );

  return { sortedMembers, counts };
}
