import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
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

      <Text style={styles.title}>Change Password</Text>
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
            editable={!isSubmitting}
          />
          <TouchableOpacity
            onPress={() => setShowCurrent((prev) => !prev)}
            style={styles.eyeButton}
            disabled={isSubmitting}
            accessibilityLabel={showCurrent ? "Hide current password" : "Show current password"}
          >
            <Feather
              name={showCurrent ? "eye-off" : "eye"}
              size={17}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>New Password</Text>
        <View style={styles.inputRow}>
          <TextInput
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
            editable={!isSubmitting}
          />
          <TouchableOpacity
            onPress={() => setShowNew((prev) => !prev)}
            style={styles.eyeButton}
            disabled={isSubmitting}
            accessibilityLabel={showNew ? "Hide new password" : "Show new password"}
          >
            <Feather
              name={showNew ? "eye-off" : "eye"}
              size={17}
              color={colors.slate500}
            />
          </TouchableOpacity>
        </View>
      </View>

      {newPassword.length > 0 ? (
        <View style={styles.criteriaBox}>
          {[
            { ok: criteria.hasMinLength && criteria.hasMaxLength, label: "8–128 characters" },
            { ok: criteria.hasUppercase, label: "One uppercase letter (A-Z)" },
            { ok: criteria.hasLowercase, label: "One lowercase letter (a-z)" },
            { ok: criteria.hasNumber, label: "One number (0-9)" },
            { ok: criteria.hasSpecialChar, label: "One special character (!@#$%)" },
          ].map((item) => (
            <View key={item.label} style={styles.criteriaRow}>
              <Feather
                name={item.ok ? "check-circle" : "circle"}
                size={13}
                color={item.ok ? colors.semantic.emerald.solid : colors.slate400}
              />
              <Text
                style={[
                  styles.criteriaText,
                  item.ok && styles.criteriaTextValid,
                ]}
              >
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Confirm New Password</Text>
        <View style={styles.inputRow}>
          <TextInput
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
            editable={!isSubmitting}
          />
          <TouchableOpacity
            onPress={() => setShowConfirm((prev) => !prev)}
            style={styles.eyeButton}
            disabled={isSubmitting}
            accessibilityLabel={showConfirm ? "Hide confirm password" : "Show confirm password"}
          >
            <Feather
              name={showConfirm ? "eye-off" : "eye"}
              size={17}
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
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleClose}
          disabled={isSubmitting}
          activeOpacity={0.75}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.submitText}>Update Password</Text>
          )}
        </TouchableOpacity>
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
    elevation: 10,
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
    paddingRight: 8,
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
    padding: 8,
  },
  criteriaBox: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    gap: 5,
  },
  criteriaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  criteriaText: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
  },
  criteriaTextValid: {
    color: colors.semantic.emerald.darker,
    fontWeight: "600",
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
  cancelButton: {
    flex: 1,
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
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.navyDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButtonDisabled: {
    opacity: 0.55,
  },
  submitText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.white,
  },
});
