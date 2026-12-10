import React from "react";
import { GoogleDriveAccountBanner } from "@/components/google-drive/GoogleDriveAccountBanner";

interface GoogleDriveConnectPromptProps {
  isConnected: boolean;
  isLoading?: boolean;
  userEmail?: string;
  isConnecting: boolean;
  isDisconnecting?: boolean;
  disabled?: boolean;
  onConnect: () => void;
  onSwitch?: () => void;
  onDisconnect: () => void;
}

export const GoogleDriveConnectPrompt: React.FC<GoogleDriveConnectPromptProps> =
  React.memo(
    ({
      isConnected,
      isLoading = false,
      userEmail,
      isConnecting,
      isDisconnecting = false,
      disabled = false,
      onConnect,
      onSwitch,
      onDisconnect,
    }) => {
      return (
        <GoogleDriveAccountBanner
          isConnected={isConnected}
          isLoading={isLoading}
          userEmail={userEmail}
          isConnecting={isConnecting}
          isDisconnecting={isDisconnecting}
          disabled={disabled}
          variant="card"
          onConnect={onConnect}
          onSwitch={onSwitch ?? onConnect}
          onDisconnect={onDisconnect}
        />
      );
    },
  );
