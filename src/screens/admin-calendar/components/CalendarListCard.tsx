import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicCalendarItem, CalendarStatus } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";
import {
  extractCalendarMilestones,
  getMaxWeekNumber,
  resolveCalendarDisplayTitle,
  resolveTargetedPrograms,
} from "../utils/milestones";
import { AdminConfirmModal, ConfirmModalVariant } from "./AdminConfirmModal";
import { CalendarActionsSheet } from "./CalendarActionsSheet";

interface CalendarListCardProps {
  calendar: AcademicCalendarItem;
  onOpenDetail: (id: string) => void;
  onStatusChange: (id: string, status: CalendarStatus) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string, title: string) => void;
  onExportCsv?: (id: string, semester: string, academicYear?: number) => void;
}

interface CompactCalendarCardProps {
  calendarId: string;
  displayTitle: string;
  badgeLabel: string;
  isDraft: boolean;
  metaText: string;
  description: string;
  footerMeta: string;
  actionLabel: string;
  moreAccessibilityLabel: string;
  onOpenDetail: (id: string) => void;
  onOpenMenu: () => void;
}

const CompactCalendarCard: React.FC<CompactCalendarCardProps> = ({
  calendarId,
  displayTitle,
  badgeLabel,
  isDraft,
  metaText,
  description,
  footerMeta,
  actionLabel,
  moreAccessibilityLabel,
  onOpenDetail,
  onOpenMenu,
}) => (
  <Pressable
    style={({ pressed }) => [styles.compactCard, pressed && styles.cardPressed]}
    android_ripple={{ color: "rgba(15, 23, 42, 0.05)" }}
    onPress={() => onOpenDetail(calendarId)}
    accessible={true}
    accessibilityRole="button"
    accessibilityLabel={`Open ${displayTitle}`}
  >
    <View style={styles.compactTopRow}>
      <View style={isDraft ? styles.draftBadge : styles.archivedBadge}>
        <Text
          style={isDraft ? styles.draftBadgeText : styles.archivedBadgeText}
          maxFontSizeMultiplier={1.15}
        >
          {badgeLabel}
        </Text>
      </View>

      <View style={styles.compactTopRight}>
        <Text style={styles.compactDateMeta} numberOfLines={1} maxFontSizeMultiplier={1.15}>
          {metaText}
        </Text>

        <Pressable
          style={({ pressed }) => [styles.moreBtnCompact, pressed && styles.btnPressed]}
          android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
          onPress={(e) => {
            e.stopPropagation?.();
            onOpenMenu();
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={moreAccessibilityLabel}
        >
          <Feather name="more-vertical" size={16} color={colors.slate600} />
        </Pressable>
      </View>
    </View>

    <Text style={styles.compactTitle}>{displayTitle}</Text>
    <Text style={styles.compactDesc}>{description}</Text>

    <View style={styles.compactDivider} />

    <View style={styles.compactBottomRow}>
      <Text style={styles.compactLeftMeta} maxFontSizeMultiplier={1.2}>
        {footerMeta}
      </Text>

      <View style={styles.compactRightAction}>
        <Text style={styles.compactActionText} maxFontSizeMultiplier={1.2}>
          {actionLabel}
        </Text>
        <Feather name="chevron-right" size={14} color={colors.navyInk} />
      </View>
    </View>
  </Pressable>
);

export const CalendarListCard: React.FC<CalendarListCardProps> = ({
  calendar,
  onOpenDetail,
  onStatusChange,
  onDuplicate,
  onDelete,
  onExportCsv,
}) => {
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    visible: boolean;
    variant: ConfirmModalVariant;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  const isPub = calendar.status === "PUBLISHED";
  const isDraft = calendar.status === "DRAFT";
  const eventCount = calendar.events?.length ?? calendar._count?.events ?? 0;

  const totalWeeks = React.useMemo(
    () => getMaxWeekNumber(calendar.events),
    [calendar.events],
  );

  const isGlobalTarget =
    (!calendar.targetPrograms || calendar.targetPrograms.length === 0) &&
    (!calendar.targetFaculties || calendar.targetFaculties.length === 0);

  const targetedPrograms = React.useMemo(
    () => resolveTargetedPrograms(calendar),
    [calendar],
  );

  const visiblePrograms = targetedPrograms.length > 4
    ? targetedPrograms.slice(0, 4)
    : targetedPrograms;
  const remainingProgramsCount = targetedPrograms.length - visiblePrograms.length;

  const milestones = React.useMemo(
    () => extractCalendarMilestones(calendar.events),
    [calendar.events],
  );

  const displayTitle = React.useMemo(
    () => resolveCalendarDisplayTitle(calendar),
    [calendar],
  );

  const academicYearText = `AY ${calendar.academicYear || new Date().getFullYear()}`;
  const semesterDurationText = calendar.semesterDuration || "6 Months";

  const openConfirm = (
    variant: ConfirmModalVariant,
    title: string,
    message: string,
    confirmLabel: string,
    action: () => void,
  ) => {
    setIsMenuVisible(false);
    setConfirmModal({
      visible: true,
      variant,
      title,
      message,
      confirmLabel,
      onConfirm: () => {
        setConfirmModal(null);
        action();
      },
    });
  };

  const draftMeta = `${academicYearText} • ${calendar.semester}${
    semesterDurationText ? ` • ${semesterDurationText}` : ""
  }${calendar.targetBatch ? ` • Batch ${calendar.targetBatch}` : ""}`;

  return (
    <>
      {isPub ? (
        <View style={styles.featuredCardWrapper}>
          <Pressable
            style={({ pressed }) => [styles.featuredCard, pressed && styles.cardPressed]}
            android_ripple={{ color: "rgba(15, 23, 42, 0.05)" }}
            onPress={() => onOpenDetail(calendar.id)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Open ${displayTitle}`}
          >
            <View style={styles.topAccentBar} />

            <View style={styles.featuredCardBody}>
              <View style={styles.featuredHeaderRow}>
                <View style={styles.topChipsRow}>
                  <View style={styles.ayChip}>
                    <Feather name="calendar" size={11} color={colors.semantic.sky.deep} />
                    <Text style={styles.ayChipText} maxFontSizeMultiplier={1.15}>
                      {calendar.semester} • {academicYearText}
                    </Text>
                  </View>

                  <View style={styles.durationChip}>
                    <Text style={styles.durationChipText} maxFontSizeMultiplier={1.15}>
                      {semesterDurationText}
                    </Text>
                  </View>

                  {Boolean(calendar.targetBatch) && (
                    <View style={styles.batchChip}>
                      <Text style={styles.batchChipText} maxFontSizeMultiplier={1.15}>
                        Batch {calendar.targetBatch}
                      </Text>
                    </View>
                  )}

                  <View style={[styles.statusChip, styles.statusChipLive]}>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: colors.semantic.emerald.accent },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusChipText,
                        { color: colors.semantic.emerald.darker },
                      ]}
                      maxFontSizeMultiplier={1.15}
                    >
                      Active
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={({ pressed }) => [styles.moreBtn, pressed && styles.btnPressed]}
                  android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    setIsMenuVisible(true);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Calendar quick actions"
                >
                  <Feather name="more-vertical" size={17} color={colors.slate600} />
                </Pressable>
              </View>

              <Text style={styles.featuredTitle}>{displayTitle}</Text>

              <View style={styles.milestonesBox}>
                <Text style={styles.milestonesHeader} maxFontSizeMultiplier={1.2}>
                  KEY MILESTONES
                </Text>

                <View style={styles.milestoneRow}>
                  <Text style={styles.milestoneLabel}>Commencement:</Text>
                  <Text style={styles.milestoneValue} numberOfLines={1}>
                    {milestones.commencement}
                  </Text>
                </View>

                <View style={styles.milestoneRow}>
                  <Text style={styles.milestoneLabel}>Midterm Window:</Text>
                  <Text style={styles.milestoneValue} numberOfLines={1}>
                    {milestones.midtermWindow}
                  </Text>
                </View>

                <View style={styles.milestoneRow}>
                  <Text style={styles.milestoneLabel}>Finalterm Window:</Text>
                  <Text style={styles.milestoneValue} numberOfLines={1}>
                    {milestones.finaltermWindow}
                  </Text>
                </View>

                <View style={styles.milestoneRow}>
                  <Text style={styles.milestoneLabel}>Term End:</Text>
                  <Text style={styles.milestoneValue} numberOfLines={1}>
                    {milestones.termEnd}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={[styles.statBox, styles.statBoxBlue]}>
                  <Text
                    style={[styles.statNumber, { color: colors.semantic.sky.deep }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {totalWeeks}
                  </Text>
                  <Text style={styles.statLabel} maxFontSizeMultiplier={1.2}>
                    Weeks
                  </Text>
                </View>

                <View style={[styles.statBox, styles.statBoxPurple]}>
                  <Text
                    style={[styles.statNumber, { color: colors.semantic.violet.deep }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {eventCount}
                  </Text>
                  <Text
                    style={[styles.statLabel, { color: colors.semantic.violet.deep }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    Events
                  </Text>
                </View>

                <View style={[styles.statBox, styles.statBoxAmber]}>
                  <Text
                    style={[styles.statNumber, { color: colors.semantic.amber.deep }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {isGlobalTarget ? "All" : targetedPrograms.length}
                  </Text>
                  <Text
                    style={[styles.statLabel, { color: colors.semantic.amber.deep }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {isGlobalTarget ? "Programs (Global)" : "Programs"}
                  </Text>
                </View>
              </View>

              <View style={styles.programsSection}>
                <Text style={styles.programsLabel} maxFontSizeMultiplier={1.2}>
                  Targeted Programs:
                </Text>
                <View style={styles.programsWrap}>
                  {isGlobalTarget || targetedPrograms.length === 0 ? (
                    <View style={styles.programChip}>
                      <Text style={styles.programChipText}>
                        All University Programs & Faculties
                      </Text>
                    </View>
                  ) : (
                    <>
                      {visiblePrograms.map((prog, idx) => (
                        <View key={idx} style={styles.programChip}>
                          <Text style={styles.programChipText}>{prog.shortName}</Text>
                        </View>
                      ))}
                      {remainingProgramsCount > 0 && (
                        <View style={[styles.programChip, styles.moreProgramsChip]}>
                          <Text style={styles.moreProgramsChipText}>
                            + {remainingProgramsCount} more
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [styles.openMasterBtn, pressed && styles.btnPressed]}
                android_ripple={{ color: "rgba(255, 255, 255, 0.16)" }}
                onPress={() => onOpenDetail(calendar.id)}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Open Master Timeline & Schedule for ${displayTitle}`}
              >
                <Text style={styles.openMasterBtnText} maxFontSizeMultiplier={1.2}>
                  Open Master Timeline & Schedule
                </Text>
                <Feather name="arrow-right" size={16} color={colors.white} />
              </Pressable>
            </View>
          </Pressable>
        </View>
      ) : isDraft ? (
        <CompactCalendarCard
          calendarId={calendar.id}
          displayTitle={displayTitle}
          badgeLabel="Staged Draft"
          isDraft={true}
          metaText={draftMeta}
          description="Curriculum outline and preliminary schedule validation."
          footerMeta={
            eventCount > 0 ? `${eventCount} Events Scheduled` : "No events scheduled"
          }
          actionLabel="Setup Events"
          moreAccessibilityLabel="Draft calendar quick actions"
          onOpenDetail={onOpenDetail}
          onOpenMenu={() => setIsMenuVisible(true)}
        />
      ) : (
        <CompactCalendarCard
          calendarId={calendar.id}
          displayTitle={displayTitle}
          badgeLabel="Archived"
          isDraft={false}
          metaText={`Concluded ${academicYearText} • ${calendar.semester}`}
          description="Archived records and finalized examination grades."
          footerMeta={eventCount > 0 ? `${eventCount} Events Recorded` : "0 Events"}
          actionLabel="View Records"
          moreAccessibilityLabel="Archived calendar quick actions"
          onOpenDetail={onOpenDetail}
          onOpenMenu={() => setIsMenuVisible(true)}
        />
      )}

      <CalendarActionsSheet
        visible={isMenuVisible}
        calendar={calendar}
        onClose={() => setIsMenuVisible(false)}
        onOpenDetail={onOpenDetail}
        onDuplicate={onDuplicate}
        onExportCsv={onExportCsv}
        onPublish={() =>
          openConfirm(
            "publish",
            "Publish Academic Calendar",
            `Publishing "${calendar.title}" will immediately make this calendar LIVE across all targeted student and faculty dashboards.`,
            "Publish Live",
            () => onStatusChange(calendar.id, "PUBLISHED"),
          )
        }
        onRevert={() =>
          openConfirm(
            "revert",
            "Revert Calendar to Draft",
            `Reverting "${calendar.title}" will temporarily hide it from students while you make administrative updates.`,
            "Revert to Draft",
            () => onStatusChange(calendar.id, "DRAFT"),
          )
        }
        onArchive={() =>
          openConfirm(
            "archive",
            "Archive Academic Calendar",
            `Archiving "${calendar.title}" will hide it from active student and faculty dashboards while keeping historical archives. You can unarchive it anytime.`,
            "Archive Calendar",
            () => onStatusChange(calendar.id, "ARCHIVED"),
          )
        }
        onDelete={() =>
          openConfirm(
            "delete",
            "Delete Academic Calendar",
            `Permanently delete "${calendar.title}" and its ${eventCount} events? This action cannot be undone.`,
            "Delete Calendar",
            () => onDelete(calendar.id, calendar.title),
          )
        }
      />

      {confirmModal && (
        <AdminConfirmModal
          visible={confirmModal.visible}
          onClose={() => setConfirmModal(null)}
          onConfirm={confirmModal.onConfirm}
          variant={confirmModal.variant}
          title={confirmModal.title}
          targetBadge={calendar.title}
          message={confirmModal.message}
          confirmLabel={confirmModal.confirmLabel}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  featuredCardWrapper: {
    marginBottom: 16,
  },
  featuredCard: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    borderWidth: 1,
    borderColor: colors.slate200,
    overflow: "hidden",
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.94,
  },
  btnPressed: {
    opacity: 0.85,
  },
  topAccentBar: {
    height: 5,
    backgroundColor: colors.navyInk,
  },
  featuredCardBody: {
    padding: 18,
  },
  featuredHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 8,
  },
  topChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    flex: 1,
    flexShrink: 1,
  },
  ayChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.semantic.sky.soft,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  ayChipText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  durationChip: {
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  durationChipText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  batchChip: {
    backgroundColor: colors.semantic.blue.tint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
  },
  batchChipText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.blue.darker,
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusChipLive: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusChipText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  featuredTitle: {
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
    marginBottom: 14,
  },
  milestonesBox: {
    backgroundColor: colors.adminBackground,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  milestonesHeader: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.8,
    marginBottom: 10,
    includeFontPadding: false,
  },
  milestoneRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
    gap: 10,
  },
  milestoneLabel: {
    fontFamily,
    fontSize: 12,
    color: colors.slate600,
    fontWeight: "500",
    flexShrink: 0,
  },
  milestoneValue: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.navyInk,
    flexShrink: 1,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  statBoxBlue: {
    backgroundColor: colors.semantic.sky.tint,
    borderColor: colors.semantic.sky.soft,
  },
  statBoxPurple: {
    backgroundColor: colors.semantic.violet.tint,
    borderColor: colors.semantic.violet.border,
  },
  statBoxAmber: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.soft,
  },
  statNumber: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate600,
    marginTop: 2,
    textAlign: "center",
    includeFontPadding: false,
  },
  programsSection: {
    marginBottom: 16,
  },
  programsLabel: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    marginBottom: 8,
    includeFontPadding: false,
  },
  programsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  programChip: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  programChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: colors.slate700,
  },
  moreProgramsChip: {
    backgroundColor: colors.semantic.sky.soft,
    borderColor: colors.semantic.sky.border,
  },
  moreProgramsChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.sky.deep,
  },
  openMasterBtn: {
    minHeight: 46,
    backgroundColor: colors.navyInk,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    gap: 8,
  },
  openMasterBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  compactCard: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    borderWidth: 1,
    borderColor: colors.slate200,
    padding: 16,
    marginBottom: 14,
    overflow: "hidden",
    elevation: 1,
  },
  compactTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    gap: 8,
  },
  draftBadge: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  draftBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  archivedBadge: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexShrink: 0,
  },
  archivedBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  compactTopRight: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 1,
    flexShrink: 1,
    gap: 4,
  },
  compactDateMeta: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: colors.slate600,
    flexShrink: 1,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  moreBtnCompact: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  compactTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.2,
    marginTop: 2,
    marginBottom: 4,
  },
  compactDesc: {
    fontFamily,
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 16,
  },
  compactDivider: {
    height: 1,
    backgroundColor: colors.slate100,
    marginVertical: 12,
  },
  compactBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  compactLeftMeta: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: colors.slate600,
    flexShrink: 1,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  compactRightAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 0,
  },
  compactActionText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.navyInk,
    includeFontPadding: false,
  },
});
