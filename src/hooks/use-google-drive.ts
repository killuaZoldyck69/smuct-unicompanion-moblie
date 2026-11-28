import { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Toast from "react-native-toast-message";
import {
  getStoredDriveTokens,
  connectGoogleDrive,
  disconnectGoogleDrive,
  restoreDriveConnection,
  uploadFileToGoogleDrive,
  deleteGoogleDriveFile,
  ensureValidAccessToken,
  isGoogleDriveConfigured,
  GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
  type DriveUploadPhase,
  type GoogleDriveTokens,
  type GoogleDriveUploadedFile,
} from "@/services/google-drive-service";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { syncGoogleDriveConnectionStatus } from "@/services/user-service";

// Deduplicates mount-time Drive status syncs across multiple mounted modals.
const lastSyncedStatusByUser = new Map<string, string>();
const inFlightSyncByUser = new Map<string, Promise<void>>();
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

export function useGoogleDrive() {
  const { user, isPending: isUserPending } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const queryClient = useQueryClient();
  const appUserId = user?.id;
  const [tokens, setTokens] = useState<GoogleDriveTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] =
    useState<DriveBatchUploadProgress | null>(null);

  useEffect(() => {
    if (!appUserId) return;
    let listeners = driveListenersByUser.get(appUserId);
    if (!listeners) {
      listeners = new Set();
      driveListenersByUser.set(appUserId, listeners);
    }
    const listener = (nextTokens: GoogleDriveTokens | null) => {
      setTokens(nextTokens);
    };
    listeners.add(listener);
    return () => {
      listeners?.delete(listener);
      if (listeners && listeners.size === 0) {
        driveListenersByUser.delete(appUserId);
      }
    };
  }, [appUserId]);

  const loadTokens = useCallback(async () => {
    if (!appUserId) {
      setTokens(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const stored = isOffline
        ? await getStoredDriveTokens(appUserId)
        : await restoreDriveConnection(appUserId).catch(() =>
            getStoredDriveTokens(appUserId),
          );
      setTokens(stored);
      notifyDriveListeners(appUserId, stored);

      const isConnected = Boolean(
        stored?.accessToken &&
          stored.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
      );
      const statusSignature = `${isConnected}:${isConnected ? stored?.email || "" : ""}`;
      if (
        !isOffline &&
        lastSyncedStatusByUser.get(appUserId) !== statusSignature &&
        (isConnected || lastSyncedStatusByUser.has(appUserId))
      ) {
        let syncPromise = inFlightSyncByUser.get(appUserId);
        if (!syncPromise) {
          syncPromise = (async () => {
            try {
              const statusChanged = await syncGoogleDriveConnectionStatus(
                isConnected,
                isConnected ? stored?.email : null,
              );
              lastSyncedStatusByUser.set(appUserId, statusSignature);
              if (statusChanged) {
                await queryClient.invalidateQueries({ queryKey: ["hubDetails"] });
              }
            } catch {
              // Background mount sync stays silent; explicit connect/disconnect surfaces feedback.
            } finally {
              inFlightSyncByUser.delete(appUserId);
            }
          })();
          inFlightSyncByUser.set(appUserId, syncPromise);
        }
        await syncPromise;
      }
    } catch {
      setTokens(null);
    } finally {
      setIsLoading(false);
    }
  }, [appUserId, isOffline, queryClient]);

  useEffect(() => {
    if (!isUserPending) {
      loadTokens();
    }
  }, [isUserPending, loadTokens]);

  const connect = useCallback(async (): Promise<boolean> => {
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
        text2: "Connect to the internet to link Google Drive.",
      });
      return false;
    }
    setIsConnecting(true);
    try {
      const newTokens = await connectGoogleDrive(appUserId);
      setTokens(newTokens);
      notifyDriveListeners(appUserId, newTokens);
      lastSyncedStatusByUser.set(appUserId, `true:${newTokens.email || ""}`);
      await queryClient.invalidateQueries({ queryKey: ["hubDetails"] });

      Toast.show({
        type: "success",
        text1: "Google Drive Connected",
        text2: `Linked to ${newTokens.email || "your Google Account"}.`,
      });
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not link Google Drive.";
      Toast.show({
        type: "error",
        text1: "Connection Failed",
        text2: msg,
      });
      return false;
    } finally {
      setIsConnecting(false);
    }
  }, [appUserId, isOffline, queryClient]);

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

    try {
      await disconnectGoogleDrive(appUserId);
      setTokens(null);
      notifyDriveListeners(appUserId, null);
      lastSyncedStatusByUser.set(appUserId, "false:");
      await queryClient.invalidateQueries({ queryKey: ["hubDetails"] });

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
    }
  }, [appUserId, isOffline, queryClient]);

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

          results.push({
            id: uploaded.id,
            name: uploaded.name,
            url: uploaded.webViewLink,
            downloadUrl: uploaded.webContentLink,
            size: uploaded.size,
            type: "google-drive",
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
          } catch (cleanupError) {
            console.warn(
              "[GoogleDrive] Failed to clean up partial uploads:",
              cleanupError,
            );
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

      const accessToken = await ensureValidAccessToken(appUserId);
      const outcomes = await Promise.allSettled(
        fileIds.map((id) => deleteGoogleDriveFile(id, accessToken)),
      );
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

  return {
    isConnected: Boolean(
      tokens &&
        tokens.appUserId === appUserId &&
        tokens.accessToken &&
        tokens.expiresAt > Date.now() + GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS,
    ),
    email: tokens && tokens.appUserId === appUserId ? tokens.email : undefined,
    userName: tokens && tokens.appUserId === appUserId ? tokens.name : undefined,
    avatarUrl:
      tokens && tokens.appUserId === appUserId ? tokens.avatarUrl : undefined,
    hasClientIdConfigured: isGoogleDriveConfigured(),
    isLoading: isLoading || isUserPending,
    isConnecting,
    isUploading,
    statusMessage,
    uploadProgress,
    connect,
    disconnect,
    ensureConnected,
    uploadFiles,
    deleteFiles,
    refreshStatus: loadTokens,
  };
}
