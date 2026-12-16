import api from "./api";

export interface DeleteMyAccountResult {
  deletedUserId: string;
  cooldownDays: number;
  isPermanentlyBlocked: boolean;
}

/**
 * Permanently deletes the signed-in user's account and PII while recording
 * a one-way hashed re-registration cooldown/blocklist guard on the backend.
 */
export async function deleteMyAccountAPI(
  confirmation: "DELETE" = "DELETE",
  password: string,
): Promise<DeleteMyAccountResult> {
  const response = await api.delete("/users/me", {
    data: { confirmation, password },
  });
  const data = response.data?.data;
  if (!data || typeof data.deletedUserId !== "string") {
    throw new Error("Unexpected response from account deletion endpoint.");
  }
  return data as DeleteMyAccountResult;
}
