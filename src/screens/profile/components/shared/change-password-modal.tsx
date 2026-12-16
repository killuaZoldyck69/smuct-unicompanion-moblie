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
import { authClient } from "@/services/auth-client";
import { setStoredSessionToken } from "@/services/session-storage";
import { PasswordCriteriaChips } from "@/features/auth/components/password-criteria-chips";
import {
  getPasswordCriteria,
  validatePassword,
} from "@/utils/password-validator";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { SPACING } from "../../constants";
import { ProfileModalFrame } from "./profile-modal-frame";

interface ChangePasswordModalProps {
  visible: boolean;
  isOffline: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  visible,
  isOffline,
  onClose,
}) => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const newPasswordRef = useRef<TextInput | null>(null);
  const confirmPasswordRef = useRef<TextInput | null>(null);

  const criteria = getPasswordCriteria(newPassword);
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    criteria.allValid &&
    passwordsMatch &&
    !isSubmitting &&
    !isOffline;

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setErrorMsg(null);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (isOffline) {
      setErrorMsg("You appear to be offline. Connect to the internet to change your password.");
      return;
    }

    if (!currentPassword) {
      setErrorMsg("Please enter your current password.");
      return;
    }

    const validation = validatePassword(newPassword);
    if (!validation.isValid) {
      setErrorMsg(
        validation.error ||
          "Password does not meet security requirements.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("New passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg("New password must be different from your current password.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (res?.error) {
        throw new Error(
          res.error.message || "Unable to update your password.",
        );
      }

      if (Platform.OS !== "web" && res?.data?.token) {
        await setStoredSessionToken(String(res.data.token));
      }

      resetForm();
      onClose();

      Toast.show({
        type: "success",
        text1: "Password Updated",
        text2: "Your password was changed and other active sessions were signed out.",
        visibilityTime: 4500,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Failed to update password. Please verify your current password.";
      setErrorMsg(message);
      Toast.show({
        type: "error",
        text1: "Password Update Failed",
        text2: message,
        visibilityTime: 4500,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ProfileModalFrame
      visible={visible}
      onClose={handleClose}
      dismissDisabled={isSubmitting}
      keyboardAvoiding={true}
      scrollable={true}
      horizontalPadding={SPACING.xl}
      cardStyle={styles.modalCard}
      backdropAccessibilityLabel="Cancel password change"
    >
      <View style={styles.iconCircle}>
        <Feather name="lock" size={22} color={colors.semantic.indigo.solid} />
      </View>

      <Text style={styles.title} accessibilityRole="header">
        Change Password
      </Text>
      <Text style={styles.description}>
        Updating your password automatically signs out all other devices.
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Current Password</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={currentPassword}
            onChangeText={(value) => {
              setCurrentPassword(value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Enter current password"
            placeholderTextColor={colors.slate400}
            secureTextEntry={!showCurrent}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => newPasswordRef.current?.focus()}
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Current Password"
          />
          <TouchableOpacity
            onPress={() => setShowCurrent((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={showCurrent ? "Hide current password" : "Show current password"}
          >
            <Feather
              name={showCurrent ? "eye" : "eye-off"}
              size={18}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>New Password</Text>
        <View style={styles.inputRow}>
          <TextInput
            ref={newPasswordRef}
            style={styles.input}
            value={newPassword}
            onChangeText={(value) => {
              setNewPassword(value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Enter new password"
            placeholderTextColor={colors.slate400}
            secureTextEntry={!showNew}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="New Password"
          />
          <TouchableOpacity
            onPress={() => setShowNew((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={showNew ? "Hide new password" : "Show new password"}
          >
            <Feather
              name={showNew ? "eye" : "eye-off"}
              size={18}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
      </View>

      {newPassword.length > 0 ? (
        <PasswordCriteriaChips password={newPassword} />
      ) : null}

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Confirm New Password</Text>
        <View style={styles.inputRow}>
          <TextInput
            ref={confirmPasswordRef}
            style={styles.input}
            value={confirmPassword}
            onChangeText={(value) => {
              setConfirmPassword(value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Re-enter new password"
            placeholderTextColor={colors.slate400}
            secureTextEntry={!showConfirm}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (canSubmit) {
                void handleSubmit();
              }
            }}
            editable={!isSubmitting}
            accessible={true}
            accessibilityLabel="Confirm New Password"
          />
          <TouchableOpacity
            onPress={() => setShowConfirm((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityLabel={showConfirm ? "Hide confirm password" : "Show confirm password"}
          >
            <Feather
              name={showConfirm ? "eye" : "eye-off"}
              size={18}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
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
            disabled={isSubmitting}
            android_ripple={{ color: colors.navyAlpha08 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Cancel password change"
            accessibilityState={{ disabled: isSubmitting }}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <View style={styles.actionButtonClip}>
          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              !canSubmit && styles.submitButtonDisabled,
              pressed && Platform.OS !== "android" && styles.pressedOpacity,
            ]}
            onPress={handleSubmit}
            disabled={!canSubmit}
            android_ripple={{ color: colors.whiteAlpha20 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Update Password"
            accessibilityState={{ disabled: !canSubmit, busy: isSubmitting }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.submitText}>Update Password</Text>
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
    backgroundColor: colors.semantic.indigo.tint,
    borderWidth: 1,
    borderColor: colors.semantic.indigo.border,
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
    marginBottom: 6,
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
    marginBottom: 12,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.slate700,
    marginBottom: 6,
  },
  inputRow: {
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
  input: {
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
    marginTop: 4,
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
  submitButton: {
    minHeight: 46,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.navyDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.48,
  },
  pressedOpacity: {
    opacity: 0.85,
  },
  submitText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
});
