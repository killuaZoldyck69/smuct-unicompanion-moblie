import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { parseSemesterDisplay } from "@/utils/academic-ordinal";
import {
  BENTO_COLORS,
  ClassRoutineItem,
  fontFamily,
} from "../constants";
import {
  formatSectionLabel,
  getNoticePresentation,
  openSafeMeetUrl,
  resolveCardAccentColor,
} from "../notice-presentation";
import {
  formatTimeDisplay,
  getDeterministicColorTheme,
  getScheduleRoomLabel,
  isRoutineItemLiveNow,
  normalizeSafeMeetUrl,
} from "../utils";
import { LiveBeepDot } from "./live-beep-indicator";
import { SemesterOrdinalText } from "./semester-ordinal-text";

interface ClassRoutineCardProps {
  item: ClassRoutineItem;
  isToday: boolean;
  isLast?: boolean;
  isLive?: boolean;
  nextClassId?: string;
  onOpenNotice?: (item: ClassRoutineItem) => void;
  sequenceNumber?: number;
  totalInDay?: number;
}

export const ClassRoutineCard = React.memo(function ClassRoutineCard({
  item,
  isToday,
  isLive: isLiveProp,
  nextClassId,
  onOpenNotice,
  sequenceNumber,
  totalInDay,
}: ClassRoutineCardProps) {
  const notice = item.activeNotice;
  const isCancelled = notice?.type === "CANCELLED";
  const isRoomChange = notice?.type === "ROOM_CHANGE";
  const isOnline = notice?.type === "ONLINE_CLASS";
  const isTimeChange = notice?.type === "TIME_CHANGE";

  const isLive = isCancelled ? false : (isLiveProp ?? isRoutineItemLiveNow(item));
  const isNext = !isCancelled && !isLive && isToday && nextClassId === item.id;
  const theme = getDeterministicColorTheme(item.courseCode, item.courseName);

  const formattedStart = formatTimeDisplay(item.startTime);
  const formattedEnd = formatTimeDisplay(item.endTime);
  const accentColor = resolveCardAccentColor({
    noticeType: notice?.type,
    isLive,
    isNext,
    fallbackAccent: theme.accent,
  });

  const formattedSection = formatSectionLabel(item.section);
  const semesterParts = React.useMemo(
    () => parseSemesterDisplay(item.semester),
    [item.semester],
  );

  const formattedRoom = getScheduleRoomLabel(item.room, notice);
  const isStaff = item.userRole === "TEACHER" || item.userRole === "CR";

  const noticeInfo = React.useMemo(
    () =>
      notice
        ? getNoticePresentation(notice, {
            isToday,
            day: item.day,
            formattedRoom,
          })
        : null,
    [notice, isToday, item.day, formattedRoom],
  );

  const safeMeetUrl = React.useMemo(
    () => (isOnline ? normalizeSafeMeetUrl(notice?.meetUrl) : null),
    [isOnline, notice?.meetUrl],
  );

  const cardSummaryLabel = `${sequenceNumber ? `Class ${sequenceNumber} of ${totalInDay || 1}. ` : ""}${item.courseCode}, ${item.courseName}.${
    semesterParts ? ` Semester: ${semesterParts.accessibilityLabel}.` : ""
  } From ${formattedStart} to ${formattedEnd}. Section: ${
    item.section || "Not specified"
  }. Teacher: ${item.teacherName || "Not specified"}. Location: ${formattedRoom}.${
    noticeInfo ? ` ${noticeInfo.summary}` : ""
  }${isLive ? " Live right now." : isNext ? " Next class." : ""}`;

  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: accentColor },
        isLive && styles.cardLive,
        isCancelled && styles.cardCancelled,
      ]}
    >
      {notice && noticeInfo && (
        <View
          style={[
            styles.noticeRibbon,
            {
              backgroundColor: noticeInfo.bgColor,
              borderColor: noticeInfo.borderColor,
            },
          ]}
        >
          <Feather
            name={noticeInfo.icon}
            size={13}
            color={noticeInfo.inkColor}
            style={styles.noticeRibbonIcon}
          />

          <View style={styles.flexOne}>
            <Text
              style={[styles.noticeRibbonTitle, { color: noticeInfo.inkColor }]}
            >
              {noticeInfo.title}
            </Text>

            <Text style={styles.noticeRibbonMessage} numberOfLines={3}>
              "{notice.message}"
            </Text>

            {(notice.authorName || notice.author?.name) && (
              <Text style={styles.noticeAuthorText}>
                — Posted by {notice.authorName || notice.author?.name} (
                {notice.authorRole || notice.author?.role || "Staff"})
              </Text>
            )}

            {safeMeetUrl && (
              <Pressable
                onPress={() => openSafeMeetUrl(safeMeetUrl)}
                style={styles.meetJoinBtn}
                hitSlop={6}
                android_ripple={{ color: colors.whiteAlpha20 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Join online class for ${item.courseCode}`}
              >
                <Feather
                  name="external-link"
                  size={11}
                  color={colors.white}
                  style={styles.meetJoinIcon}
                />
                <Text
                  style={styles.meetJoinBtnText}
                  maxFontSizeMultiplier={1.25}
                >
                  Join Online Class
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      <View style={styles.headerRow}>
        <View
          style={styles.badgeGroup}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden={true}
        >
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
              <LiveBeepDot size={5.5} style={styles.liveDotMargin} />
              <Text style={styles.liveBadgeText} maxFontSizeMultiplier={1.25}>
                LIVE NOW
              </Text>
            </View>
          ) : isNext ? (
            <View style={styles.nextBadge}>
              <Text style={styles.nextBadgeText} maxFontSizeMultiplier={1.25}>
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
              style={[styles.codeText, { color: theme.codePillText }]}
              maxFontSizeMultiplier={1.25}
            >
              {item.courseCode}
            </Text>
          </View>
        </View>

        <View style={styles.rightHeaderActions}>
          {item.duration ? (
            <View
              style={styles.durationChip}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden={true}
            >
              <Feather
                name="clock"
                size={11}
                color={BENTO_COLORS.subtleText}
                style={styles.chipIcon}
              />
              <Text style={styles.durationText} maxFontSizeMultiplier={1.25}>
                {item.duration}
              </Text>
            </View>
          ) : null}

          {isStaff && (
            <Pressable
              onPress={() => onOpenNotice?.(item)}
              hitSlop={6}
              android_ripple={{ color: colors.slate200 }}
              style={[
                styles.staffNoticeBtn,
                notice && styles.staffNoticeBtnActive,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                notice
                  ? `Edit class notice for ${item.courseCode} on ${item.day}`
                  : `Post class notice for ${item.courseCode} on ${item.day}`
              }
            >
              <Feather
                name={notice ? "edit-2" : "bell"}
                size={11}
                color={
                  notice ? colors.semantic.amber.deep : colors.slate600
                }
                style={styles.staffBtnIcon}
              />
              <Text
                style={[
                  styles.staffNoticeBtnText,
                  notice && styles.staffNoticeBtnTextActive,
                ]}
                maxFontSizeMultiplier={1.25}
              >
                {notice ? "Edit" : "Notice"}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      <View
        accessible={true}
        accessibilityRole="text"
        accessibilityLabel={cardSummaryLabel}
      >
        <View style={styles.timeRow}>
          <Feather name="clock" size={13} color={accentColor} />
          <Text
            style={[
              styles.timeMainText,
              isCancelled && styles.timeTextStrikethrough,
            ]}
          >
            {formattedStart}
          </Text>
          <Text style={styles.timeSeparatorText}>→</Text>
          <Text
            style={[
              styles.timeSecondaryText,
              isCancelled && styles.timeTextStrikethrough,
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
            {item.courseName}
          </Text>
          {(semesterParts || formattedSection) && (
            <View style={styles.courseMetaInline}>
              {semesterParts && (
                <View style={styles.semesterBadge}>
                  <Feather
                    name="award"
                    size={10}
                    color={colors.semantic.sky.deep}
                    style={styles.metaBadgeIcon}
                  />
                  <SemesterOrdinalText
                    parts={semesterParts}
                    baseStyle={styles.semesterBadgeText}
                    supStyle={styles.semesterBadgeSupText}
                  />
                </View>
              )}
              {formattedSection && (
                <View style={styles.sectionBadge}>
                  <Feather
                    name="layers"
                    size={10}
                    color={colors.semantic.violet.deep}
                    style={styles.metaBadgeIcon}
                  />
                  <Text
                    style={styles.sectionBadgeText}
                    maxFontSizeMultiplier={1.25}
                  >
                    {formattedSection}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.footerRow}>
          <View
            style={[
              styles.locationPill,
              isRoomChange && styles.locationPillChanged,
            ]}
          >
            <Feather
              name="map-pin"
              size={12}
              color={
                isRoomChange
                  ? colors.semantic.amber.deep
                  : colors.semantic.sky.deep
              }
              style={styles.footerPillIcon}
            />
            <Text
              style={[
                styles.locationText,
                isRoomChange && styles.locationTextChanged,
              ]}
              numberOfLines={1}
            >
              {formattedRoom}
            </Text>
          </View>

          <View style={styles.teacherPill}>
            <Feather
              name="user"
              size={12}
              color={colors.slate600}
              style={styles.footerPillIcon}
            />
            <Text style={styles.teacherText} numberOfLines={1}>
              {item.teacherName || "Instructor TBA"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  card: {
    backgroundColor: BENTO_COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: colors.borderCard,
    borderLeftWidth: 4,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardLive: {
    backgroundColor: colors.semantic.red.liveSurface,
    borderColor: colors.semantic.red.alpha25,
  },
  cardCancelled: {
    backgroundColor: colors.semantic.red.cancelledSurface,
    borderColor: colors.semantic.red.alpha25,
  },
  noticeRibbon: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderWidth: 1,
    borderRadius: 10,
    padding: 9,
    marginBottom: 10,
  },
  noticeRibbonIcon: {
    marginRight: 7,
    marginTop: 1,
  },
  noticeRibbonTitle: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
    includeFontPadding: false,
  },
  noticeRibbonMessage: {
    fontFamily,
    fontSize: 11.5,
    color: colors.slate600,
    marginTop: 2,
    lineHeight: 16,
    includeFontPadding: false,
  },
  noticeAuthorText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "600",
    color: colors.slate600,
    marginTop: 3,
    includeFontPadding: false,
  },
  meetJoinBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: colors.semantic.sky.deep,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginTop: 6,
    overflow: "hidden",
  },
  meetJoinIcon: {
    marginRight: 4,
  },
  meetJoinBtnText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.white,
    includeFontPadding: false,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  badgeGroup: {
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
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  liveDotMargin: {
    marginRight: 2,
  },
  liveBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  nextBadge: {
    backgroundColor: colors.semantic.sky.tint,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
  },
  nextBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  cancelledBadge: {
    backgroundColor: colors.semantic.red.tint,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.red.borderStrong,
  },
  cancelledBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  codePill: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  codeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
    includeFontPadding: false,
  },
  rightHeaderActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  durationChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.slate100,
  },
  chipIcon: {
    marginRight: 4,
  },
  durationText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: BENTO_COLORS.subtleText,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  staffNoticeBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: colors.slate100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
  },
  staffBtnIcon: {
    marginRight: 3,
  },
  staffNoticeBtnActive: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  staffNoticeBtnText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  staffNoticeBtnTextActive: {
    color: colors.semantic.amber.deep,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 6,
    marginBottom: 6,
  },
  timeMainText: {
    fontFamily,
    fontSize: 15.5,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeSeparatorText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.slate400,
    includeFontPadding: false,
  },
  timeSecondaryText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "600",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  timeTextStrikethrough: {
    textDecorationLine: "line-through",
    color: colors.slate500,
  },
  rescheduledBadge: {
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  rescheduledBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    fontVariant: ["tabular-nums"],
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
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: BENTO_COLORS.deepNavy,
    lineHeight: 20,
    flexShrink: 1,
  },
  courseMetaInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  metaBadgeIcon: {
    marginRight: 3,
  },
  semesterBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.border,
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  semesterBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  semesterBadgeSupText: {
    fontFamily,
    fontSize: 7.5,
    lineHeight: 9,
    marginTop: 0.5,
    marginRight: 2.5,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    includeFontPadding: false,
  },
  sectionBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  sectionBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: 9,
  },
  footerPillIcon: {
    marginRight: 5,
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.sky.tint,
    borderWidth: 1,
    borderColor: colors.semantic.sky.soft,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 6,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "46%",
  },
  locationPillChanged: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  locationText: {
    fontFamily,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.sky.deep,
    flexShrink: 1,
    includeFontPadding: false,
  },
  locationTextChanged: {
    color: colors.semantic.amber.deep,
  },
  teacherPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 6,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "51%",
  },
  teacherText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "600",
    color: colors.slate700,
    flexShrink: 1,
    includeFontPadding: false,
  },
});
