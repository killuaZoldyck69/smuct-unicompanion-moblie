import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { deleteMyAccountAPI } from "@/services/user-service";
import { clearAllDriveTokensOnDevice } from "@/services/google-drive/drive-auth";
import { resetPushTokenSyncState } from "@/services/push-token.service";
import { clearStoredAuthSession } from "@/services/session-storage";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { SPACING } from "../../constants";
import { ProfileModalFrame } from "./profile-modal-frame";

interface DeleteAccountModalProps {
  visible: boolean;
  isOffline: boolean;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  isOffline,
  onClose,
}) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const confirmInputRef = useRef<TextInput | null>(null);

  const canConfirm =
    confirmText.trim() === "DELETE" &&
    password.length > 0 &&
    !isDeleting &&
    !isOffline;

  const handleClose = () => {
    if (isDeleting) return;
    setPassword("");
    setShowPassword(false);
    setConfirmText("");
    setErrorMsg(null);
    onClose();
  };

  const handleDelete = async () => {
    if (isOffline) {
      setErrorMsg("You appear to be offline. Connect to the internet to delete your account.");
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your current password to confirm deletion.");
      return;
    }

    if (confirmText.trim() !== "DELETE") {
      setErrorMsg('Please type "DELETE" exactly in uppercase to confirm.');
      return;
    }

    setIsDeleting(true);
    setErrorMsg(null);

    try {
      const result = await deleteMyAccountAPI("DELETE", password);

      await clearStoredAuthSession().catch(() => {});
      await clearAllDriveTokensOnDevice(user?.id).catch(() => {});
      resetPushTokenSyncState();

      queryClient.setQueryData(["currentUser"], null);
      queryClient.clear();

      setPassword("");
      setShowPassword(false);
      setConfirmText("");
      onClose();

      Toast.show({
        type: "success",
        text1: "Account Deleted",
        text2: result.isPermanentlyBlocked
          ? "Your account has been permanently removed."
          : `Your data was removed (${result.cooldownDays}-day re-registration cooldown applies).`,
        visibilityTime: 5000,
      });

      router.replace("/(auth)/login");
    } catch (error: unknown) {
      const message = extractApiErrorMessage(
        error,
        "Unable to delete your account right now.",
        isOffline
      );
      setErrorMsg(message);
      Toast.show({
        type: "error",
        text1: "Deletion Blocked",
        text2: message,
        visibilityTime: 4500,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ProfileModalFrame
      visible={visible}
      onClose={handleClose}
      dismissDisabled={isDeleting}
      keyboardAvoiding={true}
      scrollable={true}
      horizontalPadding={SPACING.xl}
      cardStyle={styles.modalCard}
      backdropAccessibilityLabel="Cancel account deletion"
    >
      <View style={styles.iconCircle}>
        <Feather name="alert-triangle" size={22} color={colors.semantic.red.accent} />
      </View>

      <Text style={styles.title} accessibilityRole="header">
        Delete Account
      </Text>
      <Text style={styles.description}>
        This permanently erases your profile, sessions, push tokens, and uploaded
        photo. A non-reversible security hash enforces a 30-day re-registration
        cooldown (or permanent block after repeated deletions).
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Current Password</Text>
        <View style={styles.passwordInputRow}>
          <TextInput
            style={styles.passwordInput}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Enter current password"
            placeholderTextColor={colors.slate400}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => confirmInputRef.current?.focus()}
            editable={!isDeleting}
            accessible={true}
            accessibilityLabel="Current Password"
          />
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            disabled={isDeleting}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Hide password" : "Show password"}
          >
            <Feather
              name={showPassword ? "eye" : "eye-off"}
              size={18}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>
          Type <Text style={styles.keyword}>DELETE</Text> to confirm
        </Text>
        <TextInput
          ref={confirmInputRef}
          style={styles.input}
          value={confirmText}
          onChangeText={(value) => {
            setConfirmText(value);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="DELETE"
          placeholderTextColor={colors.slate400}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (canConfirm) {
              void handleDelete();
            }
          }}
          editable={!isDeleting}
          accessible={true}
          accessibilityLabel="Type DELETE to confirm account deletion"
        />
      </View>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <Feather name="info" size={14} color={colors.semantic.red.deep} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        <View style={styles.actionButtonClip}>
          <Pressable
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && Platform.OS !== "android" && styles.pressedOpacity,
            ]}
            onPress={handleClose}
            disabled={isDeleting}
            android_ripple={{ color: colors.navyAlpha08 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Cancel account deletion"
            accessibilityState={{ disabled: isDeleting }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <View style={styles.actionButtonClip}>
          <Pressable
            style={({ pressed }) => [
              styles.deleteButton,
              !canConfirm && styles.deleteButtonDisabled,
              pressed && Platform.OS !== "android" && styles.pressedOpacity,
            ]}
            onPress={handleDelete}
            disabled={!canConfirm}
            android_ripple={{ color: colors.whiteAlpha20 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Delete account forever"
            accessibilityState={{ disabled: !canConfirm, busy: isDeleting }}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.deleteText}>Delete Forever</Text>
            )}
          </Pressable>
        </View>
      </View>
    </ProfileModalFrame>
  );
};

const styles = StyleSheet.create({
  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 6,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyDeep,
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    fontFamily,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.slate600,
    textAlign: "center",
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.slate700,
    marginBottom: 6,
  },
  keyword: {
    fontWeight: "800",
    color: colors.semantic.red.accent,
  },
  input: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: colors.navyDeep,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate300,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    letterSpacing: 1,
  },
  passwordInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate300,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 4,
    minHeight: 48,
  },
  passwordInput: {
    flex: 1,
    fontFamily,
    fontSize: 14.5,
    fontWeight: "600",
    color: colors.navyDeep,
    paddingVertical: 10,
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.semantic.red.deep,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButtonClip: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  cancelButton: {
    minHeight: 46,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.slate600,
  },
  deleteButton: {
    minHeight: 46,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.semantic.red.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteButtonDisabled: {
    backgroundColor: colors.semantic.red.light,
    opacity: 0.55,
  },
  pressedOpacity: {
    opacity: 0.85,
  },
  deleteText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
});
