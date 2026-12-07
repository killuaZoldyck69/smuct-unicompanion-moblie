import api from "./api";
import {
  BLOOD_LIMITS,
  buildBloodFeedQueryParams,
  isValidBloodUuid,
  sanitizeBloodCounts,
} from "@/features/blood/blood-logic";
import type {
  BloodAuthor,
  BloodCounts,
  BloodFeedMeta,
  BloodFeedResponse,
  BloodPostItem,
  BloodResponseItem,
  CreateBloodPostInput,
  GetBloodFeedParams,
  ReportBloodPostInput,
  ReportBloodPostResult,
  RespondBloodPostInput,
} from "@/features/blood/types";

export type {
  BloodAuthor,
  BloodCounts,
  BloodFeedMeta,
  BloodFeedResponse,
  BloodPostItem,
  BloodResponseItem,
  CreateBloodPostInput,
  GetBloodFeedParams,
  ReportBloodPostInput,
  ReportBloodPostResult,
  RespondBloodPostInput,
};

function assertValidBloodId(id: string): string {
  const trimmed = typeof id === "string" ? id.trim() : "";
  if (!isValidBloodUuid(trimmed)) {
    throw new Error("Invalid blood request ID format.");
  }
  return trimmed;
}

export const getBloodFeedPaginated = async (
  params?: GetBloodFeedParams,
  signal?: AbortSignal,
): Promise<BloodFeedResponse> => {
  const queryParams = buildBloodFeedQueryParams(params);
  const res = await api.get("/blood", {
    params: queryParams,
    signal,
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });

  if (!res?.data || !Array.isArray(res.data.data)) {
    throw new Error("Invalid blood feed response.");
  }

  const posts: BloodPostItem[] = res.data.data.filter(
    (item: unknown): item is BloodPostItem =>
      Boolean(
        item &&
          typeof item === "object" &&
          typeof (item as { id?: unknown }).id === "string" &&
          (item as { id: string }).id.trim().length > 0,
      ),
  );

  const rawMeta = res.data?.meta;
  const page = Math.max(1, Math.trunc(Number(rawMeta?.page) || 1));
  const limit = Math.max(
    1,
    Math.min(
      BLOOD_LIMITS.maxLimit,
      Math.trunc(Number(rawMeta?.limit) || BLOOD_LIMITS.defaultLimit),
    ),
  );
  const total = Math.max(0, Math.trunc(Number(rawMeta?.total) || 0));
  const totalPages = Math.max(
    0,
    Math.trunc(Number(rawMeta?.totalPages) || 0),
  );
  const hasMore =
    typeof rawMeta?.hasMore === "boolean"
      ? rawMeta.hasMore
      : page < totalPages;

  return {
    posts,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasMore,
      counts: sanitizeBloodCounts(rawMeta?.counts),
    },
  };
};

export const getBloodPostById = async (
  id: string,
  signal?: AbortSignal,
): Promise<BloodPostItem> => {
  const safeId = assertValidBloodId(id);
  const res = await api.get(`/blood/${safeId}`, {
    signal,
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });
  const post = res.data?.data;
  if (!post || typeof post !== "object" || typeof post.id !== "string") {
    throw new Error("Invalid blood request response.");
  }
  return post as BloodPostItem;
};

export const createBloodPost = async (data: CreateBloodPostInput) => {
  const res = await api.post("/blood", data, {
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });
  if (!res?.data || !res.data.data || typeof res.data.data !== "object") {
    throw new Error("Invalid server response.");
  }
  return res.data.data;
};

export const respondBloodPost = async (
  postId: string,
  data: RespondBloodPostInput,
) => {
  const safeId = assertValidBloodId(postId);
  const res = await api.post(`/blood/${safeId}/respond`, data, {
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });
  if (!res?.data || !res.data.data || typeof res.data.data !== "object") {
    throw new Error("Invalid server response.");
  }
  return res.data.data;
};

export const resolveBloodPost = async (id: string) => {
  const safeId = assertValidBloodId(id);
  const res = await api.patch(`/blood/${safeId}/resolve`, undefined, {
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });
  if (!res?.data || !res.data.data || typeof res.data.data !== "object") {
    throw new Error("Invalid server response.");
  }
  return res.data.data;
};

export const deleteBloodPost = async (id: string) => {
  const safeId = assertValidBloodId(id);
  const res = await api.delete(`/blood/${safeId}`, {
    timeout: BLOOD_LIMITS.requestTimeoutMs,
  });
  if (!res?.data || typeof res.data !== "object") {
    throw new Error("Invalid server response.");
  }
  return res.data.data;
};

export const reportBloodPost = async (
  postId: string,
  input: ReportBloodPostInput,
): Promise<ReportBloodPostResult> => {
  const safeId = assertValidBloodId(postId);
  const trimmedDetails = input.details?.trim().slice(0, BLOOD_LIMITS.messageMax);
  const res = await api.post(
    `/blood/${safeId}/reports`,
    {
      reason: input.reason,
      ...(trimmedDetails ? { details: trimmedDetails } : {}),
    },
    { timeout: BLOOD_LIMITS.requestTimeoutMs },
  );
  if (!res?.data || !res.data.data || typeof res.data.data !== "object") {
    throw new Error("Invalid server response.");
  }
  return res.data.data as ReportBloodPostResult;
};
