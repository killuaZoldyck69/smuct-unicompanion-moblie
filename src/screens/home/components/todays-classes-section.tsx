import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import {
  ClassRoutineItem,
  TodayStats,
} from "@/screens/schedule/constants";
import {
  formatSectionLabel,
  getNoticePresentation,
  openSafeMeetUrl,
  resolveCardAccentColor,
} from "@/screens/schedule/notice-presentation";
import { SemesterOrdinalText } from "@/screens/schedule/components/semester-ordinal-text";
import {
  getDeterministicColorTheme,
  formatTimeDisplay,
  getScheduleRoomLabel,
  normalizeSafeMeetUrl,
} from "@/screens/schedule/utils";
import { LiveBeepDot } from "@/screens/schedule/components/live-beep-indicator";
import { UserRole } from "@/features/auth/types";
import { colors } from "@/theme/colors";
import { shadows } from "@/theme/layout";
import { FONT_FAMILIES } from "@/theme/typography";
import { parseSemesterDisplay } from "@/utils/academic-ordinal";

interface TodaysClassesSectionProps {
  classes: ClassRoutineItem[];
  stats?: TodayStats;
  liveClass?: ClassRoutineItem;
  nextClass?: ClassRoutineItem;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  userRole?: UserRole;
}

export const TodaysClassesSection = React.memo(
  function TodaysClassesSection({
    classes,
    stats,
    liveClass,
    nextClass,
    isLoading,
    isError,
    onRetry,
    userRole,
  }: TodaysClassesSectionProps) {
    const router = useRouter();

    const activeCount = stats?.activeClassesCountToday ?? classes.length;
    const allCancelled = classes.length > 0 && activeCount === 0;
    const countLabel = allCancelled
      ? "CANCELLED"
      : activeCount === 1
        ? "1 CLASS"
        : `${activeCount} CLASSES`;

    return (
      <View style={styles.container}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.titleGroup}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Today&apos;s Classes
            </Text>
            {liveClass ? (
              <View style={styles.liveIndicatorBadge}>
                <LiveBeepDot size={5} style={{ marginRight: 2 }} />
                <Text
                  style={styles.liveIndicatorText}
                  maxFontSizeMultiplier={1.25}
                >
                  LIVE NOW
                </Text>
              </View>
            ) : classes.length > 0 ? (
              <View
                style={[
                  styles.countPill,
                  allCancelled && styles.countPillCancelled,
                ]}
              >
                <Text
                  style={[
                    styles.countPillText,
                    allCancelled && styles.countPillTextCancelled,
                  ]}
                  maxFontSizeMultiplier={1.25}
                >
                  {countLabel}
                </Text>
              </View>
            ) : !isLoading && !isError ? (
              <View style={styles.freeDayPill}>
                <Feather
                  name="coffee"
                  size={10}
                  color={colors.semantic.emerald.darker}
                  style={{ marginRight: 3 }}
                />
                <Text
                  style={styles.freeDayPillText}
                  maxFontSizeMultiplier={1.25}
                >
                  FREE DAY
                </Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={() => router.push("/(tabs)/my-schedule")}
            hitSlop={4}
            android_ripple={{ color: colors.semantic.blue.tint }}
            style={({ pressed }) => [
              styles.seeRoutineBtn,
              pressed && styles.pressedFeedback,
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="See full routine"
          >
            <Text style={styles.seeRoutineText}>See Routine</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.skeletonContainer}>
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : isError && classes.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconBox, styles.emptyErrorIconBox]}>
              <Feather
                name="wifi-off"
                size={22}
                color={colors.semantic.red.accent}
              />
            </View>
            <Text style={styles.emptyCardTitle}>
              Unable to load today&apos;s classes
            </Text>
            <Text style={styles.emptyCardSub}>
              We couldn&apos;t refresh your schedule right now. Check your connection and try again.
            </Text>
            {onRetry && (
              <Pressable
                onPress={onRetry}
                android_ripple={{ color: colors.semantic.blue.soft }}
                style={({ pressed }) => [
                  styles.emptyActionBtn,
                  pressed && styles.pressedFeedback,
                ]}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry loading today's classes"
              >
                <Feather
                  name="refresh-cw"
                  size={13}
                  color={colors.semantic.blue.deep}
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.emptyActionBtnText}>Retry</Text>
              </Pressable>
            )}
          </View>
        ) : classes.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconBox}>
              <Feather
                name="coffee"
                size={24}
                color={colors.semantic.emerald.accent}
              />
            </View>
            <Text style={styles.emptyCardTitle}>
              No classes scheduled for today
            </Text>
            <Text style={styles.emptyCardSub}>
              {userRole === "TEACHER"
                ? "You have no lectures scheduled today. View your weekly teaching routine."
                : "You're completely free today! Take time to rest or review your schedule."}
            </Text>
            <Pressable
              onPress={() => router.push("/(tabs)/my-schedule")}
              android_ripple={{ color: colors.semantic.blue.soft }}
              style={({ pressed }) => [
                styles.emptyActionBtn,
                pressed && styles.pressedFeedback,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="View full weekly routine"
            >
              <Feather
                name="calendar"
                size={13}
                color={colors.semantic.blue.deep}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.emptyActionBtnText}>View Full Routine</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={294}
            snapToAlignment="start"
            contentContainerStyle={styles.horizontalList}
          >
            {classes.map((cls) => {
              const theme = getDeterministicColorTheme(
                cls.courseCode,
                cls.courseName,
              );
              const notice = cls.activeNotice;
              const isCancelled = notice?.type === "CANCELLED";
              const isLive = !isCancelled && cls.id === liveClass?.id;
              const isNext = !isCancelled && !isLive && cls.id === nextClass?.id;
              const isRoomChange = notice?.type === "ROOM_CHANGE";
              const isOnline = notice?.type === "ONLINE_CLASS";
              const isTimeChange = notice?.type === "TIME_CHANGE";

              const formattedStart = formatTimeDisplay(cls.startTime);
              const formattedEnd = formatTimeDisplay(cls.endTime);
              const formattedSec = formatSectionLabel(cls.section);
              const semesterParts = parseSemesterDisplay(cls.semester);
              const formattedRoom = getScheduleRoomLabel(cls.room, notice);
              const safeMeetUrl = isOnline
                ? normalizeSafeMeetUrl(notice?.meetUrl)
                : null;

              const accentColor = resolveCardAccentColor({
                noticeType: notice?.type,
                isLive,
                isNext,
                fallbackAccent: theme.accent,
              });

              const noticeInfo = notice
                ? getNoticePresentation(notice, {
                    isToday: true,
                    day: cls.day,
                    formattedRoom,
                    compact: true,
                  })
                : null;

              const cardA11yLabel = `${cls.courseCode}: ${cls.courseName}, from ${formattedStart} to ${formattedEnd}, ${formattedRoom}.${
                noticeInfo ? ` ${noticeInfo.summary}` : ""
              }${isLive ? " Live now." : isNext ? " Next class." : ""}`;

              return (
                <View
                  key={cls.id}
                  style={[
                    styles.classCard,
                    { borderLeftColor: accentColor },
                    isLive && styles.classCardLive,
                    isCancelled && styles.classCardCancelled,
                  ]}
                >
                  <Pressable
                    onPress={() => router.push("/(tabs)/my-schedule")}
                    android_ripple={{ color: colors.slate100 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={cardA11yLabel}
                  >
                    <View style={styles.cardHeaderRow}>
                      <View style={styles.cardBadgeGroup}>
                        {isCancelled ? (
                          <View style={styles.cancelledBadge}>
                            <Text
                              style={styles.cancelledBadgeText}
                              maxFontSizeMultiplier={1.25}
                            >
                              CANCELLED
                            </Text>
                          </View>
                        ) : isLive ? (
                          <View style={styles.liveBadge}>
                            <LiveBeepDot size={5} style={{ marginRight: 2 }} />
                            <Text
                              style={styles.liveBadgeText}
                              maxFontSizeMultiplier={1.25}
                            >
                              LIVE NOW
                            </Text>
                          </View>
                        ) : isNext ? (
                          <View style={styles.nextBadge}>
                            <Text
                              style={styles.nextBadgeText}
                              maxFontSizeMultiplier={1.25}
                            >
                              NEXT CLASS
                            </Text>
                          </View>
                        ) : null}

                        <View
                          style={[
                            styles.codePill,
                            { backgroundColor: theme.codePillBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.codeText,
                              { color: theme.codePillText },
                            ]}
                            maxFontSizeMultiplier={1.25}
                          >
                            {cls.courseCode}
                          </Text>
                        </View>
                      </View>

                      {cls.duration ? (
                        <View style={styles.durationChip}>
                          <Feather
                            name="clock"
                            size={10.5}
                            color={colors.slate500}
                            style={{ marginRight: 3.5 }}
                          />
                          <Text
                            style={styles.durationText}
                            maxFontSizeMultiplier={1.25}
                          >
                            {cls.duration}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.timeRow}>
                      <Feather name="clock" size={12.5} color={accentColor} />
                      <Text
                        style={[
                          styles.timeMainText,
                          isCancelled && styles.timeStrikethrough,
                        ]}
                      >
                        {formattedStart}
                      </Text>
                      <Text style={styles.timeSeparatorText}>→</Text>
                      <Text
                        style={[
                          styles.timeSecondaryText,
                          isCancelled && styles.timeStrikethrough,
                        ]}
                      >
                        {formattedEnd}
                      </Text>

                      {isTimeChange && notice?.newTime && (
                        <View style={styles.rescheduledBadge}>
                          <Text
                            style={styles.rescheduledBadgeText}
                            maxFontSizeMultiplier={1.25}
                          >
                            Now {notice.newTime}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.courseTitleWrapper}>
                      <Text style={styles.courseTitleText} numberOfLines={2}>
                        {cls.courseName}
                      </Text>
                      {(semesterParts || formattedSec) && (
                        <View style={styles.courseMetaInline}>
                          {semesterParts && (
                            <View style={styles.semesterBadge}>
                              <Feather
                                name="award"
                                size={10}
                                color={colors.semantic.sky.deep}
                                style={{ marginRight: 3 }}
                              />
                              <SemesterOrdinalText
                                parts={semesterParts}
                                baseStyle={styles.semesterBadgeText}
                                supStyle={styles.semesterBadgeSupText}
                              />
                            </View>
                          )}
                          {formattedSec && (
                            <View style={styles.sectionBadge}>
                              <Feather
                                name="layers"
                                size={10}
                                color={colors.semantic.violet.deep}
                                style={{ marginRight: 3 }}
                              />
                              <Text
                                style={styles.sectionBadgeText}
                                maxFontSizeMultiplier={1.25}
                              >
                                {formattedSec}
                              </Text>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  </Pressable>

                  {/* Sibling container keeps Join CTA independently focusable in TalkBack */}
                  {notice && noticeInfo && (
                    <View
                      style={[
                        styles.noticeBanner,
                        {
                          backgroundColor: noticeInfo.bgColor,
                          borderColor: noticeInfo.borderColor,
                        },
                      ]}
                    >
                      <Pressable
                        style={styles.noticePressableContent}
                        onPress={() => router.push("/(tabs)/my-schedule")}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={noticeInfo.summary}
                      >
                        <Feather
                          name={noticeInfo.icon}
                          size={11}
                          color={noticeInfo.inkColor}
                          style={{ marginRight: 5 }}
                        />
                        <Text
                          style={[
                            styles.noticeBannerText,
                            { color: noticeInfo.inkColor },
                          ]}
                          numberOfLines={1}
                        >
                          {noticeInfo.title}
                        </Text>
                      </Pressable>

                      {safeMeetUrl && (
                        <Pressable
                          onPress={() => openSafeMeetUrl(safeMeetUrl)}
                          hitSlop={6}
                          android_ripple={{ color: colors.whiteAlpha20 }}
                          style={styles.meetBtn}
                          accessible={true}
                          accessibilityRole="button"
                          accessibilityLabel={`Join online class for ${cls.courseCode}`}
                        >
                          <Feather
                            name="external-link"
                            size={9.5}
                            color={colors.white}
                            style={{ marginRight: 3 }}
                          />
                          <Text
                            style={styles.meetBtnText}
                            maxFontSizeMultiplier={1.25}
                          >
                            Join
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  )}

                  <Pressable
                    onPress={() => router.push("/(tabs)/my-schedule")}
                    android_ripple={{ color: colors.slate100 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Location ${formattedRoom}. Open routine for ${cls.courseCode}`}
                  >
                    <View style={styles.cardFooterRow}>
                      <View
                        style={[
                          styles.roomPill,
                          isRoomChange && styles.roomPillChanged,
                        ]}
                      >
                        <Feather
                          name="map-pin"
                          size={11.5}
                          color={
                            isRoomChange
                              ? colors.semantic.amber.deep
                              : colors.semantic.sky.deep
                          }
                          style={{ marginRight: 4 }}
                        />
                        <Text
                          style={[
                            styles.roomPillText,
                            isRoomChange && styles.roomPillTextChanged,
                          ]}
                          numberOfLines={1}
                        >
                          {formattedRoom}
                        </Text>
                      </View>

                      <View style={styles.teacherPill}>
                        <Feather
                          name={
                            userRole === "TEACHER" || cls.userRole === "TEACHER"
                              ? "users"
                              : "user"
                          }
                          size={11.5}
                          color={colors.slate600}
                          style={{ marginRight: 4 }}
                        />
                        {userRole === "TEACHER" || cls.userRole === "TEACHER" ? (
                          semesterParts ? (
                            <View style={styles.teacherCohortContent}>
                              <SemesterOrdinalText
                                parts={semesterParts}
                                baseStyle={styles.teacherPillText}
                                supStyle={styles.teacherPillSupText}
                              />
                              {formattedSec ? (
                                <Text
                                  style={[
                                    styles.teacherPillText,
                                    styles.teacherSecText,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {" · "}
                                  {formattedSec}
                                </Text>
                              ) : null}
                            </View>
                          ) : (
                            <Text style={styles.teacherPillText} numberOfLines={1}>
                              {formattedSec || "Teaching Session"}
                            </Text>
                          )
                        ) : (
                          <Text style={styles.teacherPillText} numberOfLines={1}>
                            {cls.teacherName || "Instructor TBA"}
                          </Text>
                        )}
                      </View>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    marginTop: 26,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 14,
    gap: 8,
  },
  titleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    flex: 1,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILIES.titleBold,
    fontSize: 19,
    color: colors.navyDeep,
    fontWeight: "700",
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  liveIndicatorBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  liveIndicatorText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 13,
    color: colors.semantic.red.deep,
    letterSpacing: 0.45,
    includeFontPadding: false,
  },
  countPill: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  countPillCancelled: {
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  countPillText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 13,
    color: colors.slate600,
    letterSpacing: 0.45,
    includeFontPadding: false,
  },
  countPillTextCancelled: {
    color: colors.semantic.red.deep,
  },
  freeDayPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.tint,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  freeDayPillText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 13,
    color: colors.semantic.emerald.darker,
    letterSpacing: 0.45,
    includeFontPadding: false,
  },
  seeRoutineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 8,
    overflow: "hidden",
  },
  seeRoutineText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 13.5,
    lineHeight: 18,
    color: colors.semantic.blue.deep,
    fontWeight: "700",
    includeFontPadding: false,
  },
  pressedFeedback: {
    opacity: 0.85,
  },
  skeletonContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 14,
    overflow: "hidden",
  },
  skeletonCard: {
    width: 280,
    height: 164,
    backgroundColor: colors.slate100,
    borderRadius: 18,
  },
  emptyCard: {
    marginHorizontal: 20,
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: colors.white,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.level1,
  },
  emptyIconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.semantic.emerald.tint,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.border,
  },
  emptyErrorIconBox: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  emptyCardTitle: {
    fontFamily: FONT_FAMILIES.titleBold,
    fontSize: 15.5,
    lineHeight: 21,
    color: colors.navyDeep,
    fontWeight: "700",
    marginBottom: 4,
    textAlign: "center",
  },
  emptyCardSub: {
    fontFamily: FONT_FAMILIES.bodyMedium,
    fontSize: 13,
    color: colors.slate500,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 14,
    maxWidth: 280,
  },
  emptyActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: colors.semantic.blue.tint,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    overflow: "hidden",
  },
  emptyActionBtnText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 13,
    lineHeight: 17,
    color: colors.semantic.blue.deep,
    fontWeight: "700",
    includeFontPadding: false,
  },
  horizontalList: {
    paddingHorizontal: 20,
    gap: 14,
    paddingBottom: 4,
  },
  classCard: {
    width: 280,
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.borderCard,
    borderLeftWidth: 4,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  classCardLive: {
    backgroundColor: colors.semantic.red.liveSurface,
    borderColor: colors.semantic.red.alpha25,
  },
  classCardCancelled: {
    backgroundColor: colors.semantic.red.cancelledSurface,
    borderColor: colors.semantic.red.alpha25,
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  cardBadgeGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    flex: 1,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  liveBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  nextBadge: {
    backgroundColor: colors.semantic.sky.tint,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
  },
  nextBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  cancelledBadge: {
    backgroundColor: colors.semantic.red.tint,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.semantic.red.borderStrong,
  },
  cancelledBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  codePill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  codeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    letterSpacing: 0.35,
    includeFontPadding: false,
  },
  durationChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.slate100,
  },
  durationText: {
    fontFamily: FONT_FAMILIES.bodySemiBold,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 5,
    marginBottom: 7,
  },
  timeMainText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "800",
    color: colors.navyDeep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeSeparatorText: {
    fontFamily: FONT_FAMILIES.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.slate400,
    includeFontPadding: false,
  },
  timeSecondaryText: {
    fontFamily: FONT_FAMILIES.bodySemiBold,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeStrikethrough: {
    textDecorationLine: "line-through",
    color: colors.slate500,
  },
  rescheduledBadge: {
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rescheduledBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    includeFontPadding: false,
  },
  courseTitleWrapper: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    rowGap: 5,
    columnGap: 6,
    marginBottom: 10,
  },
  courseTitleText: {
    fontFamily: FONT_FAMILIES.titleBold,
    fontSize: 15.5,
    fontWeight: "700",
    color: colors.navyDeep,
    lineHeight: 21,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  courseMetaInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  semesterBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  semesterBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  semesterBadgeSupText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 7.5,
    lineHeight: 9,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    marginLeft: 0.5,
    marginRight: 2.5,
    includeFontPadding: false,
  },
  sectionBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  sectionBadgeText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    letterSpacing: 0.25,
    includeFontPadding: false,
  },
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 10,
  },
  noticePressableContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  noticeBannerText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    flex: 1,
  },
  meetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 36,
    backgroundColor: colors.semantic.sky.deep,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    marginLeft: 6,
    overflow: "hidden",
  },
  meetBtnText: {
    fontFamily: FONT_FAMILIES.bodyExtraBold,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    color: colors.white,
    includeFontPadding: false,
  },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 10,
  },
  roomPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.soft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "46%",
  },
  roomPillChanged: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  roomPillText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.sky.deep,
    flexShrink: 1,
    includeFontPadding: false,
  },
  roomPillTextChanged: {
    color: colors.semantic.amber.deep,
  },
  teacherPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "51%",
  },
  teacherCohortContent: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    minWidth: 0,
  },
  teacherPillText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.slate600,
    flexShrink: 1,
    includeFontPadding: false,
  },
  teacherPillSupText: {
    fontFamily: FONT_FAMILIES.bodyBold,
    fontSize: 7.5,
    lineHeight: 9,
    fontWeight: "700",
    color: colors.slate600,
    marginLeft: 0.5,
    marginRight: 2.5,
    includeFontPadding: false,
  },
  teacherSecText: {
    flexShrink: 1,
  },
});
