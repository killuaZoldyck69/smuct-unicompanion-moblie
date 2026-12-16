import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Linking,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { CourseHubMember } from "@/types/member.types";
import { GoogleDriveAccountBanner } from "@/components/google-drive/GoogleDriveAccountBanner";
import { colors } from "@/theme/colors";
import { parseOrdinalParts } from "@/utils/academic-ordinal";
import { BENTO, fontFamily } from "../constants";
import { InfoRow, ProfileSection } from "./ProfileInfoList";
import {
  isDialableEmail,
  sanitizePhoneForDial,
  toConsultationRows,
} from "./profile-modal-logic";

interface AcademicStatTileProps {
  label: string;
  value: string;
  suffix?: string;
  accessibilityLabel: string;
  tileStyle: StyleProp<ViewStyle>;
  labelStyle: StyleProp<TextStyle>;
  valueStyle: StyleProp<TextStyle>;
}

function AcademicStatTile({
  label,
  value,
  suffix,
  accessibilityLabel,
  tileStyle,
  labelStyle,
  valueStyle,
}: AcademicStatTileProps) {
  return (
    <View
      style={[styles.statTile, tileStyle]}
      accessible
      accessibilityLabel={accessibilityLabel}
    >
      <Text
        style={[styles.statTileLabel, labelStyle]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
      <View style={styles.ordinalRow}>
        <Text
          style={[styles.statNumber, valueStyle]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {value}
        </Text>
        {suffix ? (
          <Text
            style={[styles.statSuffix, valueStyle]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
          >
            {suffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export interface SelfMemberDriveState {
  isConnected: boolean;
  isLoading: boolean;
  email?: string | null;
  isConnecting: boolean;
  isDisconnecting: boolean;
  connect: () => void;
  switchAccount: () => void;
  disconnect: () => void;
}

const noopDriveAction = () => {};

interface ProfileDetailsGridProps {
  member: CourseHubMember;
  canViewPhone?: boolean;
  isSelf?: boolean;
  selfDrive?: SelfMemberDriveState;
}

const ACCENT = {
  id: { color: BENTO.blueText, bg: BENTO.blueSoft },
  academic: { color: colors.semantic.indigo.deep, bg: colors.semantic.indigo.tint },
  office: { color: BENTO.amberText, bg: BENTO.amberSoft },
  contact: { color: BENTO.mintText, bg: BENTO.mintSoft },
  driveConnected: {
    color: colors.semantic.emerald.darker,
    bg: colors.semantic.emerald.softTint,
  },
  driveMuted: { color: BENTO.slate, bg: colors.slate100 },
};

export const ProfileDetailsGrid = React.memo(function ProfileDetailsGrid({
  member,
  canViewPhone = true,
  isSelf = false,
  selfDrive,
}: ProfileDetailsGridProps) {
  const isTeacher = member.role === "TEACHER";
  const teacherProfile = member.user?.teacherProfile;
  const studentProfile = member.user?.studentProfile;
  const email = member.user?.email?.trim() || "";
  const phone = member.user?.phoneNumber?.trim() || "";
  const isDriveConnected =
    isSelf && selfDrive
      ? selfDrive.isConnected
      : Boolean(member.user?.googleDriveConnected);
  const driveEmail =
    isSelf && selfDrive
      ? selfDrive.email?.trim() || member.user?.googleDriveEmail?.trim() || ""
      : member.user?.googleDriveEmail?.trim() || "";
  const dialablePhone = sanitizePhoneForDial(phone);
  const showPhone = isTeacher || canViewPhone || Boolean(phone);

  const copyValue = useCallback(async (label: string, value: string) => {
    try {
      await Clipboard.setStringAsync(value);
      Toast.show({ type: "success", text1: `${label} copied`, text2: value });
    } catch {
      Toast.show({ type: "error", text1: "Could not copy", text2: label });
    }
  }, []);

  const openUrl = useCallback((url: string, failTitle: string) => {
    Linking.openURL(url).catch(() => {
      Toast.show({
        type: "error",
        text1: failTitle,
        text2: "No app on this device can handle this action.",
      });
    });
  }, []);

  const emailAction = isDialableEmail(email)
    ? {
        icon: "mail" as const,
        accessibilityLabel: `Send email to ${email}`,
        onPress: () =>
          openUrl(`mailto:${encodeURIComponent(email)}`, "Cannot open email"),
      }
    : undefined;

  const phoneAction = dialablePhone
    ? {
        icon: "phone-call" as const,
        accessibilityLabel: `Call ${phone}`,
        onPress: () => openUrl(`tel:${dialablePhone}`, "Cannot place call"),
      }
    : undefined;

  const contactSection = (
    <ProfileSection title="Contact">
      <InfoRow
        icon="mail"
        iconColor={ACCENT.contact.color}
        iconBg={ACCENT.contact.bg}
        label="Email"
        value={email || "Not provided"}
        isPlaceholder={!email}
        isLast={!showPhone}
        action={emailAction}
      />
      {showPhone ? (
        <InfoRow
          icon="phone"
          iconColor={ACCENT.contact.color}
          iconBg={ACCENT.contact.bg}
          label="Phone number"
          value={phone || "Not provided"}
          isPlaceholder={!phone}
          isLast
          action={phoneAction}
        />
      ) : null}
    </ProfileSection>
  );

  const googleDriveSection = (
    <ProfileSection title="Google Drive">
      {isSelf ? (
        <View style={styles.selfDriveBannerWrap}>
          <GoogleDriveAccountBanner
            isConnected={isDriveConnected}
            isLoading={Boolean(selfDrive?.isLoading)}
            userEmail={driveEmail || undefined}
            isConnecting={Boolean(selfDrive?.isConnecting)}
            isDisconnecting={Boolean(selfDrive?.isDisconnecting)}
            variant="card"
            onConnect={selfDrive?.connect ?? noopDriveAction}
            onSwitch={selfDrive?.switchAccount ?? noopDriveAction}
            onDisconnect={selfDrive?.disconnect ?? noopDriveAction}
          />
        </View>
      ) : (
        <>
          <InfoRow
            icon="hard-drive"
            iconColor={
              isDriveConnected
                ? ACCENT.driveConnected.color
                : ACCENT.driveMuted.color
            }
            iconBg={
              isDriveConnected
                ? ACCENT.driveConnected.bg
                : ACCENT.driveMuted.bg
            }
            label="Connection status"
            value={isDriveConnected ? "Connected" : "Not connected"}
            isPlaceholder={!isDriveConnected}
            isLast={!isDriveConnected}
          />
          {isDriveConnected ? (
            <InfoRow
              icon="mail"
              iconColor={ACCENT.driveConnected.color}
              iconBg={ACCENT.driveConnected.bg}
              label="Connected account"
              value={driveEmail || "Connected (Hidden for privacy)"}
              isPlaceholder={!driveEmail}
              isLast
              action={
                driveEmail
                  ? {
                      icon: "copy",
                      accessibilityLabel: "Copy Google Drive email",
                      onPress: () => copyValue("Google Drive Email", driveEmail),
                    }
                  : undefined
              }
            />
          ) : null}
        </>
      )}
    </ProfileSection>
  );

  if (isTeacher) {
    const teacherId = teacherProfile?.teacherId?.trim() || "";
    const department =
      teacherProfile?.department?.trim() || teacherProfile?.faculty?.trim() || "";
    const officeRoom = teacherProfile?.officeRoom?.trim() || "";
    const consultationRows = toConsultationRows(teacherProfile?.consultationSlots);

    return (
      <View>
        <ProfileSection title="Faculty info">
          <InfoRow
            icon="hash"
            iconColor={ACCENT.id.color}
            iconBg={ACCENT.id.bg}
            label="Teacher ID"
            value={teacherId || "Not provided"}
            isPlaceholder={!teacherId}
            action={
              teacherId
                ? {
                    icon: "copy",
                    accessibilityLabel: "Copy teacher ID",
                    onPress: () => copyValue("Teacher ID", teacherId),
                  }
                : undefined
            }
          />
          <InfoRow
            icon="award"
            iconColor={ACCENT.academic.color}
            iconBg={ACCENT.academic.bg}
            label="Designation"
            value={teacherProfile?.designation?.trim() || "Faculty Member"}
          />
          <InfoRow
            icon="book-open"
            iconColor={ACCENT.academic.color}
            iconBg={ACCENT.academic.bg}
            label="Department"
            value={department || "Not provided"}
            isPlaceholder={!department}
            multiline
            isLast={!officeRoom}
          />
          {officeRoom ? (
            <InfoRow
              icon="map-pin"
              iconColor={ACCENT.office.color}
              iconBg={ACCENT.office.bg}
              label="Office room"
              value={officeRoom}
              isLast
            />
          ) : null}
        </ProfileSection>

        {contactSection}

        {googleDriveSection}

        <ProfileSection title="Consultation hours">
          {consultationRows.length > 0 ? (
            consultationRows.map((slot, index) => (
              <View
                key={`${slot.day}-${index}`}
                style={[
                  styles.slotRow,
                  index < consultationRows.length - 1 && styles.slotDivider,
                ]}
                accessible
                accessibilityLabel={`${slot.day}, ${slot.time}`}
              >
                <View style={styles.dayPill}>
                  <Text style={styles.dayPillText} numberOfLines={1}>
                    {slot.day.slice(0, 3)}
                  </Text>
                </View>
                <View style={styles.slotTextCol}>
                  <Text style={styles.slotDay} numberOfLines={1}>
                    {slot.day}
                  </Text>
                  <View style={styles.slotTimeRow}>
                    <Feather
                      name="clock"
                      size={11}
                      color={BENTO.slate}
                      importantForAccessibility="no"
                    />
                    <Text style={styles.slotTime} numberOfLines={1}>
                      {slot.time}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptySlots}>
              <Feather
                name="clock"
                size={15}
                color={BENTO.slate}
                importantForAccessibility="no"
              />
              <Text style={styles.emptySlotsText}>
                No consultation hours shared yet.
              </Text>
            </View>
          )}
        </ProfileSection>
      </View>
    );
  }

  const studentId = studentProfile?.studentId?.trim() || "";
  const semesterOrdinal = parseOrdinalParts(studentProfile?.currentSemester);
  const batchOrdinal = parseOrdinalParts(studentProfile?.batch);
  const sectionValue = studentProfile?.section?.trim() || "—";

  const academicTiles: AcademicStatTileProps[] = [
    {
      label: "SEMESTER",
      value: semesterOrdinal.numberPart,
      suffix: semesterOrdinal.suffix,
      accessibilityLabel:
        semesterOrdinal.numberPart === "—"
          ? "Semester: Not provided"
          : `Semester: ${semesterOrdinal.numberPart}${semesterOrdinal.suffix}`,
      tileStyle: styles.semesterTile,
      labelStyle: styles.semesterLabel,
      valueStyle: styles.semesterValue,
    },
    {
      label: "BATCH",
      value: batchOrdinal.numberPart,
      suffix: batchOrdinal.suffix,
      accessibilityLabel:
        batchOrdinal.numberPart === "—"
          ? "Batch: Not provided"
          : `Batch: ${batchOrdinal.numberPart}${batchOrdinal.suffix}`,
      tileStyle: styles.batchTile,
      labelStyle: styles.batchLabel,
      valueStyle: styles.batchValue,
    },
    {
      label: "SECTION",
      value: sectionValue,
      accessibilityLabel:
        sectionValue === "—"
          ? "Section: Not provided"
          : `Section: ${sectionValue}`,
      tileStyle: styles.sectionTile,
      labelStyle: styles.sectionLabel,
      valueStyle: styles.sectionValue,
    },
  ];

  return (
    <View>
      <ProfileSection title="Academic info">
        <InfoRow
          icon="hash"
          iconColor={ACCENT.id.color}
          iconBg={ACCENT.id.bg}
          label="Student ID"
          value={studentId || "Not provided"}
          isPlaceholder={!studentId}
          isLast={false}
          action={
            studentId
              ? {
                  icon: "copy",
                  accessibilityLabel: "Copy student ID",
                  onPress: () => copyValue("Student ID", studentId),
                }
              : undefined
          }
        />
        <View style={styles.statTilesRow}>
          {academicTiles.map((tile) => (
            <AcademicStatTile key={tile.label} {...tile} />
          ))}
        </View>
      </ProfileSection>

      {contactSection}

      {googleDriveSection}
    </View>
  );
});

const styles = StyleSheet.create({
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: 10,
  },
  slotDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.navyAlpha06,
  },
  dayPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: BENTO.amberSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  dayPillText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BENTO.amberText,
    textTransform: "uppercase",
  },
  slotTextCol: {
    flex: 1,
    minWidth: 0,
  },
  slotDay: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO.navy,
  },
  slotTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  slotTime: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO.slate,
    fontVariant: ["tabular-nums"],
  },
  emptySlots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
  },
  emptySlotsText: {
    fontFamily,
    fontSize: 13,
    fontStyle: "italic",
    color: BENTO.slate,
  },
  statTilesRow: {
    flexDirection: "row",
    gap: 10,
    paddingVertical: 12,
  },
  statTile: {
    flex: 1,
    minWidth: 0,
    flexDirection: "column",
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  semesterTile: {
    backgroundColor: colors.semantic.indigo.tint,
    borderColor: colors.semantic.blue.softAlt,
  },
  batchTile: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.mintBorderSoft,
  },
  sectionTile: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.softBorder,
  },
  statTileLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  semesterLabel: {
    color: colors.semantic.indigo.deep,
  },
  batchLabel: {
    color: colors.semantic.emerald.darker,
  },
  sectionLabel: {
    color: colors.semantic.amber.darkText,
  },
  ordinalRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
  },
  statNumber: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  semesterValue: {
    color: colors.semantic.indigo.darker,
  },
  batchValue: {
    color: colors.semantic.emerald.darker,
  },
  sectionValue: {
    color: colors.semantic.amber.darkText,
  },
  statSuffix: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 1,
    marginLeft: 1,
    includeFontPadding: false,
  },
  selfDriveBannerWrap: {
    paddingTop: 12,
  },
});
