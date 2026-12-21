import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Share,
  Linking,
  useWindowDimensions,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HubCardTheme } from "@/features/hubs/hub-themes";
import type { CourseHubDetails } from "@/features/hubs/types";
import { normalizeSafeMeetUrl } from "@/screens/schedule/schedule-logic";
import { resolveCourseTheme } from "@/screens/hubs/theme/course-theme-resolver";
import { getDepartmentShortName } from "@/data/programs";
import { parseOrdinalParts } from "@/utils/academic-ordinal";
import { colors } from "@/theme/colors";
import { HubHeaderBackdrop } from "./hub-header-backdrop";
import { fontFamily, titleFontFamily } from "@/theme/typography";

interface HubHeaderProps {
  hubDetails?: CourseHubDetails | null;
  canManage?: boolean;
  canEditClassLink?: boolean;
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
  const insets = useSafeAreaInsets();
  const [teacherImageError, setTeacherImageError] = useState(false);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.replace("/(tabs)/hubs");
    }
  };

  const handleCopyCode = async () => {
    const code = hubDetails?.joinCode?.trim();
    if (!code) return;
    const topOffset = Math.max(insets.top + 8, 44);
    try {
      await Clipboard.setStringAsync(code);
      Toast.show({
        type: "success",
        text1: "Invite Code Copied!",
        text2: `${code} copied to clipboard.`,
        topOffset,
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Could not copy invite code",
        topOffset,
      });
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

  const teacherMember = hubDetails?.members?.find((m) => m.role === "TEACHER");
  const crMember = hubDetails?.members?.find((m) => m.role === "CR");
  const teacherName =
    teacherMember?.user?.name || hubDetails?.teacher?.name || "Instructor";
  const teacherImage = teacherMember?.user?.image;

  useEffect(() => {
    setTeacherImageError(false);
  }, [teacherImage]);

  const rawSection =
    hubDetails?.section ||
    crMember?.user?.studentProfile?.section ||
    hubDetails?.members?.find((m) => m.user?.studentProfile?.section)?.user
      ?.studentProfile?.section ||
    "";
  const cleanSection = rawSection
    ? String(rawSection)
        .replace(/^sec(tion)?\s*/i, "")
        .trim()
    : "";

  const semesterOrdinal = hubDetails?.semesterNumber
    ? parseOrdinalParts(hubDetails.semesterNumber)
    : null;
  const fallbackTermOffer = hubDetails?.termOffer?.trim() || "1st Semester";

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
    } else if (canEditClassLink && (onEditClassLink || onLiveClassPress)) {
      (onEditClassLink || onLiveClassPress)?.();
    } else {
      Toast.show({
        type: "info",
        text1: "No Class Link",
        text2: "Your instructor has not configured an online class link yet.",
      });
    }
  };

  const { width } = useWindowDimensions();
  const isCompactPhone = width < 380;
  const isJoinDisabled = !hubDetails?.meetUrl && !canEditClassLink;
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
        <Pressable
          style={({ pressed }) => [
            styles.iconCircleBtn,
            pressed && Platform.OS === "ios" && { opacity: 0.75 },
          ]}
          hitSlop={6}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          onPress={handleBack}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={18} color={colors.navyInk} />
        </Pressable>

        <Text
          style={styles.courseTitle}
          numberOfLines={2}
          ellipsizeMode="tail"
          accessibilityRole="header"
        >
          {hubDetails?.courseName || "Course Name"}
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.iconCircleBtn,
            pressed && Platform.OS === "ios" && { opacity: 0.75 },
          ]}
          hitSlop={6}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          onPress={onOptionsPress}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Course options and settings"
        >
          <Feather name="settings" size={18} color={colors.navyInk} />
        </Pressable>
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
            <Text style={styles.pillText} maxFontSizeMultiplier={1.2}>
              {hubDetails.courseCode}
            </Text>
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
            {semesterOrdinal ? (
              <>
                <Text style={styles.pillText} maxFontSizeMultiplier={1.2}>
                  {semesterOrdinal.numberPart}
                </Text>
                {semesterOrdinal.suffix ? (
                  <Text style={styles.pillSuperscript} maxFontSizeMultiplier={1.15}>
                    {semesterOrdinal.suffix}
                  </Text>
                ) : null}
                <Text style={styles.pillText} maxFontSizeMultiplier={1.2}>
                  {" Semester"}
                </Text>
              </>
            ) : (
              <Text style={styles.pillText} maxFontSizeMultiplier={1.2}>
                {fallbackTermOffer}
              </Text>
            )}
          </View>
        </View>

        {cleanSection ? (
          <View style={styles.pill}>
            <Feather
              name="users"
              size={11}
              color={colors.navyInk}
              style={styles.pillIcon}
            />
            <Text style={styles.pillText} maxFontSizeMultiplier={1.2}>
              Sec {cleanSection}
            </Text>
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
              color={colors.slate700}
              style={styles.inlineMetaIcon}
            />
            <Text
              style={styles.inlineMetaText}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.2}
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
              color={colors.slate700}
              style={styles.inlineMetaIcon}
            />
            <View style={styles.batchInlineWrapper}>
              <Text style={styles.inlineMetaText} maxFontSizeMultiplier={1.2}>
                Batch {batchOrdinal.numberPart}
              </Text>
              {batchOrdinal.suffix ? (
                <Text style={styles.batchSuperscript} maxFontSizeMultiplier={1.15}>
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
            <Text style={styles.inlineMetaText} maxFontSizeMultiplier={1.2}>
              {hubDetails.credit}{" "}
              {Number(hubDetails.credit) === 1 ? "Credit" : "Credits"}
            </Text>
          </View>
        ) : null}
      </View>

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
            <Text style={styles.instructorRole} maxFontSizeMultiplier={1.2}>
              INSTRUCTOR
            </Text>
            <Text
              style={styles.instructorName}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {teacherName}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.bentoRow, isCompactPhone && styles.bentoRowStacked]}>
        {/* Left Bento Card: Invite Code + Copy + Share */}
        <View
          style={[
            styles.bentoCard,
            isCompactPhone ? styles.bentoCardStacked : styles.bentoCardRow,
          ]}
        >
          <View style={styles.codeHeaderRow}>
            <Text
              style={styles.codeLabel}
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.15}
            >
              INVITE CODE
            </Text>

            <View style={styles.actionBtnGroup}>
              <Pressable
                style={({ pressed }) => [
                  styles.actionCircleBtn,
                  pressed && Platform.OS === "ios" && { opacity: 0.7 },
                ]}
                hitSlop={{ top: 10, bottom: 10, left: 8, right: 3 }}
                android_ripple={{ color: colors.navyAlpha08, borderless: false }}
                onPress={handleCopyCode}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Copy invite code"
              >
                <Feather name="copy" size={13} color={colors.navyInk} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.actionCircleBtn,
                  pressed && Platform.OS === "ios" && { opacity: 0.7 },
                ]}
                hitSlop={{ top: 10, bottom: 10, left: 3, right: 8 }}
                android_ripple={{ color: colors.navyAlpha08, borderless: false }}
                onPress={handleShareCode}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Share invite code"
              >
                <Feather name="share-2" size={13} color={colors.navyInk} />
              </Pressable>
            </View>
          </View>

          <View style={styles.codeValuePill}>
            <Text
              style={styles.codeValue}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.2}
              selectable
            >
              {hubDetails?.joinCode || "------"}
            </Text>
          </View>
        </View>

        {/* Right Bento Card: Online Class + Edit + Share + Action Button */}
        <View
          style={[
            styles.bentoCard,
            isCompactPhone ? styles.bentoCardStacked : styles.bentoCardRow,
          ]}
        >
          <View style={styles.meetHeaderRow}>
            <View style={styles.meetTitleGroup}>
              <Feather
                name="video"
                size={13}
                color={
                  hubDetails?.isClassLive
                    ? colors.semantic.emerald.darker
                    : colors.navyInk
                }
              />
              <Text
                style={styles.meetTitle}
                numberOfLines={1}
                ellipsizeMode="tail"
                maxFontSizeMultiplier={1.2}
              >
                {hubDetails?.isClassLive ? "Class is Live" : "Online Class"}
              </Text>
            </View>

            <View style={styles.actionBtnGroup}>
              {canEditClassLink && (
                <Pressable
                  style={({ pressed }) => [
                    styles.meetShareBtn,
                    pressed && Platform.OS === "ios" && { opacity: 0.7 },
                  ]}
                  hitSlop={8}
                  android_ripple={{ color: colors.navyAlpha08, borderless: false }}
                  onPress={onEditClassLink || onLiveClassPress}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Edit class link"
                >
                  <Feather name="edit-2" size={12} color={colors.navyInk} />
                </Pressable>
              )}

              {hubDetails?.meetUrl ? (
                <Pressable
                  style={({ pressed }) => [
                    styles.meetShareBtn,
                    pressed && Platform.OS === "ios" && { opacity: 0.7 },
                  ]}
                  hitSlop={8}
                  android_ripple={{ color: colors.navyAlpha08, borderless: false }}
                  onPress={handleShareMeet}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Share online class link"
                >
                  <Feather name="share-2" size={12} color={colors.navyInk} />
                </Pressable>
              ) : null}
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.joinMeetingBtn,
              hubDetails?.isClassLive && styles.joinMeetingBtnLive,
              isJoinDisabled && styles.joinMeetingBtnDisabled,
              pressed && !isJoinDisabled && Platform.OS === "ios" && { opacity: 0.85 },
            ]}
            hitSlop={6}
            android_ripple={
              isJoinDisabled
                ? undefined
                : { color: colors.whiteAlpha20, borderless: false }
            }
            onPress={
              hubDetails?.meetUrl
                ? handleJoinMeet
                : onEditClassLink || onLiveClassPress
            }
            disabled={isJoinDisabled}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              hubDetails?.isClassLive
                ? "Join live class"
                : hubDetails?.meetUrl
                  ? "Join online class"
                  : canEditClassLink
                    ? "Set online class link"
                    : "No online class link"
            }
            accessibilityState={{ disabled: isJoinDisabled }}
          >
            <Text
              style={[
                styles.joinMeetingBtnText,
                isJoinDisabled && styles.joinMeetingBtnTextDisabled,
              ]}
              maxFontSizeMultiplier={1.2}
            >
              {hubDetails?.isClassLive
                ? "Join Live"
                : hubDetails?.meetUrl
                  ? "Join Class"
                  : canEditClassLink
                    ? "Set Link"
                    : "No Link"}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.semantic.emerald.border,
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.navyAlpha08,
    zIndex: 20,
    elevation: 2,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  courseTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: titleFontFamily,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: colors.navyInk,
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
    backgroundColor: colors.white,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
  },
  pillIcon: {
    marginRight: 3.5,
  },
  pillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.navyInk,
    includeFontPadding: false,
  },
  pillInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  pillSuperscript: {
    fontFamily,
    fontSize: 8,
    fontWeight: "700",
    color: colors.navyInk,
    lineHeight: 10,
    marginTop: -2,
    marginLeft: 0.5,
    marginRight: 1,
    includeFontPadding: false,
  },
  inlineMetaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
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
    color: colors.slate700,
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  batchInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  batchSuperscript: {
    fontFamily,
    fontSize: 8.5,
    fontWeight: "700",
    color: colors.slate700,
    lineHeight: 11,
    marginTop: -1,
    marginLeft: 0.5,
    includeFontPadding: false,
  },
  inlineMetaDot: {
    fontSize: 11,
    color: colors.slate500,
    fontWeight: "400",
    opacity: 0.75,
    marginHorizontal: 1,
  },
  instructorsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  instructorCol: {
    flexShrink: 1,
    maxWidth: "100%",
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.white,
    marginRight: 10,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  avatarLetter: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
  },
  instructorTextWrapper: {
    flexShrink: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  instructorRole: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "700",
    color: colors.slate600,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 2,
    includeFontPadding: false,
  },
  instructorName: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.navyInk,
  },
  bentoRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  bentoRowStacked: {
    flexDirection: "column",
    gap: 8,
  },
  bentoCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 68,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    elevation: 1,
  },
  bentoCardRow: {
    flex: 1,
  },
  bentoCardStacked: {
    width: "100%",
  },
  codeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    minHeight: 32,
    marginBottom: 6,
  },
  codeLabel: {
    flexShrink: 1,
    fontFamily,
    fontSize: 9.5,
    fontWeight: "700",
    color: colors.slate600,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  codeValuePill: {
    minHeight: 36,
    backgroundColor: colors.slate100,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  codeValue: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
    textAlign: "center",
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
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  meetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginBottom: 6,
  },
  meetTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  meetTitle: {
    flexShrink: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.navyInk,
    includeFontPadding: false,
  },
  meetShareBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  joinMeetingBtn: {
    backgroundColor: colors.navyDeep,
    borderRadius: 9999,
    minHeight: 36,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  joinMeetingBtnLive: {
    backgroundColor: colors.semantic.emerald.darker,
  },
  joinMeetingBtnDisabled: {
    backgroundColor: colors.slate200,
    borderWidth: 1,
    borderColor: colors.slate300,
  },
  joinMeetingBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  joinMeetingBtnTextDisabled: {
    color: colors.slate600,
  },
});
