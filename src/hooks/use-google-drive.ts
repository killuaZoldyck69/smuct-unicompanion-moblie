import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";
import {
  getMemoryDriveTokens,
  getCachedDriveStatus,
  getStoredDriveTokens,
  fetchDriveConnectionStatus,
  connectGoogleDrive,
  disconnectGoogleDrive,
  restoreDriveConnection,
  uploadFileToGoogleDrive,
  deleteGoogleDriveFile,
  ensureValidAccessToken,
  onDriveAccountChange,
  GoogleDriveAuthError,
  GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
  type DriveUploadPhase,
  type GoogleDriveConnectionStatus,
  type GoogleDriveTokens,
  type GoogleDriveUploadedFile,
} from "@/services/google-drive-service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";

const driveListenersByUser = new Map<
  string,
  Set<(tokens: GoogleDriveTokens | null) => void>
>();

function notifyDriveListeners(
  appUserId: string,
  tokens: GoogleDriveTokens | null,
): void {
  const listeners = driveListenersByUser.get(appUserId);
  if (!listeners) return;
  for (const listener of listeners) {
    listener(tokens);
  }
}

export interface StagedUploadFile {
  uri: string;
  name: string;
  mimeType?: string;
  size?: number;
}

export interface UploadFilesOptions {
  folderPath?: string[];
  onProgressUpdate?: (text: string) => void;
}

export interface GoogleDriveAttachmentResult {
  id: string;
  name: string;
  url: string;
  downloadUrl?: string;
  size?: number;
  type: string;
}

export interface DriveBatchUploadProgress {
  fileIndex: number;
  totalFiles: number;
  fileName: string;
  phase: DriveUploadPhase;
  fileBytesSent: number;
  fileTotalBytes: number;
  filePercent: number;
  overallPercent: number;
  message: string;
}

export function computeOverallBatchPercent(
  fileIndexZeroBased: number,
  totalFiles: number,
  filePercent: number,
): number {
  if (!Number.isFinite(totalFiles) || totalFiles <= 0) {
    return Math.max(0, Math.min(100, Math.round(filePercent)));
  }
  const clampedFile = Math.max(0, Math.min(100, filePercent));
  const raw = ((fileIndexZeroBased + clampedFile / 100) / totalFiles) * 100;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function shouldRetryDriveStatusQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= 2) return false;
  const errObj = error as {
    code?: string;
    response?: { status?: number };
  } | null;
  if (errObj?.code === "ERR_CANCELED") {
    return false;
  }
  const status = errObj?.response?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    return false;
  }
  return true;
}

export function useGoogleDrive(options?: { enabled?: boolean }) {
  const isEnabled = options?.enabled ?? true;
  const { user, isPending: isUserPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const queryClient = useQueryClient();
  const appUserId = user?.id;
  const initialCachedTokens = isEnabled
    ? getMemoryDriveTokens(appUserId)
    : null;
  const initialCachedStatus = isEnabled
    ? getCachedDriveStatus(appUserId)
    : null;
  const [tokens, setTokens] = useState<GoogleDriveTokens | null>(
    initialCachedTokens,
  );
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] =
    useState<DriveBatchUploadProgress | null>(null);
  const connectingRef = useRef(false);
  const disconnectingRef = useRef(false);
  const wasOfflineRef = useRef(isOffline);

  useEffect(() => {
    if (!appUserId || !isEnabled) {
      setTokens(null);
      return;
    }
    setTokens(getMemoryDriveTokens(appUserId));

    let listeners = driveListenersByUser.get(appUserId);
    if (!listeners) {
      listeners = new Set();
      driveListenersByUser.set(appUserId, listeners);
    }
    const listener = (nextTokens: GoogleDriveTokens | null) => {
      setTokens(nextTokens);
    };
    listeners.add(listener);

    const unsubscribeAccountChange = onDriveAccountChange((changedUserId) => {
      if (changedUserId && changedUserId !== appUserId) return;
      const latest = getMemoryDriveTokens(appUserId);
      setTokens(latest);
      if (!latest) {
        queryClient.setQueryData<GoogleDriveConnectionStatus>(
          ["googleDriveStatus", appUserId],
          { isConnected: false },
        );
      }
    });

    return () => {
      unsubscribeAccountChange();
      listeners?.delete(listener);
      if (listeners && listeners.size === 0) {
        driveListenersByUser.delete(appUserId);
      }
    };
  }, [appUserId, isEnabled, queryClient]);

  const statusQuery = useQuery<GoogleDriveConnectionStatus>({
    queryKey: ["googleDriveStatus", appUserId],
    queryFn: async ({ signal }) => {
      if (!appUserId) return { isConnected: false };

      if (isOffline) {
        const stored = await getStoredDriveTokens(appUserId).catch(() => null);
        if (stored) {
          return {
            isConnected: true,
            email: stored.email,
            name: stored.name,
            avatarUrl: stored.avatarUrl,
          };
        }
        return { isConnected: false };
      }

      try {
        return await fetchDriveConnectionStatus(appUserId, signal);
      } catch (err) {
        const stored = await getStoredDriveTokens(appUserId).catch(() => null);
        if (stored) {
          return {
            isConnected: true,
            email: stored.email,
            name: stored.name,
            avatarUrl: stored.avatarUrl,
          };
        }
        throw err;
      }
    },
    enabled: Boolean(isEnabled && appUserId && !isUserPending),
    staleTime: 60_000,
    refetchOnReconnect: true,
    retry: shouldRetryDriveStatusQuery,
    placeholderData: initialCachedStatus ?? undefined,
  });

  const { refetch: refetchDriveStatus } = statusQuery;

  useEffect(() => {
    if (isEnabled && wasOfflineRef.current && !isOffline && appUserId) {
      void refetchDriveStatus();
    }
    wasOfflineRef.current = isOffline;
  }, [appUserId, isEnabled, isOffline, refetchDriveStatus]);

  const syncAfterAccountChange = useCallback(
    async (userId: string, nextTokens: GoogleDriveTokens | null) => {
      setTokens(nextTokens);
      notifyDriveListeners(userId, nextTokens);
      queryClient.setQueryData<GoogleDriveConnectionStatus>(
        ["googleDriveStatus", userId],
        nextTokens
          ? {
              isConnected: true,
              email: nextTokens.email,
              name: nextTokens.name,
              avatarUrl: nextTokens.avatarUrl,
            }
          : { isConnected: false },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["googleDriveStatus"] }),
        queryClient.invalidateQueries({ queryKey: ["hubDetails"] }),
        queryClient.invalidateQueries({ queryKey: ["hubMembers"] }),
      ]);
    },
    [queryClient],
  );

  const connectWithMode = useCallback(
    async (mode: "connect" | "switch"): Promise<boolean> => {
      if (!appUserId) {
        Toast.show({
          type: "error",
          text1: "Sign In Required",
          text2: "Sign in to UniCompanion before connecting Google Drive.",
        });
        return false;
      }
      if (isOffline) {
        Toast.show({
          type: "error",
          text1: "You are offline",
          text2:
            mode === "switch"
              ? "Connect to the internet to switch your Google Drive account."
              : "Connect to the internet to link Google Drive.",
        });
        return false;
      }

      const previousEmail = statusQuery.data?.email ?? tokens?.email;
      if (connectingRef.current) return false;
      connectingRef.current = true;
      setIsConnecting(true);
      try {
        const newTokens = await connectGoogleDrive(appUserId);
        await syncAfterAccountChange(appUserId, newTokens);

        const isSwitched =
          mode === "switch" &&
          Boolean(previousEmail && newTokens.email && previousEmail !== newTokens.email);
        Toast.show({
          type: "success",
          text1: isSwitched
            ? "Google Drive Switched"
            : "Google Drive Connected",
          text2: `Linked to ${newTokens.email || "your Google Account"}.`,
        });
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not link Google Drive.";
        Toast.show({
          type: "error",
          text1: mode === "switch" ? "Account Switch Cancelled" : "Connection Failed",
          text2: msg,
        });
        return false;
      } finally {
        connectingRef.current = false;
        setIsConnecting(false);
      }
    },
    [appUserId, isOffline, statusQuery.data?.email, syncAfterAccountChange, tokens?.email],
  );

  const connect = useCallback(
    () => connectWithMode("connect"),
    [connectWithMode],
  );

  const switchAccount = useCallback(
    () => connectWithMode("switch"),
    [connectWithMode],
  );

  const disconnect = useCallback(async () => {
    if (!appUserId) return;
    if (isOffline) {
      Toast.show({
        type: "error",
        text1: "You are offline",
        text2: "Reconnect to disconnect Google Drive from your account.",
      });
      return;
    }

    if (disconnectingRef.current) return;
    disconnectingRef.current = true;
    setIsDisconnecting(true);
    try {
      await disconnectGoogleDrive(appUserId);
      await syncAfterAccountChange(appUserId, null);

      Toast.show({
        type: "info",
        text1: "Google Drive Disconnected",
        text2: "Your account was unlinked from UniCompanion.",
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not unlink Google Drive. Please try again.";
      Toast.show({
        type: "error",
        text1: "Disconnect Failed",
        text2: msg,
      });
    } finally {
      disconnectingRef.current = false;
      setIsDisconnecting(false);
    }
  }, [appUserId, isOffline, syncAfterAccountChange]);

  const ensureConnected = useCallback(async (): Promise<boolean> => {
    if (!appUserId) {
      return connect();
    }
    if (
      tokens &&
      tokens.appUserId === appUserId &&
      tokens.accessToken &&
      tokens.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS
    ) {
      return true;
    }

    if (!isOffline) {
      try {
        const restored = await restoreDriveConnection(appUserId);
        if (restored?.accessToken) {
          setTokens(restored);
          notifyDriveListeners(appUserId, restored);
          return true;
        }
      } catch {
        // Fall through to interactive OAuth connect if refresh failed.
      }
    }

    return connect();
  }, [appUserId, connect, isOffline, tokens]);

  const refreshStatus = useCallback(async () => {
    if (!appUserId) return;
    await refetchDriveStatus();
  }, [appUserId, refetchDriveStatus]);

  const uploadFiles = useCallback(
    async (
      files: StagedUploadFile[],
      optionsOrProgress?: ((text: string) => void) | UploadFilesOptions,
      legacyFolderPath?: string[],
    ): Promise<GoogleDriveAttachmentResult[]> => {
      let onProgressUpdate: ((text: string) => void) | undefined;
      let folderPath: string[] | undefined;

      if (typeof optionsOrProgress === "function") {
        onProgressUpdate = optionsOrProgress;
        folderPath = legacyFolderPath;
      } else if (optionsOrProgress) {
        onProgressUpdate = optionsOrProgress.onProgressUpdate;
        folderPath = optionsOrProgress.folderPath ?? legacyFolderPath;
      }

      if (!files || files.length === 0) return [];
      if (!appUserId) {
        throw new Error(
          "Sign in to UniCompanion before uploading Course Hub files.",
        );
      }

      setIsUploading(true);
      setUploadProgress({
        fileIndex: 1,
        totalFiles: files.length,
        fileName: files[0].name,
        phase: "preparing",
        fileBytesSent: 0,
        fileTotalBytes: files[0].size || 0,
        filePercent: 0,
        overallPercent: 0,
        message: "Preparing upload...",
      });
      const results: GoogleDriveAttachmentResult[] = [];
      let anyLinkRestricted = false;

      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileCounter =
            files.length > 1 ? `(${i + 1}/${files.length}) ` : "";
          const progressMsg = `Uploading ${fileCounter}"${file.name}" to Google Drive...`;

          setStatusMessage(progressMsg);
          onProgressUpdate?.(progressMsg);

          const uploaded: GoogleDriveUploadedFile =
            await uploadFileToGoogleDrive({
              appUserId,
              uri: file.uri,
              name: file.name,
              mimeType: file.mimeType,
              size: file.size,
              folderPath,
              onProgress: (step) => {
                const fullStep = `${fileCounter}${step}`;
                setStatusMessage(fullStep);
                onProgressUpdate?.(fullStep);
              },
              onTransferProgress: (transfer) => {
                setUploadProgress({
                  fileIndex: i + 1,
                  totalFiles: files.length,
                  fileName: file.name,
                  phase: transfer.phase,
                  fileBytesSent: transfer.bytesSent,
                  fileTotalBytes: transfer.totalBytes || file.size || 0,
                  filePercent: transfer.percent,
                  overallPercent: computeOverallBatchPercent(
                    i,
                    files.length,
                    transfer.percent,
                  ),
                  message: transfer.message,
                });
              },
            });

          if (uploaded.linkSharingRestricted) {
            anyLinkRestricted = true;
          }

          results.push({
            id: uploaded.id,
            name: uploaded.name,
            url: uploaded.webViewLink,
            downloadUrl: uploaded.webContentLink,
            size: uploaded.size,
            type: "google-drive",
          });
        }

        if (anyLinkRestricted) {
          Toast.show({
            type: "info",
            text1: "Check Drive Sharing Settings",
            text2:
              "Uploaded to Drive, but public link sharing was restricted. Verify file visibility in Google Drive.",
          });
        }

        return results;
      } catch (err) {
        const uploadedIds = results.map((file) => file.id);
        if (uploadedIds.length > 0) {
          try {
            const accessToken = await ensureValidAccessToken(appUserId);
            await Promise.all(
              uploadedIds.map((id) => deleteGoogleDriveFile(id, accessToken)),
            );
          } catch {
            // Best-effort cleanup of partial uploads
          }
        }
        throw err;
      } finally {
        setIsUploading(false);
        setStatusMessage(null);
        setUploadProgress(null);
      }
    },
    [appUserId],
  );

  const deleteFiles = useCallback(
    async (fileIds: string[]): Promise<void> => {
      if (!appUserId) {
        throw new Error(
          "Sign in to UniCompanion before managing Drive files.",
        );
      }
      if (fileIds.length === 0) return;

      let accessToken = await ensureValidAccessToken(appUserId);
      let outcomes = await Promise.allSettled(
        fileIds.map((id) => deleteGoogleDriveFile(id, accessToken)),
      );

      const authFailedIds = fileIds.filter((_, idx) => {
        const outcome = outcomes[idx];
        return (
          outcome.status === "rejected" &&
          outcome.reason instanceof GoogleDriveAuthError
        );
      });

      if (authFailedIds.length > 0) {
        accessToken = await ensureValidAccessToken(appUserId, {
          forceRefresh: true,
        });
        outcomes = await Promise.allSettled(
          authFailedIds.map((id) => deleteGoogleDriveFile(id, accessToken)),
        );
      }

      const firstRejected = outcomes.find(
        (result): result is PromiseRejectedResult => result.status === "rejected",
      );
      if (firstRejected) {
        const reason = firstRejected.reason;
        throw reason instanceof Error
          ? reason
          : new Error("Could not delete one or more Google Drive files.");
      }
    },
    [appUserId],
  );

  const activeTokens = tokens && tokens.appUserId === appUserId ? tokens : null;
  const resolvedStatus = statusQuery.data;
  const isConnected = Boolean(
    resolvedStatus ? resolvedStatus.isConnected : activeTokens,
  );
  const resolvedEmail = isConnected
    ? (resolvedStatus?.email ?? activeTokens?.email)
    : undefined;
  const resolvedUserName = isConnected
    ? (resolvedStatus?.name ?? activeTokens?.name)
    : undefined;
  const resolvedAvatarUrl = isConnected
    ? (resolvedStatus?.avatarUrl ?? activeTokens?.avatarUrl)
    : undefined;

  return {
    isConnected,
    email: resolvedEmail,
    userName: resolvedUserName,
    avatarUrl: resolvedAvatarUrl,
    isLoading: Boolean(
      isUserPending || (appUserId && statusQuery.isPending && !resolvedStatus),
    ),
    isConnecting,
    isDisconnecting,
    isUploading,
    statusMessage,
    uploadProgress,
    connect,
    switchAccount,
    disconnect,
    ensureConnected,
    uploadFiles,
    deleteFiles,
    refreshStatus,
  };
}
