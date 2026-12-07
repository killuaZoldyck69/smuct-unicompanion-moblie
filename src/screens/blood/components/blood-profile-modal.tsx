import React, { memo, useRef, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { isSafeBloodImageUrl } from "@/features/blood/blood-logic";
import type { BloodAuthor } from "@/features/blood/types";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BLOOD_THEME, fontFamily } from "../constants";
import { formatBloodGroupSymbol } from "../utils";

interface BloodProfileModalProps {
  profile: BloodAuthor | null;
  onClose: () => void;
  onCall: (phone?: string) => void;
  onCopyPhone: (phone?: string) => void;
}

const formatSemester = (
  sem: number | string | null | undefined,
): string | null => {
  if (sem === null || sem === undefined || sem === "") return null;
  const num = typeof sem === "string" ? parseInt(sem, 10) : sem;
  if (!isNaN(num) && num > 0) {
    const s = ["th", "st", "nd", "rd"];
    const v = num % 100;
    const suffix = s[(v - 20) % 10] || s[v] || s[0];
    return `${num}${suffix} Semester`;
  }
  return String(sem);
};

export const BloodProfileModal = memo(function BloodProfileModal({
  profile,
  onClose,
  onCall,
  onCopyPhone,
}: BloodProfileModalProps) {
  const lastProfileRef = useRef<BloodAuthor | null>(null);
  if (profile) {
    lastProfileRef.current = profile;
  }
  const displayProfile = profile ?? lastProfileRef.current;

  const visible = Boolean(profile);
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(visible, "light-content", "dark-content");

  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const safeAvatarUrl =
    displayProfile?.image &&
    isSafeBloodImageUrl(displayProfile.image) &&
    failedImageUrl !== displayProfile.image
      ? displayProfile.image
      : null;

  const profileInitial = (displayProfile?.name || "U")
    .trim()
    .charAt(0)
    .toUpperCase();
  const profileBloodSymbol = formatBloodGroupSymbol(
    displayProfile?.bloodGroup || undefined,
  );
  const profileDept =
    displayProfile?.studentProfile?.department ||
    displayProfile?.teacherProfile?.department ||
    null;
  const profileBatch = displayProfile?.studentProfile?.batch || null;
  const profileSemester = formatSemester(
    displayProfile?.studentProfile?.currentSemester,
  );
  const profileDesignation =
    displayProfile?.teacherProfile?.designation ||
    (displayProfile?.role === "ADMIN" ? "System Administrator" : null);
  const profileRoom = displayProfile?.teacherProfile?.officeRoom || null;
  const profileRole =
    displayProfile?.role === "TEACHER"
      ? "Teacher"
      : displayProfile?.role === "ADMIN"
        ? "Admin"
        : displayProfile?.studentProfile
          ? "Student"
          : displayProfile?.role || null;

  const isPhoneMasked = Boolean(
    displayProfile?.phoneNumber && displayProfile.phoneNumber.includes("*"),
  );
  const canContact =
    displayProfile?.canContact !== false &&
    Boolean(displayProfile?.phoneNumber && !isPhoneMasked);

  return (
    <Modal
      visible={syncedVisible && Boolean(displayProfile)}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onClose}
    >
      {displayProfile ? (
        <View style={styles.overlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessible={false}
          />

          <View style={styles.card}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close profile details"
            >
              <Feather name="x" size={17} color={BLOOD_THEME.deepNavy} />
            </TouchableOpacity>

            {safeAvatarUrl ? (
              <ExpoImage
                source={{ uri: safeAvatarUrl }}
                style={styles.avatarImage}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => setFailedImageUrl(safeAvatarUrl)}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{profileInitial}</Text>
              </View>
            )}

            <Text style={styles.name} numberOfLines={2}>
              {displayProfile.name}
            </Text>

            <View style={styles.badgesRow}>
              {profileBloodSymbol && profileBloodSymbol !== "N/A" ? (
                <View style={styles.bloodBadge}>
                  <Feather
                    name="droplet"
                    size={11}
                    color={BLOOD_THEME.crimson}
                    style={styles.bloodIcon}
                  />
                  <Text style={styles.bloodText}>{profileBloodSymbol}</Text>
                </View>
              ) : null}

              {profileRole ? (
                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>{profileRole}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.detailsBox}>
              {profileDept ? (
                <View style={styles.detailRow}>
                  <View style={styles.iconBox}>
                    <Feather
                      name="book-open"
                      size={13}
                      color={BLOOD_THEME.subtleText}
                    />
                  </View>
                  <View style={styles.detailTextWrapper}>
                    <Text style={styles.detailLabel}>Department</Text>
                    <Text style={styles.detailValue} numberOfLines={2}>
                      {profileDept}
                    </Text>
                  </View>
                </View>
              ) : null}

              {profileBatch || profileSemester ? (
                <View style={styles.detailRow}>
                  <View style={styles.iconBox}>
                    <Feather
                      name="layers"
                      size={13}
                      color={BLOOD_THEME.subtleText}
                    />
                  </View>
                  <View style={styles.detailTextWrapper}>
                    <Text style={styles.detailLabel}>Academic Level</Text>
                    <Text style={styles.detailValue}>
                      {[
                        profileBatch ? `${profileBatch} Batch` : null,
                        profileSemester,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </Text>
                  </View>
                </View>
              ) : null}

              {profileDesignation ? (
                <View style={styles.detailRow}>
                  <View style={styles.iconBox}>
                    <Feather
                      name="briefcase"
                      size={13}
                      color={BLOOD_THEME.subtleText}
                    />
                  </View>
                  <View style={styles.detailTextWrapper}>
                    <Text style={styles.detailLabel}>Designation</Text>
                    <Text style={styles.detailValue}>
                      {[
                        profileDesignation,
                        profileRoom ? `Room ${profileRoom}` : null,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </Text>
                  </View>
                </View>
              ) : null}

              {displayProfile.phoneNumber ? (
                <View style={[styles.detailRow, styles.detailRowLast]}>
                  <View style={styles.iconBox}>
                    <Feather
                      name={isPhoneMasked ? "shield" : "phone"}
                      size={13}
                      color={
                        isPhoneMasked
                          ? BLOOD_THEME.subtleText
                          : BLOOD_THEME.emerald
                      }
                    />
                  </View>
                  <View style={styles.detailTextWrapper}>
                    <Text style={styles.detailLabel}>
                      {isPhoneMasked ? "Phone (Protected)" : "Phone Number"}
                    </Text>
                    <Text
                      style={[
                        styles.detailValue,
                        isPhoneMasked
                          ? styles.detailValueMasked
                          : styles.detailValueActive,
                      ]}
                    >
                      {displayProfile.phoneNumber}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>

            {canContact && (
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.callBtn}
                  onPress={() =>
                    onCall(displayProfile.phoneNumber || undefined)
                  }
                  activeOpacity={0.85}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Call user"
                >
                  <Feather
                    name="phone-call"
                    size={14}
                    color={BLOOD_THEME.white}
                    style={styles.actionBtnIcon}
                  />
                  <Text style={styles.callBtnText}>Direct Call</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() =>
                    onCopyPhone(displayProfile.phoneNumber || undefined)
                  }
                  activeOpacity={0.85}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Copy phone number"
                >
                  <Feather
                    name="copy"
                    size={14}
                    color={BLOOD_THEME.deepNavy}
                    style={styles.actionBtnIcon}
                  />
                  <Text style={styles.copyBtnText}>Copy Phone</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: BLOOD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
    alignItems: "center",
    ...BLOOD_THEME.shadow,
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 2,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  avatarText: {
    fontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
  },
  name: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    textAlign: "center",
    marginBottom: 8,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 14,
  },
  bloodIcon: {
    marginRight: 4,
  },
  bloodBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.roseBg,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: BLOOD_THEME.pillRadius,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  bloodText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: BLOOD_THEME.crimson,
  },
  roleBadge: {
    backgroundColor: BLOOD_THEME.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  roleText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: BLOOD_THEME.textSecondary,
    textTransform: "capitalize",
  },
  detailsBox: {
    width: "100%",
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: BLOOD_THEME.subtleBorder,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.white,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  detailTextWrapper: {
    flex: 1,
  },
  detailLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: BLOOD_THEME.mutedIcon,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  detailValue: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: BLOOD_THEME.neutralText,
    marginTop: 1,
  },
  detailValueMasked: {
    color: BLOOD_THEME.subtleText,
  },
  detailValueActive: {
    color: BLOOD_THEME.deepNavy,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  actionBtnIcon: {
    marginRight: 6,
  },
  callBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.emerald,
    height: 44,
    borderRadius: 12,
  },
  callBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  copyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.surfaceMuted,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  copyBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
});
