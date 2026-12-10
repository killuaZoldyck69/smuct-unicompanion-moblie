import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { GoogleDriveAccountBanner } from "@/components/google-drive/GoogleDriveAccountBanner";
import { useGoogleDrive } from "@/hooks/use-google-drive";
import { colors } from "@/theme/colors";
import { PROFILE_COLORS, SPACING, fontFamily } from "../../constants";

interface ProfileDriveCardProps {
  isOffline?: boolean;
}

export const ProfileDriveCard: React.FC<ProfileDriveCardProps> = ({
  isOffline = false,
}) => {
  const googleDrive = useGoogleDrive();

  return (
    <View style={styles.card}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionIconBadge}>
          <Feather
            name="hard-drive"
            size={15}
            color={colors.semantic.blue.accent}
          />
        </View>
        <Text style={styles.sectionLabel}>CONNECTED STORAGE</Text>
      </View>

      <Text style={styles.sectionSubtitle}>
        Course Hub materials, stream attachments, and submissions are saved to
        your linked Google Drive account.
      </Text>

      <View style={styles.bannerWrap}>
        <GoogleDriveAccountBanner
          isConnected={googleDrive.isConnected}
          isLoading={googleDrive.isLoading}
          userEmail={googleDrive.email}
          isConnecting={googleDrive.isConnecting}
          isDisconnecting={googleDrive.isDisconnecting}
          disabled={isOffline}
          variant="card"
          onConnect={googleDrive.connect}
          onSwitch={googleDrive.switchAccount}
          onDisconnect={googleDrive.disconnect}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: PROFILE_COLORS.white,
    borderRadius: PROFILE_COLORS.cardRadius,
    padding: SPACING.lg,
    marginBottom: SPACING.cardGap,
    borderWidth: 1,
    borderColor: PROFILE_COLORS.subtleBorder,
    ...PROFILE_COLORS.shadow,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: SPACING.xs,
  },
  sectionIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.semantic.blue.tint,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.blue.accent,
    letterSpacing: 0.8,
  },
  sectionSubtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    lineHeight: 17,
    marginBottom: SPACING.md,
  },
  bannerWrap: {
    marginBottom: -14,
  },
});
