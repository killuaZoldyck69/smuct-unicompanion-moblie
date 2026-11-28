import React from "react";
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

interface GoogleDriveConnectPromptProps {
  isConnected: boolean;
  userEmail?: string;
  isConnecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  hasClientIdConfigured: boolean;
}

export const GoogleDriveConnectPrompt: React.FC<GoogleDriveConnectPromptProps> =
  React.memo(
    ({
      isConnected,
      userEmail,
      isConnecting,
      onConnect,
      onDisconnect,
      hasClientIdConfigured,
    }) => {
      if (!hasClientIdConfigured) {
        return (
          <View style={styles.configNoticeContainer}>
            <Feather
              name="info"
              size={16}
              color={colors.semantic.amber.accent}
              style={{ marginRight: 8 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.configNoticeTitle}>Google Drive Setup</Text>
              <Text style={styles.configNoticeText}>
                Add{" "}
                <Text style={{ fontWeight: "700" }}>
                  EXPO_PUBLIC_GOOGLE_CLIENT_ID
                </Text>{" "}
                to your .env file to enable 1-tap Google Drive uploads.
              </Text>
            </View>
          </View>
        );
      }

      if (isConnected) {
        return (
          <View style={styles.connectedContainer}>
            <View style={styles.iconCircleConnected}>
              <Feather
                name="check"
                size={14}
                color={colors.semantic.emerald.accent}
              />
            </View>
            <View style={styles.textWrap}>
              <View style={styles.statusRow}>
                <Text style={styles.connectedTitle}>
                  Connected to Google Drive
                </Text>
              </View>
              <Text style={styles.connectedSubText} numberOfLines={1}>
                {userEmail || "Personal Google Account"} • Anyone with the link
                can view shared files
              </Text>
            </View>
            <TouchableOpacity
              style={styles.disconnectBtn}
              onPress={onDisconnect}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Disconnect Google Drive"
            >
              <Text style={styles.disconnectBtnText}>Switch</Text>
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
            <View style={{ flex: 1 }}>
              <Text style={styles.promptTitle}>
                Connect Google Drive to upload
              </Text>
              <Text style={styles.promptSubTitle}>
                Course Hub files are stored in your Drive. Anyone with the link
                can view files you share.
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.connectButton, isConnecting && { opacity: 0.8 }]}
            onPress={onConnect}
            disabled={isConnecting}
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
  connectedContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.softTint,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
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
  textWrap: {
    flex: 1,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 1,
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
  },
  disconnectBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  disconnectBtnText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
  },
  configNoticeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.amber.tint,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.semantic.amber.soft,
    padding: 10,
    marginBottom: 14,
  },
  configNoticeTitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.amber.darkText,
    marginBottom: 1,
  },
  configNoticeText: {
    fontFamily,
    fontSize: 11,
    color: colors.semantic.amber.deep,
    lineHeight: 15,
  },
});
