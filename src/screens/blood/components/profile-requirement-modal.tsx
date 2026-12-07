import React, { memo } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BLOOD_THEME, fontFamily } from "../constants";

export interface ProfileRequirementModalProps {
  visible: boolean;
  missingPhone: boolean;
  missingBloodGroup: boolean;
  onCompleteProfile: () => void;
  onClose: () => void;
}

export const ProfileRequirementModal = memo(function ProfileRequirementModal({
  visible,
  missingPhone,
  missingBloodGroup,
  onCompleteProfile,
  onClose,
}: ProfileRequirementModalProps) {
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(visible, "light-content", "dark-content");

  return (
    <Modal
      visible={syncedVisible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View style={styles.card}>
          <View style={styles.iconBox}>
            <Feather name="shield" size={26} color={BLOOD_THEME.crimson} />
          </View>

          <Text style={styles.title}>Profile Requirements Needed</Text>
          <Text style={styles.subtitle}>
            To protect campus safety and ensure volunteers can coordinate
            immediately during emergencies, you must complete the following
            items in your profile before continuing.
          </Text>

          <View style={styles.checklistContainer}>
            <View
              style={[
                styles.checklistItem,
                missingPhone ? styles.itemMissing : styles.itemComplete,
              ]}
            >
              <View
                style={[
                  styles.itemIconCircle,
                  missingPhone ? styles.iconMissing : styles.iconComplete,
                ]}
              >
                <Feather
                  name={missingPhone ? "alert-circle" : "check"}
                  size={15}
                  color={
                    missingPhone ? BLOOD_THEME.crimson : BLOOD_THEME.emerald
                  }
                />
              </View>
              <View style={styles.itemTextContainer}>
                <View style={styles.itemHeaderRow}>
                  <Text style={styles.itemTitle}>Phone Number</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      missingPhone
                        ? styles.statusBadgeMissing
                        : styles.statusBadgeComplete,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        missingPhone
                          ? styles.statusBadgeTextMissing
                          : styles.statusBadgeTextComplete,
                      ]}
                    >
                      {missingPhone ? "MISSING" : "PROVIDED"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.itemDescription}>
                  {missingPhone
                    ? "Add an emergency contact number so donors can reach you."
                    : "Verified contact number already in profile."}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.checklistItem,
                missingBloodGroup ? styles.itemMissing : styles.itemComplete,
              ]}
            >
              <View
                style={[
                  styles.itemIconCircle,
                  missingBloodGroup ? styles.iconMissing : styles.iconComplete,
                ]}
              >
                <Feather
                  name={missingBloodGroup ? "alert-circle" : "check"}
                  size={15}
                  color={
                    missingBloodGroup
                      ? BLOOD_THEME.crimson
                      : BLOOD_THEME.emerald
                  }
                />
              </View>
              <View style={styles.itemTextContainer}>
                <View style={styles.itemHeaderRow}>
                  <Text style={styles.itemTitle}>Blood Group</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      missingBloodGroup
                        ? styles.statusBadgeMissing
                        : styles.statusBadgeComplete,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        missingBloodGroup
                          ? styles.statusBadgeTextMissing
                          : styles.statusBadgeTextComplete,
                      ]}
                    >
                      {missingBloodGroup ? "MISSING" : "PROVIDED"}
                    </Text>
                  </View>
                </View>
                <Text style={styles.itemDescription}>
                  {missingBloodGroup
                    ? "Select your verified blood group in your campus profile."
                    : "Blood group recorded in campus profile."}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={onCompleteProfile}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Complete profile now"
            >
              <Feather
                name="user"
                size={16}
                color={BLOOD_THEME.white}
                style={styles.primaryBtnLeftIcon}
              />
              <Text style={styles.primaryBtnText}>Complete Profile</Text>
              <Feather
                name="arrow-right"
                size={15}
                color={BLOOD_THEME.white}
                style={styles.primaryBtnRightIcon}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={onClose}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Dismiss modal"
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: BLOOD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 22,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    ...BLOOD_THEME.shadow,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: BLOOD_THEME.roseBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  checklistContainer: {
    width: "100%",
    gap: 10,
    marginBottom: 20,
  },
  checklistItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  itemMissing: {
    backgroundColor: BLOOD_THEME.errorTint,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  itemComplete: {
    backgroundColor: BLOOD_THEME.emeraldTint,
    borderColor: BLOOD_THEME.emeraldAlpha15,
  },
  itemIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  iconMissing: {
    backgroundColor: BLOOD_THEME.roseBg,
  },
  iconComplete: {
    backgroundColor: BLOOD_THEME.emeraldSoft,
  },
  itemTextContainer: {
    flex: 1,
  },
  itemHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  itemTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeMissing: {
    backgroundColor: BLOOD_THEME.roseAlpha08,
  },
  statusBadgeComplete: {
    backgroundColor: BLOOD_THEME.emeraldAlpha15,
  },
  statusBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  statusBadgeTextMissing: {
    color: BLOOD_THEME.crimson,
  },
  statusBadgeTextComplete: {
    color: BLOOD_THEME.emerald,
  },
  itemDescription: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    lineHeight: 16,
  },
  actionsContainer: {
    width: "100%",
    gap: 8,
  },
  primaryBtn: {
    flexDirection: "row",
    width: "100%",
    height: 46,
    borderRadius: 14,
    backgroundColor: BLOOD_THEME.crimson,
    alignItems: "center",
    justifyContent: "center",
    ...BLOOD_THEME.shadow,
  },
  primaryBtnLeftIcon: {
    marginRight: 7,
  },
  primaryBtnRightIcon: {
    marginLeft: 6,
  },
  primaryBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  secondaryBtn: {
    width: "100%",
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.surfaceMuted,
  },
  secondaryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
  },
});
