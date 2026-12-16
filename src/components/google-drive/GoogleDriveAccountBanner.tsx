import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { googleDriveBannerStyles as styles } from "./google-drive-banner.styles";

export interface GoogleDriveAccountBannerProps {
  isConnected: boolean;
  isLoading?: boolean;
  userEmail?: string;
  isConnecting: boolean;
  isDisconnecting?: boolean;
  disabled?: boolean;
  variant?: "card" | "compact";
  contextHint?: string;
  onConnect: () => void;
  onSwitch: () => void;
  onDisconnect: () => void;
}

const COMPACT_TOUCH_HIT_SLOP = { top: 6, bottom: 6, left: 6, right: 6 };
const ACTION_TOUCH_HIT_SLOP = { top: 8, bottom: 8, left: 6, right: 6 };
const UNLINK_ICON_HIT_SLOP = { top: 8, bottom: 8, left: 6, right: 8 };

export const GoogleDriveAccountBanner: React.FC<GoogleDriveAccountBannerProps> =
  React.memo(
    ({
      isConnected,
      isLoading = false,
      userEmail,
      isConnecting,
      isDisconnecting = false,
      disabled = false,
      variant = "card",
      contextHint = "Anyone with the link can view shared files",
      onConnect,
      onSwitch,
      onDisconnect,
    }) => {
      const [confirmDisconnect, setConfirmDisconnect] = useState(false);

      useEffect(() => {
        if (!isConnected) {
          setConfirmDisconnect(false);
        }
      }, [isConnected]);

      const isBusy = disabled || isConnecting || isDisconnecting;
      const isCompact = variant === "compact";
      const normalizedHint = contextHint.trim().replace(/\.+$/, "");

      if (isLoading && !isConnected) {
        return (
          <View
            style={[
              styles.loadingContainer,
              isCompact && styles.loadingContainerCompact,
            ]}
            accessibilityLabel="Checking Google Drive connection"
          >
            <ActivityIndicator size="small" color={colors.slate500} />
            <Text style={styles.loadingText} numberOfLines={1}>
              Checking Google Drive connection...
            </Text>
          </View>
        );
      }

      if (isConnected) {
        const accountLabel = userEmail?.trim() || "Personal Google Account";

        return (
          <View
            style={[
              styles.connectedOuter,
              isCompact && styles.connectedOuterCompact,
            ]}
          >
            <View style={styles.connectedRow}>
              <View
                style={[
                  styles.iconCircleConnected,
                  isCompact && styles.iconCircleCompact,
                ]}
              >
                <Feather
                  name="check"
                  size={isCompact ? 12 : 14}
                  color={colors.semantic.emerald.accent}
                />
              </View>

              <View style={styles.textWrap}>
                <Text style={styles.connectedTitle} numberOfLines={1}>
                  {isCompact ? "Google Drive" : "Google Drive Connected"}
                </Text>
                <Text style={styles.connectedSubText} numberOfLines={1}>
                  {isCompact
                    ? accountLabel
                    : normalizedHint
                      ? `${accountLabel} • ${normalizedHint}`
                      : accountLabel}
                </Text>
              </View>

              <View style={styles.actionsCluster}>
                <TouchableOpacity
                  style={[styles.switchBtn, isBusy && styles.btnDisabled]}
                  onPress={() => {
                    setConfirmDisconnect(false);
                    onSwitch();
                  }}
                  disabled={isBusy}
                  hitSlop={ACTION_TOUCH_HIT_SLOP}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Switch Google Drive account"
                  accessibilityState={{ disabled: isBusy, busy: isConnecting }}
                >
                  {isConnecting ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.semantic.emerald.darker}
                    />
                  ) : (
                    <Text style={styles.switchBtnText}>Switch</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.unlinkIconBtn,
                    confirmDisconnect && styles.unlinkIconBtnActive,
                    isBusy && styles.btnDisabled,
                  ]}
                  onPress={() => setConfirmDisconnect((prev) => !prev)}
                  disabled={isBusy}
                  hitSlop={UNLINK_ICON_HIT_SLOP}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Disconnect Google Drive"
                  accessibilityState={{
                    disabled: isBusy,
                    busy: isDisconnecting,
                    expanded: confirmDisconnect,
                  }}
                >
                  {isDisconnecting ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.semantic.red.accent}
                    />
                  ) : (
                    <Feather
                      name="log-out"
                      size={13}
                      color={
                        confirmDisconnect
                          ? colors.semantic.red.accent
                          : colors.semantic.emerald.darker
                      }
                    />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {confirmDisconnect ? (
              <View
                style={styles.confirmRow}
                accessibilityLiveRegion="polite"
              >
                <Text style={styles.confirmText}>
                  Unlink this Google Drive account?
                </Text>
                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    style={styles.confirmCancelBtn}
                    onPress={() => setConfirmDisconnect(false)}
                    disabled={isBusy}
                    hitSlop={ACTION_TOUCH_HIT_SLOP}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel unlinking Google Drive"
                    accessibilityState={{ disabled: isBusy }}
                  >
                    <Text style={styles.confirmCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.confirmUnlinkBtn,
                      isBusy && styles.btnDisabled,
                    ]}
                    onPress={() => {
                      setConfirmDisconnect(false);
                      onDisconnect();
                    }}
                    disabled={isBusy}
                    hitSlop={ACTION_TOUCH_HIT_SLOP}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Confirm unlink Google Drive"
                    accessibilityState={{
                      disabled: isBusy,
                      busy: isDisconnecting,
                    }}
                  >
                    <Text style={styles.confirmUnlinkText}>Unlink</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>
        );
      }

      if (isCompact) {
        return (
          <View style={styles.compactPromptContainer}>
            <View style={styles.driveIconWrapCompact}>
              <Feather
                name="hard-drive"
                size={14}
                color={colors.semantic.blue.accent}
              />
            </View>
            <View style={styles.textWrap}>
              <Text style={styles.compactPromptTitle} numberOfLines={1}>
                Connect Google Drive
              </Text>
              <Text style={styles.compactPromptSub} numberOfLines={1}>
                Required to upload file attachments
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.compactConnectBtn, isBusy && styles.btnDisabled]}
              onPress={onConnect}
              disabled={isBusy}
              hitSlop={COMPACT_TOUCH_HIT_SLOP}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Connect Google Drive"
              accessibilityState={{ disabled: isBusy, busy: isConnecting }}
            >
              {isConnecting ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.compactConnectBtnText}>Connect</Text>
              )}
            </TouchableOpacity>
          </View>
        );
      }

      return (
        <View style={styles.connectPromptContainer}>
          <View style={styles.promptHeaderRow}>
            <View style={styles.driveIconWrap}>
              <Feather
                name="hard-drive"
                size={16}
                color={colors.semantic.blue.accent}
              />
            </View>
            <View style={styles.textWrap}>
              <Text style={styles.promptTitle}>
                Connect Google Drive to upload
              </Text>
              <Text style={styles.promptSubTitle}>
                {normalizedHint
                  ? `Course Hub files are stored in your Drive. ${normalizedHint}.`
                  : "Course Hub files are stored in your Drive."}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.connectButton, isBusy && styles.btnDisabled]}
            onPress={onConnect}
            disabled={isBusy}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Connect Google Drive"
            accessibilityState={{ disabled: isBusy, busy: isConnecting }}
          >
            {isConnecting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Feather name="link-2" size={14} color={colors.white} />
                <Text style={styles.connectButtonText}>
                  Connect Google Drive
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      );
    },
  );
