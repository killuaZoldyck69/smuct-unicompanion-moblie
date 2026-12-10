import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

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
                  {isCompact ? accountLabel : `${accountLabel} • ${contextHint}`}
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
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Switch Google Drive account"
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
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel="Disconnect Google Drive"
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
              <View style={styles.confirmRow}>
                <Text style={styles.confirmText}>
                  Unlink this Google Drive account?
                </Text>
                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    style={styles.confirmCancelBtn}
                    onPress={() => setConfirmDisconnect(false)}
                    disabled={isBusy}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel unlinking Google Drive"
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
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel="Confirm unlink Google Drive"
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
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Connect Google Drive"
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
                Course Hub files are stored in your Drive. {contextHint}.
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
          >
            {isConnecting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Feather
                  name="link-2"
                  size={14}
                  color={colors.white}
                  style={{ marginRight: 6 }}
                />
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

const styles = StyleSheet.create({
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.slate50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 14,
  },
  loadingContainerCompact: {
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginBottom: 10,
  },
  loadingText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate600,
  },
  connectPromptContainer: {
    backgroundColor: colors.semantic.blue.tint,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    padding: 13,
    marginBottom: 14,
  },
  promptHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
    gap: 10,
  },
  driveIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.semantic.blue.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  driveIconWrapCompact: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: colors.semantic.blue.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  promptTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.semantic.blue.deep,
    marginBottom: 2,
  },
  promptSubTitle: {
    fontFamily,
    fontSize: 11.5,
    color: colors.semantic.blue.solid,
    lineHeight: 16,
  },
  connectButton: {
    backgroundColor: colors.semantic.blue.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 10,
  },
  connectButtonText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.white,
  },
  compactPromptContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.semantic.blue.tint,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginBottom: 10,
  },
  compactPromptTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.blue.deep,
  },
  compactPromptSub: {
    fontFamily,
    fontSize: 10.5,
    color: colors.semantic.blue.accent,
    marginTop: 1,
  },
  compactConnectBtn: {
    backgroundColor: colors.semantic.blue.accent,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  compactConnectBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
  },
  connectedOuter: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  connectedOuterCompact: {
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 9,
    marginBottom: 10,
  },
  connectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconCircleConnected: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.semantic.emerald.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconCircleCompact: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  connectedTitle: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.semantic.emerald.darkText,
  },
  connectedSubText: {
    fontFamily,
    fontSize: 11,
    color: colors.semantic.emerald.accent,
    marginTop: 1,
  },
  actionsCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  switchBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    minWidth: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  switchBtnText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
  },
  unlinkIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  unlinkIconBtnActive: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  confirmRow: {
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: colors.semantic.emerald.mintBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  confirmText: {
    flex: 1,
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.semantic.emerald.darkText,
  },
  confirmActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  confirmCancelBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  confirmCancelText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate600,
  },
  confirmUnlinkBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: colors.semantic.red.accent,
  },
  confirmUnlinkText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.white,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
