import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Animated,
  FlatList,
  Platform,
  StyleProp,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type {
  AssessmentAttachment,
  AssessmentLink,
  AssessmentSubmission,
  GradingStudentTarget,
} from "./types";
import type { BulkHubMember } from "./bulk-grading/types";
import { openSafeUrl, parseDateSafe } from "./utils";
import { teacherSubmissionsStyles as styles } from "./teacher-submissions.styles";

interface TeacherSubmissionsListProps {
  submissions: AssessmentSubmission[];
  totalMarks: number;
  isLoading: boolean;
  hubMembers?: BulkHubMember[];
  isOffline?: boolean;
  readOnly?: boolean;
  listHeaderComponent?: React.ReactElement | null;
  contentContainerStyle?: StyleProp<ViewStyle>;
  onOpenGrading: (
    target: GradingStudentTarget,
    currentMarks?: number | null,
    currentFeedback?: string | null,
  ) => void;
  onOpenBulkGrading?: () => void;
}

interface StudentSubmissionRecord {
  key: string;
  submissionId: string;
  studentId: string;
  studentName: string;
  studentAvatar?: string | null;
  studentIdDisplay?: string | null;
  isGraded: boolean;
  marks?: number | null;
  feedback?: string | null;
  isLate?: boolean;
  submittedAt?: string;
  resolvedLinks: AssessmentLink[];
  attachments?: AssessmentAttachment[];
  content?: string;
  isOfflineEntry: boolean;
}

const buildDeduplicatedLinks = (
  links?: AssessmentLink[],
  submittedUrl?: string,
): AssessmentLink[] => {
  const result: AssessmentLink[] = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(links)) {
    for (const lnk of links) {
      if (lnk?.url && !seenUrls.has(lnk.url)) {
        seenUrls.add(lnk.url);
        result.push({ title: lnk.title, url: lnk.url });
      }
    }
  }

  if (submittedUrl && !seenUrls.has(submittedUrl)) {
    result.push({ url: submittedUrl });
  }

  return result;
};

const SubmissionsSkeleton = React.memo(function SubmissionsSkeleton({
  isOffline,
}: {
  isOffline?: boolean;
}) {
  const pulseAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.6,
          duration: 750,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <View
      accessible={true}
      accessibilityLabel={
        isOffline ? "Loading enrolled students" : "Loading submissions"
      }
    >
      {[0, 1, 2].map((index) => (
        <Animated.View
          key={`sub-skeleton-${index}`}
          style={[styles.subCard, { opacity: pulseAnim }]}
        >
          <View style={styles.subCardHeaderRow}>
            <View style={styles.skeletonAvatar} />
            <View style={styles.studentInfoCol}>
              <View
                style={[
                  styles.skeletonNameLine,
                  index === 1 && { width: "48%" },
                  index === 2 && { width: "66%" },
                ]}
              />
              <View style={styles.skeletonIdBadge} />
              <View
                style={[
                  styles.skeletonMetaLine,
                  index === 1 && { width: "60%" },
                ]}
              />
            </View>
            <View style={styles.gradeCol}>
              <View style={styles.skeletonGradePill} />
            </View>
          </View>

          {!isOffline && <View style={styles.skeletonAttachmentBar} />}

          <View style={styles.skeletonActionBtn} />
        </Animated.View>
      ))}
    </View>
  );
});

const submissionKeyExtractor = (item: StudentSubmissionRecord) => item.key;

export const TeacherSubmissionsList: React.FC<TeacherSubmissionsListProps> =
  React.memo(
    ({
      submissions,
      totalMarks,
      isLoading,
      hubMembers = [],
      isOffline = false,
      readOnly = false,
      listHeaderComponent,
      contentContainerStyle,
      onOpenGrading,
      onOpenBulkGrading,
    }) => {
      const enrolledStudents = useMemo(() => {
        return (hubMembers || []).filter(
          (m) => m.role === "STUDENT" || m.role === "CR",
        );
      }, [hubMembers]);

      const { memberById, submissionByStudentId } = useMemo(() => {
        const membersMap = new Map<string, BulkHubMember>();
        for (const member of hubMembers || []) {
          if (member.userId) membersMap.set(member.userId, member);
          if (member.user?.id) membersMap.set(member.user.id, member);
          if (member.id) membersMap.set(member.id, member);
        }

        const submissionsMap = new Map<string, AssessmentSubmission>();
        for (const sub of submissions) {
          if (sub.studentId) submissionsMap.set(sub.studentId, sub);
          if (sub.student?.id) submissionsMap.set(sub.student.id, sub);
        }

        return {
          memberById: membersMap,
          submissionByStudentId: submissionsMap,
        };
      }, [hubMembers, submissions]);

      const studentRecords = useMemo<StudentSubmissionRecord[]>(() => {
        if (!isOffline) {
          return submissions.map((sub) => {
            const studentName = sub.student?.name || "Student";
            const studentId = sub.studentId || sub.student?.id || sub.id;
            const isGraded = sub.marks !== null && sub.marks !== undefined;
            const member =
              (sub.studentId ? memberById.get(sub.studentId) : undefined) ||
              (sub.student?.id ? memberById.get(sub.student.id) : undefined);

            const studentAvatar =
              sub.student?.image ||
              sub.student?.avatar ||
              member?.user?.image ||
              member?.user?.avatar;
            const studentIdDisplay =
              sub.student?.studentProfile?.studentId ||
              sub.student?.studentId ||
              member?.user?.studentProfile?.studentId ||
              member?.user?.studentId ||
              (member?.role === "STUDENT" || member?.role === "CR"
                ? member.studentId
                : null);

            return {
              key: sub.id,
              submissionId: sub.id,
              studentId,
              studentName,
              studentAvatar,
              studentIdDisplay,
              isGraded,
              marks: sub.marks,
              feedback: sub.feedback,
              isLate: sub.isLate,
              submittedAt: sub.createdAt,
              resolvedLinks: buildDeduplicatedLinks(sub.links, sub.submittedUrl),
              attachments: sub.attachments,
              content: sub.content,
              isOfflineEntry: false,
            };
          });
        }

        return enrolledStudents.map((member) => {
          const studentUser = member.user;
          const studentId = member.userId || studentUser?.id || member.id || "";
          const studentName = studentUser?.name || member.name || "Student";
          const studentAvatar =
            studentUser?.image || studentUser?.avatar || member.image;
          const studentIdDisplay =
            studentUser?.studentProfile?.studentId ||
            studentUser?.studentId ||
            member.studentId;

          const matchingSub =
            (studentId ? submissionByStudentId.get(studentId) : undefined) ||
            (member.userId
              ? submissionByStudentId.get(member.userId)
              : undefined);

          const isGraded =
            matchingSub?.marks !== null && matchingSub?.marks !== undefined;

          return {
            key: matchingSub?.id || `offline-${studentId}`,
            submissionId: matchingSub?.id || studentId,
            studentId,
            studentName,
            studentAvatar,
            studentIdDisplay,
            isGraded,
            marks: matchingSub?.marks,
            feedback: matchingSub?.feedback,
            isLate: matchingSub?.isLate,
            submittedAt: matchingSub?.createdAt,
            resolvedLinks: buildDeduplicatedLinks(
              matchingSub?.links,
              matchingSub?.submittedUrl,
            ),
            attachments: matchingSub?.attachments,
            content: matchingSub?.content,
            isOfflineEntry: true,
          };
        });
      }, [
        isOffline,
        submissions,
        enrolledStudents,
        memberById,
        submissionByStudentId,
      ]);

      const gradedCount = useMemo(
        () => studentRecords.filter((s) => s.isGraded).length,
        [studentRecords],
      );

      const renderSubmissionItem = useCallback(
        ({ item }: { item: StudentSubmissionRecord }) => {
          const parsedSubmittedDate = parseDateSafe(item.submittedAt);

          return (
            <View style={styles.subCard}>
              <View style={styles.subCardHeaderRow}>
                {item.studentAvatar ? (
                  <Image
                    source={{ uri: item.studentAvatar }}
                    style={styles.studentAvatar}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={styles.studentAvatarFallback}>
                    <Text style={styles.studentAvatarText}>
                      {item.studentName.charAt(0).toUpperCase() || "S"}
                    </Text>
                  </View>
                )}

                <View style={styles.studentInfoCol}>
                  <Text style={styles.studentNameText} numberOfLines={1}>
                    {item.studentName}
                  </Text>

                  {item.studentIdDisplay ? (
                    <View style={styles.studentIdBadge}>
                      <Feather
                        name="hash"
                        size={10}
                        color={colors.slate600}
                        style={{ marginRight: 2 }}
                      />
                      <Text style={styles.studentIdText}>
                        ID: {item.studentIdDisplay}
                      </Text>
                    </View>
                  ) : null}

                  <Text style={styles.submittedDateText}>
                    {item.isOfflineEntry
                      ? item.isGraded
                        ? "Graded in class"
                        : "In-Person Evaluation • Awaiting Grade"
                      : parsedSubmittedDate
                        ? `Submitted: ${parsedSubmittedDate.toLocaleDateString(
                            [],
                            {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}`
                        : "Declared In-Class"}
                  </Text>
                </View>

                <View style={styles.gradeCol}>
                  <View
                    style={[
                      styles.gradeStatusPill,
                      item.isGraded
                        ? styles.gradePillGraded
                        : styles.gradePillUngraded,
                    ]}
                  >
                    <Text
                      style={[
                        styles.gradeStatusPillText,
                        item.isGraded
                          ? styles.gradeTextGraded
                          : styles.gradeTextUngraded,
                      ]}
                    >
                      {item.isGraded
                        ? `${item.marks}/${totalMarks} Marks`
                        : "Not Graded"}
                    </Text>
                  </View>

                  {item.isLate ? (
                    <View style={styles.lateSubmissionBadge}>
                      <Feather
                        name="clock"
                        size={9.5}
                        color={colors.semantic.amber.deep}
                        style={{ marginRight: 3 }}
                      />
                      <Text style={styles.lateSubmissionBadgeText}>
                        Late Submission
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {item.resolvedLinks.map((lnk, lIdx) => (
                <TouchableOpacity
                  key={`sub-lnk-${lIdx}-${lnk.url}`}
                  style={styles.attachmentChip}
                  onPress={() => openSafeUrl(lnk.url)}
                  accessible={true}
                  accessibilityRole="link"
                  accessibilityLabel={`Open submission link ${lnk.title || lnk.url}`}
                >
                  <Feather
                    name="link-2"
                    size={14}
                    color={colors.semantic.blue.accent}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.attachmentChipText} numberOfLines={1}>
                    {lnk.title || lnk.url}
                  </Text>
                </TouchableOpacity>
              ))}

              {item.attachments &&
                item.attachments.map((att, aIdx) => (
                  <TouchableOpacity
                    key={`sub-att-${aIdx}-${att.url}`}
                    style={styles.attachmentChip}
                    onPress={() => openSafeUrl(att.url)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Open attachment ${att.name}`}
                  >
                    <Feather
                      name="file-text"
                      size={14}
                      color={colors.semantic.blue.accent}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.attachmentChipText} numberOfLines={1}>
                      {att.name || "Attachment Document"}
                    </Text>
                  </TouchableOpacity>
                ))}

              {item.content ? (
                <Text style={styles.contentNotesText}>"{item.content}"</Text>
              ) : null}

              {item.feedback ? (
                <View style={styles.feedbackContainer}>
                  <Text style={styles.feedbackLabel}>Feedback:</Text>
                  <Text style={styles.feedbackContentText}>
                    {item.feedback}
                  </Text>
                </View>
              ) : null}

              {!readOnly && (
                <TouchableOpacity
                  style={styles.gradeActionBtn}
                  onPress={() =>
                    onOpenGrading(
                      {
                        submissionId: item.submissionId,
                        userId: item.studentId,
                        name: item.studentName,
                        avatar: item.studentAvatar,
                        studentIdDisplay: item.studentIdDisplay,
                      },
                      item.marks,
                      item.feedback,
                    )
                  }
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Grade ${item.studentName}`}
                >
                  <Feather
                    name="check-square"
                    size={14}
                    color={colors.white}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.gradeActionBtnText}>
                    {item.isGraded ? "Edit Marks & Feedback" : "Assign Grade"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        },
        [onOpenGrading, readOnly, totalMarks],
      );

      const sectionHeader = useMemo(
        () => (
          <>
            {listHeaderComponent}
            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={styles.headingText}>
                  {isOffline
                    ? `Class Students (${studentRecords.length})`
                    : `Student Submissions (${studentRecords.length})`}
                </Text>
                {studentRecords.length > 0 && (
                  <Text style={styles.subheadingText}>
                    {gradedCount} of {studentRecords.length} graded
                  </Text>
                )}
              </View>

              {!readOnly &&
                onOpenBulkGrading &&
                (studentRecords.length > 0 || enrolledStudents.length > 0) && (
                  <TouchableOpacity
                    style={styles.bulkGradeBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={onOpenBulkGrading}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Open bulk mark input"
                  >
                    <Feather
                      name="layers"
                      size={13}
                      color={colors.white}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.bulkGradeBtnText}>Bulk Grade</Text>
                  </TouchableOpacity>
                )}
            </View>

            {isOffline && (
              <View style={styles.offlineInfoBanner}>
                <Feather
                  name="info"
                  size={14}
                  color={colors.semantic.sky.deep}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.offlineInfoBannerText}>
                  In-person coursework. Record marks and feedback for enrolled
                  students below.
                </Text>
              </View>
            )}
          </>
        ),
        [
          enrolledStudents.length,
          gradedCount,
          isOffline,
          listHeaderComponent,
          onOpenBulkGrading,
          readOnly,
          studentRecords.length,
        ],
      );

      return (
        <FlatList
          data={isLoading ? [] : studentRecords}
          keyExtractor={submissionKeyExtractor}
          renderItem={renderSubmissionItem}
          ListHeaderComponent={sectionHeader}
          ListEmptyComponent={
            isLoading ? (
              <SubmissionsSkeleton isOffline={isOffline} />
            ) : (
              <View style={styles.emptyContainer}>
                <Feather
                  name={isOffline ? "users" : "inbox"}
                  size={40}
                  color={colors.slate400}
                />
                <Text style={styles.emptyTitle}>
                  {isOffline ? "No Enrolled Students" : "No Submissions Yet"}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {isOffline
                    ? "There are no students enrolled in this Course Hub yet."
                    : "Students have not submitted their coursework for this assignment yet."}
                </Text>
              </View>
            )
          }
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === "android"}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={contentContainerStyle ?? styles.container}
        />
      );
    },
  );
