import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Share,
  Linking,
} from "react-native";
import { Image } from "expo-image";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HubCardTheme } from "@/features/hubs/hub-themes";
import { normalizeSafeMeetUrl } from "@/screens/schedule/schedule-logic";
import { resolveCourseTheme } from "@/screens/hubs/theme/course-theme-resolver";
import { getDepartmentShortName } from "@/data/programs";
import { parseOrdinalParts } from "@/utils/academic-ordinal";
import { colors } from "@/theme/colors";
import { HubHeaderBackdrop } from "./hub-header-backdrop";
import { fontFamily, titleFontFamily } from "@/theme/typography";

interface HubHeaderProps {
  hubDetails: any;
  canManage?: boolean;
  canEditClassLink?: boolean;
  isAdmin?: boolean;
  onOptionsPress: () => void;
  onLiveClassPress?: () => void;
  onEditClassLink?: () => void;
  onBack?: () => void;
  theme?: HubCardTheme;
}

export default function HubHeader({
  hubDetails,
  canManage,
  canEditClassLink,
  onOptionsPress,
  onLiveClassPress,
  onEditClassLink,
  onBack,
  theme,
}: HubHeaderProps) {
  const router = useRouter();
  const [teacherImageError, setTeacherImageError] = useState(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.replace("/(tabs)/hubs");
    }
  };

  const handleCopyCode = async () => {
    if (hubDetails?.joinCode) {
      await Clipboard.setStringAsync(hubDetails.joinCode);
      Toast.show({ type: "success", text1: "Invite Code Copied!" });
    }
  };

  const handleShareCode = async () => {
    if (hubDetails?.joinCode) {
      try {
        await Share.share({
          message: `Join our class "${hubDetails.courseName}" on UniCompanion using the invite code: ${hubDetails.joinCode}`,
        });
      } catch {
        Toast.show({ type: "error", text1: "Error sharing invite code" });
      }
    }
  };

  const handleShareMeet = async () => {
    if (hubDetails?.meetUrl) {
      try {
        await Share.share({
          message: `Join the online class for "${hubDetails.courseName}": ${hubDetails.meetUrl}`,
        });
      } catch {
        Toast.show({ type: "error", text1: "Error sharing class link" });
      }
    } else if (canManage && onLiveClassPress) {
      onLiveClassPress();
    }
  };

  const teacherMember = hubDetails?.members?.find(
    (m: any) => m.role === "TEACHER",
  );
  const crMember = hubDetails?.members?.find((m: any) => m.role === "CR");
  const teacherName =
    teacherMember?.user?.name || hubDetails?.teacher?.name || "Instructor";
  const teacherImage = teacherMember?.user?.image;

  useEffect(() => {
    setTeacherImageError(false);
  }, [teacherImage]);

  const rawSection =
    hubDetails?.section ||
    crMember?.user?.studentProfile?.section ||
    hubDetails?.members?.find((m: any) => m.user?.studentProfile?.section)?.user
      ?.studentProfile?.section ||
    "";
  const cleanSection = rawSection
    ? String(rawSection)
        .replace(/^sec(tion)?\s*/i, "")
        .trim()
    : "";

  const semesterOrdinal = parseOrdinalParts(
    hubDetails?.semesterNumber || hubDetails?.termOffer || "1st Semester",
  );

  const departmentShortName = hubDetails?.department
    ? getDepartmentShortName(hubDetails.department)
    : "";
  const batchOrdinal = parseOrdinalParts(hubDetails?.batch);

  const handleJoinMeet = () => {
    if (hubDetails?.meetUrl) {
      const safeUrl = normalizeSafeMeetUrl(hubDetails.meetUrl);
      if (!safeUrl) {
        Toast.show({
          type: "error",
          text1: "Invalid Class Link",
          text2: "The saved classroom link is not a valid http:// or https:// URL.",
        });
        return;
      }
      Linking.openURL(safeUrl).catch(() => {
        Toast.show({
          type: "error",
          text1: "Unable to Open Link",
          text2: "Could not open the online classroom link on this device.",
        });
      });
    } else if (onLiveClassPress) {
      onLiveClassPress();
    } else {
      Toast.show({
        type: "info",
        text1: "No Class Link",
        text2: "Your instructor has not configured an online class link yet.",
      });
    }
  };

  const insets = useSafeAreaInsets();
  const resolvedVisualTheme = resolveCourseTheme(hubDetails);
  const accentColor =
    resolvedVisualTheme.accent || colors.semantic.emerald.accent;
  const headerBg =
    theme?.bg || resolvedVisualTheme.bg || colors.semantic.emerald.border;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: headerBg,
          paddingTop: Math.max(insets.top, 0) + 8,
        },
      ]}
    >
      {/* 0. Background Architecture & Academic Doodles Watermark */}
      <HubHeaderBackdrop
        accentColor={accentColor}
        topOffset={insets.top}
        theme={resolvedVisualTheme}
      />

      {/* 1. Top Navigation Row: Back, Centered Course Title, Settings Button */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.iconCircleBtn}
          onPress={handleBack}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={18} color={colors.navyInk} />
        </TouchableOpacity>

        <Text style={styles.courseTitle}>
          {hubDetails?.courseName || "Course Name"}
        </Text>

        <TouchableOpacity
          style={styles.iconCircleBtn}
          onPress={onOptionsPress}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Course options and settings"
        >
          <Feather name="settings" size={18} color={colors.navyInk} />
        </TouchableOpacity>
      </View>

      {/* 2. Tag Row 1: [Course Code] [Semester] [Section] */}
      <View style={styles.pillsRow}>
        {hubDetails?.courseCode ? (
          <View style={styles.pill}>
            <Feather
              name="book-open"
              size={11}
              color={colors.navyInk}
              style={styles.pillIcon}
            />
            <Text style={styles.pillText}>{hubDetails.courseCode}</Text>
          </View>
        ) : null}

        <View style={styles.pill}>
          <Feather
            name="calendar"
            size={11}
            color={colors.navyInk}
            style={styles.pillIcon}
          />
          <View style={styles.pillInlineWrapper}>
            <Text style={styles.pillText}>{semesterOrdinal.numberPart}</Text>
            {semesterOrdinal.suffix ? (
              <Text style={styles.pillSuperscript}>
                {semesterOrdinal.suffix}
              </Text>
            ) : null}
            <Text style={styles.pillText}> Semester</Text>
          </View>
        </View>

        {cleanSection ? (
          <View style={styles.pill}>
            <Feather
              name="users"
              size={11}
              color="#0f172a"
              style={styles.pillIcon}
            />
            <Text style={styles.pillText}>Sec {cleanSection}</Text>
          </View>
        ) : null}
      </View>

      {/* 3. Inline Metadata Row: [Department] • [Batch] • [Course Credit] */}
      <View style={styles.inlineMetaRow}>
        {departmentShortName ? (
          <View style={styles.inlineMetaItem}>
            <Ionicons
              name="business-outline"
              size={12}
              color="#334155"
              style={styles.inlineMetaIcon}
            />
            <Text
              style={styles.inlineMetaText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {departmentShortName}
            </Text>
          </View>
        ) : null}

        {departmentShortName && hubDetails?.batch ? (
          <Text style={styles.inlineMetaDot}>•</Text>
        ) : null}

        {hubDetails?.batch ? (
          <View style={[styles.inlineMetaItem, styles.inlineMetaItemFixed]}>
            <Feather
              name="users"
              size={11.5}
              color="#334155"
              style={styles.inlineMetaIcon}
            />
            <View style={styles.batchInlineWrapper}>
              <Text style={styles.inlineMetaText}>
                Batch {batchOrdinal.numberPart}
              </Text>
              {batchOrdinal.suffix ? (
                <Text style={styles.batchSuperscript}>
                  {batchOrdinal.suffix}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {(hubDetails?.department || hubDetails?.batch) &&
        hubDetails?.credit !== undefined &&
        hubDetails?.credit !== null ? (
          <Text style={styles.inlineMetaDot}>•</Text>
        ) : null}

        {hubDetails?.credit !== undefined && hubDetails?.credit !== null ? (
          <View style={[styles.inlineMetaItem, styles.inlineMetaItemFixed]}>
            <Ionicons
              name="school-outline"
              size={12.5}
              color={colors.slate700}
              style={styles.inlineMetaIcon}
            />
            <Text style={styles.inlineMetaText}>
              {hubDetails.credit}{" "}
              {Number(hubDetails.credit) === 1 ? "Credit" : "Credits"}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 4. Instructor Information */}
      <View style={styles.instructorsRow}>
        <View style={styles.instructorCol}>
          {teacherImage && !teacherImageError ? (
            <Image
              source={{ uri: teacherImage }}
              style={styles.avatarImg}
              contentFit="cover"
              cachePolicy="memory-disk"
              onError={() => setTeacherImageError(true)}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>
                {teacherName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.instructorTextWrapper}>
            <Text style={styles.instructorRole}>INSTRUCTOR</Text>
            <Text style={styles.instructorName} numberOfLines={1}>
              {teacherName}
            </Text>
          </View>
        </View>
      </View>

      {/* 5. Bento Bottom Row: Spacious Invite Code Card + Online Class Card */}
      <View style={styles.bentoRow}>
        {/* Left Bento Card: Invite Code + Copy + Share */}
        <View style={styles.bentoCard}>
          <Text style={styles.codeLabel}>INVITE CODE</Text>
          <View style={styles.cardBodyRow}>
            <Text style={styles.codeValue} numberOfLines={1}>
              {hubDetails?.joinCode || "------"}
            </Text>

            <View style={styles.actionBtnGroup}>
              <TouchableOpacity
                style={styles.actionCircleBtn}
                onPress={handleCopyCode}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Copy invite code"
              >
                <Feather name="copy" size={13} color="#0f172a" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCircleBtn}
                onPress={handleShareCode}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Share invite code"
              >
                <Feather name="share-2" size={13} color="#0f172a" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Right Bento Card: Online Class + Edit + Share + Action Button */}
        <View style={styles.bentoCard}>
          <View style={styles.meetHeaderRow}>
            <View style={styles.meetTitleGroup}>
              <Feather
                name="video"
                size={13}
                color={hubDetails?.isClassLive ? "#16a34a" : "#0f172a"}
              />
              <Text style={styles.meetTitle} numberOfLines={1}>
                {hubDetails?.isClassLive ? "Class is Live" : "Online Class"}
              </Text>
            </View>

            <View style={styles.actionBtnGroup}>
              {canEditClassLink && (
                <TouchableOpacity
                  style={styles.meetShareBtn}
                  onPress={onEditClassLink || onLiveClassPress}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Edit class link"
                >
                  <Feather name="edit-2" size={11} color="#0f172a" />
                </TouchableOpacity>
              )}

              {hubDetails?.meetUrl ? (
                <TouchableOpacity
                  style={styles.meetShareBtn}
                  onPress={handleShareMeet}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Share online class link"
                >
                  <Feather name="share-2" size={11} color="#0f172a" />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.joinMeetingBtn,
              hubDetails?.isClassLive && { backgroundColor: "#16a34a" },
              !hubDetails?.meetUrl &&
                !canEditClassLink && { backgroundColor: "#94a3b8" },
            ]}
            onPress={
              hubDetails?.meetUrl
                ? handleJoinMeet
                : onEditClassLink || onLiveClassPress
            }
            activeOpacity={0.85}
            disabled={!hubDetails?.meetUrl && !canEditClassLink}
          >
            <Text style={styles.joinMeetingBtnText}>
              {hubDetails?.isClassLive
                ? "Join Live"
                : hubDetails?.meetUrl
                  ? "Join Class"
                  : canEditClassLink
                    ? "Set Link"
                    : "No Link"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#d1fae5", // Soft pastel mint fallback
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    zIndex: 20,
    elevation: 6,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    position: "relative",
    overflow: "hidden",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  iconCircleBtn: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  courseTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: titleFontFamily,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: "#0f172a",
    marginHorizontal: 8,
    letterSpacing: -0.3,
  },
  pillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  pillIcon: {
    marginRight: 3.5,
  },
  pillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: "#0f172a",
  },
  pillInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  pillSuperscript: {
    fontFamily,
    fontSize: 8,
    fontWeight: "700",
    color: "#0f172a",
    lineHeight: 10,
    marginTop: -2,
    marginLeft: 0.5,
    marginRight: 1,
  },
  inlineMetaRow: {
    flexDirection: "row",
    flexWrap: "nowrap",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingHorizontal: 8,
    marginTop: 2,
    marginBottom: 13,
    gap: 6,
  },
  inlineMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  inlineMetaItemFixed: {
    flexShrink: 0,
  },
  inlineMetaIcon: {
    marginRight: 4,
    opacity: 0.85,
  },
  inlineMetaText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: "#334155",
    letterSpacing: -0.1,
  },
  batchInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  batchSuperscript: {
    fontFamily,
    fontSize: 8.5,
    fontWeight: "700",
    color: "#334155",
    lineHeight: 11,
    marginTop: -1,
    marginLeft: 0.5,
  },
  inlineMetaDot: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "400",
    opacity: 0.65,
    marginHorizontal: 1,
  },
  instructorsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  instructorCol: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#ffffff",
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarLetter: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
  },
  instructorTextWrapper: {
    justifyContent: "center",
  },
  instructorRole: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "700",
    color: "#64748b",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  instructorName: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0f172a",
  },
  bentoRow: {
    flexDirection: "row",
    gap: 12,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 68,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  codeLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: "#64748b",
    letterSpacing: 0.5,
  },
  cardBodyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  codeValue: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: 0.6,
  },
  actionBtnGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  meetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  meetTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  meetTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: "#0f172a",
  },
  meetShareBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  joinMeetingBtn: {
    backgroundColor: "#131b2e",
    borderRadius: 9999,
    height: 28,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  joinMeetingBtnText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },
});
