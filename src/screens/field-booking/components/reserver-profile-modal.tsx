import React, { memo, useEffect, useRef, useState } from "react";
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { isSafeFieldImageUrl } from "@/features/field-booking/field-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../constants";
import {
  formatFullHeaderDate,
  formatPurposeWithEmoji,
  formatTime,
  getBookingDateKey,
} from "../utils";

interface ReserverProfileModalProps {
  visible: boolean;
  booking: FieldBookingItem | null;
  onClose: () => void;
}

const formatSemester = (
  sem: number | string | null | undefined,
): string | null => {
  if (sem === null || sem === undefined || sem === "") return null;
  const num = typeof sem === "string" ? parseInt(sem, 10) : sem;
  if (!Number.isNaN(num) && num > 0) {
    const s = ["th", "st", "nd", "rd"];
    const v = num % 100;
    const suffix = s[(v - 20) % 10] || s[v] || s[0];
    return `${num}${suffix} Semester`;
  }
  return String(sem);
};

export const ReserverProfileModal = memo(function ReserverProfileModal({
  visible,
  booking,
  onClose,
}: ReserverProfileModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const isModalVisible = visible && Boolean(booking);
  useModalStatusBar(isModalVisible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(isModalVisible);

  useEffect(() => {
    if (!isModalVisible) {
      setFailedImageUrl(null);
    }
  }, [isModalVisible]);

  const lastBookingRef = useRef<FieldBookingItem | null>(null);
  if (booking) {
    lastBookingRef.current = booking;
  }
  const activeBooking = booking ?? lastBookingRef.current;

  if (!activeBooking) return null;

  const topPad = Math.max(insets.top + 14, 24);
  const bottomPad = Math.max(insets.bottom + 14, 24);
  const availableHeight = Math.max(240, windowHeight - topPad - bottomPad);
  const modalMaxHeight = Math.min(availableHeight, 620);

  const user = activeBooking.user;
  const userName = (user?.name || "University Member").trim() || "University Member";
  const userInitial = userName.charAt(0).toUpperCase() || "U";
  const trimmedImage = typeof user?.image === "string" ? user.image.trim() : "";
  const safeImageUrl =
    isSafeFieldImageUrl(trimmedImage) && failedImageUrl !== trimmedImage
      ? trimmedImage
      : null;

  const email = user?.email?.trim() || null;
  const phone = user?.phoneNumber?.trim() || null;

  const sp = user?.studentProfile;
  const tp = user?.teacherProfile;

  const isTeacher = Boolean(tp || user?.role === "TEACHER");
  const isAdmin = user?.role === "ADMIN";
  const isStudent = Boolean(sp || user?.role === "STUDENT");

  const roleLabel = isAdmin
    ? "Admin"
    : isTeacher
      ? "Faculty Member"
      : isStudent
        ? "Student"
        : "University Member";

  const department = sp?.department || tp?.department || tp?.faculty || null;
  const studentId = sp?.studentId || null;
  const teacherId = tp?.teacherId || null;
  const designation = tp?.designation || null;
  const batch = sp?.batch || null;
  const semesterStr = formatSemester(sp?.currentSemester);
  const section = sp?.section || null;
  const program = sp?.program || null;
  const officeRoom = tp?.officeRoom || null;
  const cohortText =
    [
      batch ? `Batch ${batch}` : null,
      semesterStr,
      section ? `Sec ${section}` : null,
    ]
      .filter(Boolean)
      .join(" • ") || null;

  const academicRows: Array<{
    key: string;
    icon: keyof typeof Feather.glyphMap;
    label: string;
    value: string;
  }> = [
    ...(department
      ? [
          {
            key: "department",
            icon: "layers" as const,
            label: "Department",
            value: department,
          },
        ]
      : []),
    ...(program
      ? [
          {
            key: "program",
            icon: "bookmark" as const,
            label: "Program",
            value: program,
          },
        ]
      : []),
    ...(studentId
      ? [
          {
            key: "studentId",
            icon: "hash" as const,
            label: "Student ID",
            value: studentId,
          },
        ]
      : []),
    ...(teacherId
      ? [
          {
            key: "teacherId",
            icon: "hash" as const,
            label: "Faculty ID",
            value: teacherId,
          },
        ]
      : []),
    ...(designation
      ? [
          {
            key: "designation",
            icon: "briefcase" as const,
            label: "Designation",
            value: designation,
          },
        ]
      : []),
    ...(officeRoom
      ? [
          {
            key: "officeRoom",
            icon: "map-pin" as const,
            label: "Office Room",
            value: officeRoom,
          },
        ]
      : []),
    ...(cohortText
      ? [
          {
            key: "cohort",
            icon: "users" as const,
            label: "Cohort",
            value: cohortText,
          },
        ]
      : []),
  ];

  const handleCall = () => {
    if (!phone) return;
    const cleanPhone = phone.replace(/\s+/g, "");
    if (!cleanPhone) return;
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Toast.show({
        type: "error",
        text1: "Unable to open phone dialer",
      });
    });
  };

  const handleEmail = () => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`).catch(() => {
      Toast.show({
        type: "error",
        text1: "Unable to open email client",
      });
    });
  };

  const purposeFormatted = formatPurposeWithEmoji(activeBooking.purpose);
  const timeFormatted = `${formatTime(activeBooking.startTime)} – ${formatTime(activeBooking.endTime)}`;
  const dateKey = getBookingDateKey(activeBooking);
  const rawDate =
    dateKey || activeBooking.bookingDate || activeBooking.startTime || "";
  const dateFormatted = formatFullHeaderDate(rawDate) || "Scheduled Date";

  return (
    <Modal
      visible={syncedVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      <View
        accessibilityViewIsModal={true}
        style={[
          styles.overlay,
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
          },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View style={[styles.modalCard, { maxHeight: modalMaxHeight }]}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close profile details"
          >
            <Feather name="x" size={17} color={FIELD_THEME.navy} />
          </TouchableOpacity>

          <View style={styles.fixedHeader}>
            {safeImageUrl ? (
              <Image
                source={{ uri: safeImageUrl }}
                style={styles.avatarImage}
                cachePolicy="memory-disk"
                contentFit="cover"
                transition={150}
                accessibilityLabel={`${userName} profile photo`}
                onError={() => setFailedImageUrl(safeImageUrl)}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>{userInitial}</Text>
              </View>
            )}

            <Text style={styles.userNameText} numberOfLines={1}>
              {userName}
            </Text>

            <View
              style={[
                styles.roleBadge,
                isAdmin
                  ? styles.roleBadgeAdmin
                  : isTeacher
                    ? styles.roleBadgeTeacher
                    : styles.roleBadgeStudent,
              ]}
            >
              <Feather
                name={isAdmin ? "shield" : isTeacher ? "award" : "book-open"}
                size={12}
                color={
                  isAdmin
                    ? FIELD_THEME.adminAccent
                    : isTeacher
                      ? FIELD_THEME.emerald
                      : FIELD_THEME.indigo
                }
                style={styles.roleIcon}
              />
              <Text
                style={[
                  styles.roleBadgeText,
                  isAdmin
                    ? styles.roleTextAdmin
                    : isTeacher
                      ? styles.roleTextTeacher
                      : styles.roleTextStudent,
                ]}
              >
                {roleLabel}
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={styles.scrollBody}
            nestedScrollEnabled={true}
            bounces={true}
          >
            {(academicRows.length > 0 || !isAdmin) && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Academic Details</Text>

                {academicRows.length > 0 ? (
                  academicRows.map((row, idx) => (
                    <View
                      key={row.key}
                      style={[
                        styles.infoRow,
                        idx === academicRows.length - 1 && styles.infoRowLast,
                      ]}
                    >
                      <View style={styles.iconBox}>
                        <Feather
                          name={row.icon}
                          size={14}
                          color={FIELD_THEME.navy}
                        />
                      </View>
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{row.label}</Text>
                        <Text style={styles.infoValue}>{row.value}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={[styles.infoRow, styles.infoRowLast]}>
                    <View style={styles.iconBox}>
                      <Feather
                        name="info"
                        size={14}
                        color={FIELD_THEME.slate}
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Profile Info</Text>
                      <Text style={[styles.infoValue, styles.infoValueMuted]}>
                        Academic details not yet registered
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}

            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Reservation Details</Text>

              <View style={styles.infoRow}>
                <View style={[styles.iconBox, styles.iconBoxEmerald]}>
                  <Feather
                    name="calendar"
                    size={14}
                    color={FIELD_THEME.emerald}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Date</Text>
                  <Text style={styles.infoValue}>{dateFormatted}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={[styles.iconBox, styles.iconBoxIndigo]}>
                  <Feather
                    name="clock"
                    size={14}
                    color={FIELD_THEME.indigo}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Time Slot</Text>
                  <Text style={styles.infoValue}>{timeFormatted}</Text>
                </View>
              </View>

              <View style={[styles.infoRow, styles.infoRowLast]}>
                <View style={styles.iconBox}>
                  <Feather
                    name="activity"
                    size={14}
                    color={FIELD_THEME.navy}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Purpose</Text>
                  <Text style={[styles.infoValue, styles.purposeValue]}>
                    {purposeFormatted}
                  </Text>
                </View>
              </View>
            </View>

            {email || phone ? (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Contact Information</Text>

                {email && (
                  <View style={[styles.infoRow, !phone && styles.infoRowLast]}>
                    <View style={styles.iconBox}>
                      <Feather
                        name="mail"
                        size={14}
                        color={FIELD_THEME.navy}
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Email Address</Text>
                      <Text
                        style={[styles.infoValue, styles.emailValue]}
                        numberOfLines={2}
                      >
                        {email}
                      </Text>
                    </View>
                  </View>
                )}

                {phone && (
                  <View style={[styles.infoRow, styles.infoRowLast]}>
                    <View style={styles.iconBox}>
                      <Feather
                        name="phone"
                        size={14}
                        color={FIELD_THEME.navy}
                      />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>Phone Number</Text>
                      <Text style={styles.infoValue}>{phone}</Text>
                    </View>
                  </View>
                )}
              </View>
            ) : null}
          </ScrollView>

          {email || phone ? (
            <View style={styles.fixedFooter}>
              <View style={styles.actionRow}>
                {email ? (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionBtnOutline]}
                    onPress={handleEmail}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Send email to reserver"
                  >
                    <Feather name="mail" size={15} color={FIELD_THEME.navy} />
                    <Text style={styles.actionBtnOutlineText}>
                      Send Email
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {phone ? (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionBtnPrimary]}
                    onPress={handleCall}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Call reserver"
                  >
                    <Feather
                      name="phone-call"
                      size={15}
                      color={FIELD_THEME.white}
                    />
                    <Text style={styles.actionBtnPrimaryText}>
                      Call Reserver
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </View>
      {isModalVisible ? (
        <Toast
          config={toastConfig}
          topOffset={Math.max(insets.top + 8, 44)}
        />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: FIELD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 390,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    overflow: "hidden",
    position: "relative",
    flexDirection: "column",
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  fixedHeader: {
    alignItems: "center",
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.borderSubtle,
    backgroundColor: FIELD_THEME.card,
  },
  avatarImage: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginBottom: 7,
    borderWidth: 2.5,
    borderColor: FIELD_THEME.emerald,
  },
  avatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: FIELD_THEME.navy,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
    borderWidth: 2.5,
    borderColor: FIELD_THEME.border,
  },
  avatarFallbackText: {
    fontSize: 24,
    fontWeight: "800",
    color: FIELD_THEME.white,
  },
  userNameText: {
    fontSize: 16.5,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 5,
    paddingHorizontal: 28,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  roleIcon: {
    marginRight: 5,
  },
  roleBadgeStudent: {
    backgroundColor: FIELD_THEME.indigoBg,
    borderColor: FIELD_THEME.indigoBorder,
  },
  roleBadgeTeacher: {
    backgroundColor: FIELD_THEME.emeraldBg,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  roleBadgeAdmin: {
    backgroundColor: FIELD_THEME.adminBadgeBg,
    borderColor: FIELD_THEME.adminBadgeBorder,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  roleTextStudent: {
    color: FIELD_THEME.indigo,
  },
  roleTextTeacher: {
    color: FIELD_THEME.emerald,
  },
  roleTextAdmin: {
    color: FIELD_THEME.adminAccent,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollBody: {
    flexGrow: 0,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  sectionCard: {
    backgroundColor: FIELD_THEME.canvas,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.borderSubtle,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: FIELD_THEME.card,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  iconBoxEmerald: {
    backgroundColor: FIELD_THEME.emeraldBg,
  },
  iconBoxIndigo: {
    backgroundColor: FIELD_THEME.indigoBg,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10.5,
    color: FIELD_THEME.slate,
    fontWeight: "600",
    marginBottom: 1,
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FIELD_THEME.navy,
  },
  infoValueMuted: {
    color: FIELD_THEME.slate,
  },
  purposeValue: {
    fontWeight: "700",
  },
  emailValue: {
    fontSize: 12.5,
  },
  fixedFooter: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.borderSubtle,
    backgroundColor: FIELD_THEME.card,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    gap: 7,
  },
  actionBtnOutline: {
    backgroundColor: FIELD_THEME.canvas,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  actionBtnOutlineText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  actionBtnPrimary: {
    backgroundColor: FIELD_THEME.emerald,
  },
  actionBtnPrimaryText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
